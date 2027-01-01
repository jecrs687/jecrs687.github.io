// Malta from the edge of the detailed chunks to the horizon: real footprints,
// landmarks, fields, roads and trees, one square kilometre at a time.
//
// Every square is built once, the nearest first, in the pauses between frames.
// Close squares have full outlines and rooftops, distant ones plain blocks.
// All of it is drawn before the detailed city with a depth range of its own:
// one that starts 20 m from the eye can't also tell roofs apart at 10 km.
"use strict";
const farCity = (() => {
  const SIDE=1024, HALF=SIDE/2, UNIT=50, CELL=128;
  // From this distance (metres) a square is shown with rooftops, with full
  // outlines, or as blocks. The margin keeps a square from flickering.
  const ROOFTOPS=LOW?250:550, OUTLINES=LOW?1300:2600, MARGIN=140;
  const PLAIN=0, HOUSE=1, FLATS=2, OFFICE=3, WORKS=4, CHAPEL=5, ROOF=6, STONE=7;
  const STYLE={traditional:HOUSE,suburb:HOUSE,terrace:FLATS,modern:OFFICE,works:WORKS,church:CHAPEL};
  const squares=new Map();
  let known=[], stamp, water, job, lastX=1e9, lastZ=1e9;

  // ---------- one growing buffer for walls, roofs and crowns ----------
  const out={
    n:0, ni:0, x:0, z:0,
    pos:new Int16Array(1<<18), normal:new Int8Array(1<<18), color:new Uint8Array(1<<18), cell:new Int16Array(1<<17), index:new Uint32Array(1<<17),
    start(x,z) { this.n=this.ni=0; this.x=x; this.z=z; this.cells=[]; },
    // Everything since the last call is one cell: a stretch of the mesh that is drawn or left out as a whole.
    close() {
      const last=this.cells.at(-1), from=last?last.end:0, corner=last?last.corner:0;
      if(this.ni>from) this.cells.push({from,end:this.ni,corner:this.n,box:boxOf(this.pos,corner,this.n)});
    },
    room(v,i) {
      const grow=(k,need)=>{
        if(this[k].length>=need) return;
        const next=new this[k].constructor(Math.max(need,this[k].length*2));
        next.set(this[k]); this[k]=next;
      };
      for(const k of ["pos","normal","color"]) grow(k,(this.n+v)*4);
      grow("cell",(this.n+v)*2); grow("index",this.ni+i);
    },
    // kind and seed choose the windows; u and v count bays and storeys.
    vertex(x,y,z,nx,ny,nz,rgb,kind=PLAIN,seed=0,u=0,v=0,paint=0) {
      const a=this.n*4;
      this.pos[a]=clamp((x-this.x)*UNIT,-32767,32767); this.pos[a+1]=y*UNIT; this.pos[a+2]=clamp((z-this.z)*UNIT,-32767,32767); this.pos[a+3]=seed;
      this.normal[a]=nx*127; this.normal[a+1]=ny*127; this.normal[a+2]=nz*127; this.normal[a+3]=kind;
      this.color[a]=rgb[0]; this.color[a+1]=rgb[1]; this.color[a+2]=rgb[2]; this.color[a+3]=paint;
      this.cell[a/2]=u*CELL; this.cell[a/2+1]=v*CELL;
      return this.n++;
    },
    face(a,b,c) { this.index[this.ni++]=a; this.index[this.ni++]=b; this.index[this.ni++]=c; },
    quad(a,b,c,d) { this.face(a,b,c); this.face(a,c,d); },
    geometry() {
      const g=new THREE.BufferGeometry(), n=this.n;
      corners(g,this.pos.slice(0,4*n));
      g.setAttribute("face",new THREE.BufferAttribute(this.normal.slice(0,4*n),4));
      g.setAttribute("tint",new THREE.BufferAttribute(this.color.slice(0,4*n),4,true));
      g.setAttribute("cell",new THREE.BufferAttribute(this.cell.slice(0,2*n),2));
      const index=this.index.subarray(0,this.ni);
      g.setIndex(new THREE.BufferAttribute(n<65536?new Uint16Array(index):index.slice(),1));
      return bounded(inCells(g,this.cells),this.pos,4,n);
    }
  };
  // The box round some corners, in metres from the middle of the square. `list` holds their numbers if they aren't in a row.
  function boxOf(pos,from,to,list) {
    let x0=1e9, y0=1e9, z0=1e9, x1=-1e9, y1=-1e9, z1=-1e9;
    for(let i=from;i<to;i++) {
      const a=4*(list?list[i]:i), x=pos[a], y=pos[a+1], z=pos[a+2];
      if(x<x0) x0=x;
      if(x>x1) x1=x;
      if(y<y0) y0=y;
      if(y>y1) y1=y;
      if(z<z0) z0=z;
      if(z>z1) z1=z;
    }
    return [x0/UNIT,y0/UNIT,z0/UNIT,x1/UNIT,y1/UNIT,z1/UNIT];
  }
  // For engine/culling.js, which draws only the cells that are in the picture.
  function inCells(g,cells) {
    g.cells={box:Float32Array.from(cells.flatMap(c=>c.box)),start:Uint32Array.from(cells,c=>c.from),
      count:Uint32Array.from(cells,c=>c.end-c.from),bytes:g.index.array.BYTES_PER_ELEMENT};
    return g;
  }
  // Sorts what stands in a square by cells of 128 m. `spot` gives the place of a thing.
  const GRID=8;
  function byCell(t,list,spot) {
    const cells=Array.from({length:GRID*GRID},()=>[]), at=v=>clamp(Math.floor(v*GRID/SIDE),0,GRID-1);
    for(const q of list) { const [x,z]=spot(q); cells[at(x-t.x0)*GRID+at(z-t.z0)].push(q); }
    return cells;
  }
  // Four numbers a corner: its place, and the seed of its house.
  function corners(g,pos) {
    const data=new THREE.InterleavedBuffer(pos,4);
    g.setAttribute("position",new THREE.InterleavedBufferAttribute(data,3,0)); g.setAttribute("seed",new THREE.InterleavedBufferAttribute(data,1,3));
  }
  function bounded(g,pos,step,n) {
    let low=1e9, high=-1e9, reach=0;
    for(let i=0;i<n*step;i+=step) {
      low=Math.min(low,pos[i+1]); high=Math.max(high,pos[i+1]);
      reach=Math.max(reach,Math.abs(pos[i]),Math.abs(pos[i+2]));
    }
    g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,(low+high)/2,0),Math.hypot(reach,reach,(high-low)/2));
    return g;
  }

  // ---------- buildings ----------
  function wall(a,b,foot,top,floors,normal,rgb,kind,seed,paint) {
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]), bay=kind===OFFICE?2.6:kind===WORKS?5.5:3.15, bays=Math.max(1,Math.round(length/bay));
    const storey=y=>(y-foot)/(top-foot)*floors, [nx,nz]=normal;
    out.room(4,6);
    const p=out.vertex(a[0],a[2]-.8,a[1],nx,0,nz,rgb,kind,seed,0,storey(a[2]-.8),paint);
    out.vertex(b[0],b[2]-.8,b[1],nx,0,nz,rgb,kind,seed,bays,storey(b[2]-.8),paint);
    out.vertex(b[0],top,b[1],nx,0,nz,rgb,kind,seed,bays,floors,paint);
    out.vertex(a[0],top,a[1],nx,0,nz,rgb,kind,seed,0,floors,paint);
    out.quad(p,p+1,p+2,p+3);
  }
  function block(x,z,w,d,angle,y0,y1,rgb,cap,kind=PLAIN,seed=0,floors=1,paint=0) {
    const c=Math.cos(angle), s=Math.sin(angle), at=(u,v)=>[x+c*u-s*v,z+s*u+c*v,y0+.8];
    const corners=[at(-w/2,-d/2),at(w/2,-d/2),at(w/2,d/2),at(-w/2,d/2)], out_=[[s,-c],[c,s],[-s,c],[-c,-s]];
    for(let i=0;i<4;i++) wall(corners[i],corners[(i+1)%4],y0,y1,floors,out_[i],rgb,kind,seed+i,paint);
    out.room(4,6);
    const p=out.n;
    for(const [u,v] of corners) out.vertex(u,y1,v,0,1,0,cap,ROOF,seed);
    out.quad(p,p+1,p+2,p+3);
  }
  function outline(f) {
    let area=0, longest=0, axis=0;
    const n=f.pts.length;
    for(let i=0;i<n;i++) {
      const [x,z]=f.pts[i], [u,v]=f.pts[(i+1)%n], length=Math.hypot(u-x,v-z);
      area+=(x-f.x0)*(v-f.z0)-(u-f.x0)*(z-f.z0);
      if(length>longest) { longest=length; axis=Math.atan2(v-z,u-x); }
    }
    return {area:area/2,longest,axis};
  }
  const scratch=new Builder();
  // Draws a house and returns its height, or nothing for one that isn't there.
  function building(f,detail) {
    const {pts,id}=f, n=pts.length;
    if(n<3 || f.type===10) return;
    const {area,longest,axis}=outline(f);
    if(Math.abs(area)<(detail?6:22)) return;
    const ys=pts.map(([x,z])=>malta.height(x,z)), {base,top}=malta.levels(f,ys), height=top-base;
    if(!(height>0) || base<-1 && !f.port) return;   // Portomaso builds in the water
    const type=malta.kinds[f.type];
    // Landmarks and churches keep the shape that they have close by.
    scratch.reset(out.x,out.z); scratch.at(pts[0][0],base,pts[0][1],0);
    const special=paceville.draw(f,scratch,false,base,top) || maltaLandmarks(f,scratch,false,base,top);
    if(!special && f.type===3) malteseBuilding(scratch,pts.map(([x,z],i)=>[x-pts[0][0],z-pts[0][1],ys[i]-base]),height,type,false,id,null);
    if(special || f.type===3) { adopt(scratch,detail===2?.5:detail?1.1:2.2); return height; }
    const look=malteseBuilding.character(pts[0][0],pts[0][1],height,type,id,longest), cap=rgbOf(look.cap), seed=id%32000;
    const paint=key=>1+Math.floor(hash2(key,49)*254);
    if(!detail) {
      const c=Math.cos(axis), s=Math.sin(axis);
      let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;
      for(const [x,z] of pts) {
        const u=c*x+s*z, v=c*z-s*x;
        u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);
      }
      const w=u1-u0, d=v1-v0, fill=clamp(Math.sqrt(Math.abs(area)/(w*d)),.6,1), u=(u0+u1)/2, v=(v0+v1)/2;
      block(c*u-s*v,s*u+c*v,w*fill,d*fill,axis,base-.8,top,rgbOf(look.wall),cap,STYLE[look.kind],seed,look.floors,paint(id));
      return height;
    }
    const side=area<0?-1:1;
    for(let i=0;i<n;i++) {
      const j=(i+1)%n, a=[...pts[i],ys[i]], b=[...pts[j],ys[j]], length=Math.hypot(b[0]-a[0],b[1]-a[1]);
      if(length<.3) continue;
      const normal=[side*(b[1]-a[1])/length,-side*(b[0]-a[0])/length];
      // A block of houses in a row keeps the plots and colours of its street, counted from the same end as close by.
      const plots=look.rows && length>=11 ? malteseBuilding.lots(length,true,true) : 1;
      for(let k=1;k<=plots;k++) {
        const key=id+i*97+k*719, style=plots>1?look.plotOf(key):look.kind, p=plots>1?rgbOf(look.finishFor(key,style)[0]):rgbOf(look.wall);
        const at=t=>a.map((v,q)=>v+(b[q]-v)*(side<0?t:1-t));
        const blind=style!=="works" && length<9 && hash2(key,77)<.22;
        wall(at((k-1)/plots),at(k/plots),base,top,look.floors,normal,p,blind?CHAPEL:STYLE[style],key%32000,paint(plots>1?key:id));
      }
    }
    // The roof lies behind a parapet.
    const faces=n===4?null:THREE.ShapeUtils.triangulateShape(pts.map(([x,z])=>new THREE.Vector2(x,z)),[]);
    const lid=top-(height>4 && Math.abs(area)>30 ? .85 : .1);
    out.room(n,3*(faces?faces.length:2));
    const p=out.n;
    for(const [x,z] of pts) out.vertex(x,lid,z,0,1,0,cap,ROOF,seed);
    if(faces) for(const [i,j,k] of faces) out.face(p+i,p+j,p+k); else out.quad(p,p+1,p+2,p+3);
    if(detail===2 && Math.abs(area)>45 && look.kind!=="works") rooftop(f,axis,lid,look,seed,cap);
    return height;
  }
  // The room at the top of the stairs and the water tanks beside it.
  function rooftop(f,axis,y,look,seed,cap) {
    const inside=(x,z)=>malta.inside(f,x,z), rgb=rgbOf(look.wall);
    const spot=k=>{
      for(let t=0;t<5;t++) {
        const x=lerp(f.x0,f.x1,.15+.7*hash2(seed+k,t+301)), z=lerp(f.z0,f.z1,.15+.7*hash2(seed+k,t+401));
        if([[-1.9,-1.9],[1.9,-1.9],[1.9,1.9],[-1.9,1.9]].every(([u,v])=>inside(x+u,z+v))) return [x,z];
      }
    };
    if(hash2(seed,611)<.62) { const p=spot(1); if(p) block(...p,2.6+1.6*hash2(seed,612),3.1,axis,y-.8,y+2.7,rgb,cap,CHAPEL,seed); }
    for(let k=0;k<2;k++) if(hash2(seed+k,613)<.6) {
      const p=spot(k+2), tone=pick(["#e9e7e0","#33363a","#cfd3d4","#8fa6b4"],hash2(seed+k,614));
      if(p) block(...p,1.05,1.05,axis,y-.8,y+1.55,rgbOf(tone),rgbOf(tone));
    }
  }
  const pick=(list,t)=>list[Math.floor(t*list.length)];
  // Copies what a Builder drew. Pieces too small to be seen from here are left
  // out, and so are the pictures of leaves (tags 33 to 36).
  let reused=new Int32Array(0), reusedNormal=new Int32Array(0);
  function adopt(b,least) {
    const {pos,col,idx}=b;
    if(reused.length<b.n) { reused=new Int32Array(b.cap); reusedNormal=new Int32Array(b.cap); }
    reused.fill(-1,0,b.n);
    out.room(b.ni,b.ni);
    const rgb=[0,0,0];
    for(let i=0;i<b.ni;i+=3) {
      const p=idx[i], q=idx[i+1], r=idx[i+2], tag=col[4*p+3];
      if(cutout(tag)) continue;
      const ax=pos[3*q]-pos[3*p], ay=pos[3*q+1]-pos[3*p+1], az=pos[3*q+2]-pos[3*p+2];
      const bx=pos[3*r]-pos[3*p], by=pos[3*r+1]-pos[3*p+1], bz=pos[3*r+2]-pos[3*p+2];
      if(Math.max(Math.abs(ax),Math.abs(ay),Math.abs(az),Math.abs(bx),Math.abs(by),Math.abs(bz))<least) continue;
      let nx=ay*bz-az*by, ny=az*bx-ax*bz, nz=ax*by-ay*bx;
      const length=Math.hypot(nx,ny,nz);
      if(length<1e-4) continue;
      nx/=length;ny/=length;nz/=length;
      const kind=(tag===8 || tag===24) && Math.abs(ny)<.5 ? STONE : PLAIN;
      const code=Math.round(nx*127)*65536+Math.round(ny*127)*256+Math.round(nz*127);
      for(const v of [p,q,r]) {
        if(reused[v]<0 || reusedNormal[v]!==code) {
          rgb[0]=col[4*v];rgb[1]=col[4*v+1];rgb[2]=col[4*v+2];
          reused[v]=out.vertex(pos[3*v]+b.ox,pos[3*v+1],pos[3*v+2]+b.oz,nx,ny,nz,rgb,kind); reusedNormal[v]=code;
        }
        out.index[out.ni++]=reused[v];
      }
    }
  }

  // ---------- trees: a rounded crown whose edge the shader frays ----------
  function crown(x,z,h,foot=.2) {
    const seed=(x*13+z*29)|0, y=malta.height(x,z);
    if(y<.8) return;
    const palm=foot>.5, r=palm?2.3:h*(.4+.13*hash2(seed,3)), green=pick([[78,90,46],[84,94,52],[92,97,60],[66,80,38],[96,98,64]],hash2(seed,4));
    out.room(12,60);
    const ring=(k,radius,rise)=>{
      for(let i=0;i<5;i++) {
        const a=(i+.5*k)*TAU/5+hash2(seed,5), c=Math.cos(a), s=Math.sin(a), q=radius*(.85+.3*hash2(seed,10+i+5*k));
        out.vertex(x+c*q,y+rise,z+s*q,c*.92,k?.36:-.3,s*.92,green,PLAIN,seed&32767);
      }
    };
    const p=out.vertex(x,y+h*foot,z,0,-1,0,green,PLAIN,seed&32767);
    ring(0,r*.86,h*lerp(foot,1.02,.22)); ring(1,r,h*lerp(foot,1.02,.61));
    if(h>3) for(let i=0;i<3;i++) {
      out.room(3,3);
      const a=i*TAU/3, w=h*.035, q=out.vertex(x+Math.cos(a)*w,y-.3,z+Math.sin(a)*w,Math.cos(a),0,Math.sin(a),[84,72,54],WORKS,0);
      out.vertex(x+Math.cos(a+2.1)*w,y-.3,z+Math.sin(a+2.1)*w,Math.cos(a+2.1),0,Math.sin(a+2.1),[84,72,54],WORKS,0);
      out.vertex(x,y+h*Math.max(foot,.6),z,0,0,1,[84,72,54],WORKS,0); out.face(q,q+1,q+2);
    }
    const tip=out.vertex(x,y+h*1.02,z,0,1,0,green,PLAIN,seed&32767);
    for(let i=0;i<5;i++) {
      const a=p+1+i, b=p+1+(i+1)%5, c=p+6+i, d=p+6+(i+1)%5;
      out.face(p,a,b); out.face(a,c,b); out.face(b,c,d); out.face(c,tip,d);
    }
  }

  // ---------- land: height, and a painted picture of fields and streets ----------
  const canvas=document.createElement("canvas"), paint=canvas.getContext("2d",{alpha:false});
  const streets=new Map();     // of a square: roads [width, kind, x, z, x, z ...], lamps x, z, x, z ... and the outlines of its land
  function* roadsOf(i,j) {
    const k=i*100+j;
    if(!streets.has(k)) {
      const {features,land}=yield* malta.square(i,j), posts=[];
      maltaCarParks.prepare(features);
      const list=features.filter(f=>f.type===100 && !f.aisle);
      for(const f of list) if(malta.lampRoad(f)) malta.lampSpots(f.val,f.pts,34,(x,z)=>posts.push(x,z));
      streets.set(k,{roads:list.map(f=>[f.val,f.gravel||f.farm||f.country?1:f.walk||f.setts?2:0,...f.pts.flat()]),posts,land});
    }
    return streets.get(k);
  }
  // The mean colours of the ground close by (engine/materials.js): three sown fields, three ploughed ones, two of stubble.
  const FIELDS=["#585c32","#5f633a","#52592f","#7d6748","#846d50","#766244","#a08c62","#a8936a"];
  function* picture(t,data,detail) {
    const size=canvas.width=canvas.height=detail?LOW?256:512:128, k=size/SIDE;
    paint.setTransform(k,0,0,k,-t.x0*k,-t.z0*k);
    const {image}=malta.land, seen=Boolean(image);
    if(seen) {
      const u=image.width/malta.land.w, v=image.height/malta.land.d;
      paint.imageSmoothingQuality="high";
      paint.drawImage(image,(t.x0-malta.land.x)*u,(t.z0-malta.land.z)*v,SIDE*u,SIDE*v,t.x0,t.z0,SIDE,SIDE);
    } else { paint.fillStyle="#7f7a55"; paint.fillRect(t.x0,t.z0,SIDE,SIDE); }
    const trace=f=>{ paint.beginPath(); for(const [x,z] of f.pts) paint.lineTo(x,z); };
    const plots=[];
    for(let a=-1;a<2;a++) for(let b=-1;b<2;b++) {
      for(const f of (yield* roadsOf(t.i+a,t.j+b)).land) if(f.x1>t.x0 && f.x0<t.x0+SIDE && f.z1>t.z0 && f.z0<t.z0+SIDE) plots.push(f);
      yield;
    }
    // Dry scrub in patches, so open ground isn't one flat colour.
    for(let n=0;n<(detail?260:60);n++) {
      const x=t.x0+SIDE*hash2(n,t.i*7+1), z=t.z0+SIDE*hash2(n,t.j*7+2), r=(detail?12:30)+40*hash2(n,3);
      paint.globalAlpha=seen?.07:.16; paint.fillStyle=n%3?"#6c7348":"#b9a67d";
      paint.beginPath(); paint.ellipse(x,z,r,r*(.4+.5*hash2(n,4)),TAU*hash2(n,5),0,TAU); paint.fill();
    }
    // Over the colours from the air, the outlines of the map only add what the picture is too coarse for.
    paint.globalAlpha=seen?.35:1;
    yield;
    for(const f of data.features) if(f.type===102) { trace(f); paint.fillStyle="#b3a78e"; paint.fill(); }
    for(const f of plots) if(f.type===118 || f.type===119) {
      trace(f); paint.fillStyle=f.type===118?"#666640":"#66703f"; paint.fill("evenodd");
    }
    for(const f of data.features) if(f.type===103) { trace(f); paint.fillStyle="#737349"; paint.fill(); }
    yield;
    // Small terraced fields between rubble walls, along the axis of the plot.
    paint.globalAlpha=1;
    for(const f of plots) if(f.type===117) malta.fieldPlots(paint,f,(u,v,wide,deep,tone)=>{
      paint.fillStyle=pick(FIELDS,tone); paint.fillRect(u,v,wide,deep);
      if(detail) { paint.strokeStyle="#a99c7c"; paint.lineWidth=.9; paint.strokeRect(u,v,wide,deep); }
    });
    for(const f of plots) if(f.type===122) { trace(f); paint.fillStyle="#66703f"; paint.fill(); }
    for(const f of plots) if(f.type===121) { trace(f); paint.closePath(); paint.fillStyle="#62bccb"; paint.fill(); }
    yield;
    for(const f of data.features) if(f.type===104||f.type===105) { trace(f); paint.fillStyle=f.type===104?"#c9bda3":maltaCarParks.finish(f)==="#ff00ff"?"#77747a":"#b9ad98"; paint.fill(); }
    paint.lineCap=paint.lineJoin="round";
    // The sand beaches, paler than anything else on this picture: that is how the shader tells them. Ramla is red.
    for(const s of malta.sands) if(Math.abs(s.x-t.x0-HALF)<HALF+s.reach && Math.abs(s.z-t.z0-HALF)<HALF+s.reach) {
      paint.strokeStyle=s.x<24000?"#e8b38a":"#e7cfa8"; paint.lineWidth=66;
      paint.beginPath(); paint.moveTo(...s.a); paint.lineTo(...s.b); paint.stroke();
    }
    const around=[];
    for(let a=-1;a<2;a++) for(let b=-1;b<2;b++) if(detail || !a&&!b) { around.push(...(yield* roadsOf(t.i+a,t.j+b)).roads); yield; }
    for(const pass of detail?[0,1]:[1]) for(const [width,kind,...p] of around) {
      if(!pass && (kind || width<5)) continue;
      paint.strokeStyle=pass?["#5a5859","#a8977a","#b9ad93"][kind]:"#b8ac95";
      paint.lineWidth=pass?Math.max(width,1.6/k*.6):width+3.4;
      paint.beginPath(); for(let q=0;q<p.length;q+=2) paint.lineTo(p[q],p[q+1]); paint.stroke();
    }
    yield;
    // Less sky reaches the ground beside a house.
    paint.strokeStyle="#4b443a"; paint.lineJoin="miter";
    for(const [wide,strength] of detail?[[11,.13],[4.5,.24]]:[[9,.24]]) {
      paint.lineWidth=wide; paint.globalAlpha=strength; let n=0;
      for(const f of data.features) if(f.type<100) { trace(f); paint.closePath(); paint.stroke(); if(++n%200===0) yield; }
    }
    paint.globalAlpha=1;
    paint.fillStyle="#59643a";
    for(const [x,z,h] of maltaCanopy.trees(t.i,t.j)) { paint.beginPath(); paint.arc(x,z,h*.4,0,TAU); paint.fill(); }
    return upload(canvas);
  }
  // It goes to the graphics card at once: the next square is painted on the same canvas.
  function upload(from) {
    const map=new THREE.CanvasTexture(from);
    map.flipY=false; map.anisotropy=LOW?2:8;
    gl.initTexture(map);
    return map;
  }
  // What stands on a square, for the shade and the light on its ground: red is the height above the street in steps of
  // 25 cm, green the light of the street lamps, those just across the border too. `tall` holds outlines and heights.
  const planCanvas=document.createElement("canvas"), sketch=planCanvas.getContext("2d",{alpha:false});
  // The pool of light below one lamp: 17 m wide to each side and soft, so that it never ends in a line.
  const POOL=17, pool=document.createElement("canvas");
  {
    pool.width=pool.height=32;
    const g=pool.getContext("2d"), fade=g.createRadialGradient(16,16,0,16,16,16);
    for(const [r,glow] of [[0,166],[.3,146],[.5,96],[.7,44],[.85,14],[1,0]]) fade.addColorStop(r,"rgb(0,"+glow+",0)");
    g.fillStyle=fade; g.fillRect(0,0,32,32);
  }
  function* groundPlan(t,tall) {
    // The outer pixels lie on the border and are the same in the next square, or the light would end in a step there.
    const k=((planCanvas.width=planCanvas.height=256)-1)/SIDE;
    const dot=(x,z,r)=>{ sketch.beginPath(); sketch.arc(x,z,r,0,TAU); sketch.fill(); };
    const red=h=>"rgb("+Math.min(255,Math.round(4*h))+",0,0)";
    sketch.setTransform(k,0,0,k,.5-t.x0*k,.5-t.z0*k);
    sketch.globalCompositeOperation="lighten"; let n=0;
    for(const [f,rise] of tall) {
      sketch.fillStyle=red(rise); sketch.beginPath();
      for(const [x,z] of f.pts) sketch.lineTo(x,z);
      sketch.fill(); if(++n%200===0) yield;
    }
    for(const [x,z,h] of maltaCanopy.trees(t.i,t.j)) { sketch.fillStyle=red(.85*h); dot(x,z,.36*h); }
    sketch.globalCompositeOperation="lighter";
    for(let a=-1;a<2;a++) for(let b=-1;b<2;b++) {
      const {posts}=yield* roadsOf(t.i+a,t.j+b);
      for(let i=0;i<posts.length;i+=2) {
        const x=posts[i], z=posts[i+1];
        if(Math.max(Math.abs(x-t.x0-HALF),Math.abs(z-t.z0-HALF))<HALF+POOL) sketch.drawImage(pool,x-POOL,z-POOL,2*POOL,2*POOL);
      }
      yield;
    }
    return upload(planCanvas);
  }
  // The distance to the shore, up to 20 m either way, at the 4 m steps of the atlas.
  const whole=gl.capabilities.isWebGL2;
  function shoreline(steps) {
    const side=steps.length?257:1, near=new Uint8Array(side*side).fill(255);
    for(let k=0;k<steps.length;k++) near[k]=clamp(127.5+6.375*steps[k],0,255);
    const shore=new THREE.DataTexture(near,side,side,whole?THREE.RedFormat:THREE.LuminanceFormat);
    shore.generateMipmaps=whole; shore.minFilter=whole?THREE.LinearMipmapLinearFilter:THREE.LinearFilter;
    shore.magFilter=THREE.LinearFilter;
    shore.anisotropy=LOW?2:8; shore.needsUpdate=true;
    return shore;
  }
  function* land(t,detail) {
    const n=detail?64:32, step=SIDE/n, side=n+3, ys=new Float32Array(side*side);
    for(let j=0;j<side;j++) {
      for(let i=0;i<side;i++) { const x=t.x0+(i-1)*step, z=t.z0+(j-1)*step; ys[j*side+i]=portomaso.lowest(x,z) ?? coastGround.lowest(x,z) ?? malta.height(x,z); }
      if(j%6===0) yield;
    }
    // The corners just off the shore move onto it, so that the edge of a cliff follows the coast and not the squares of
    // the mesh. Corners on the rim stay: they are shared with the next square.
    const steps=malta.coastline(t.i,t.j), cell=(side-3)/256, ashore=[0,0];
    function toShore(i,j) {
      ashore[0]=ashore[1]=0;
      if(!steps.length || i<2 || j<2 || i>n || j>n) return ashore;
      const k=(j-1)/cell*257+(i-1)/cell, d=steps[k];
      if(d>=0 || d<-Math.min(step,18)) return ashore;
      const gx=steps[k+1]-steps[k-1], gz=steps[k+257]-steps[k-257], l=Math.hypot(gx,gz);
      if(l>2) { ashore[0]=-d*gx/l; ashore[1]=-d*gz/l; }
      return ashore;
    }
    // A low shore ends at the painted coastline and goes on as shallow water. A cliff ends in the sea.
    const y=(i,j)=>{
      const v=ys[j*side+i];
      if(v>.35) return v;
      let high=0;
      for(let b=Math.max(0,j-1);b<=Math.min(side-1,j+1);b++) for(let a=Math.max(0,i-1);a<=Math.min(side-1,i+1);a++) high=Math.max(high,ys[b*side+a]);
      return high>7?-3:.35;
    };
    const count=(n+1)**2, pos=new Int16Array((count+4*(n+1))*4), normal=new Int8Array(pos.length), index=[];
    let v=0;
    const put=(i,j,drop)=>{
      const nx=y(i-1,j)-y(i+1,j), nz=y(i,j-1)-y(i,j+1), l=Math.hypot(nx,2*step,nz);
      const [dx,dz]=toShore(i,j);
      pos[4*v]=((i-1)*step-HALF+dx)*UNIT; pos[4*v+1]=(y(i,j)-drop)*UNIT; pos[4*v+2]=((j-1)*step-HALF+dz)*UNIT;
      normal[4*v]=nx/l*127; normal[4*v+1]=2*step/l*127; normal[4*v+2]=nz/l*127;
      return v++;
    };
    for(let j=1;j<=n+1;j++) for(let i=1;i<=n+1;i++) put(i,j,0);
    const cells=[], close=()=>{
      const from=cells.length?cells.at(-1).end:0;
      cells.push({from,end:index.length,box:boxOf(pos,from,index.length,index)});
    };
    for(let k=0,m=n/GRID;k<GRID*GRID;k++) {
      for(let j=0;j<m;j++) for(let i=0;i<m;i++) {
        const a=(k%GRID*m+j)*(n+1)+Math.floor(k/GRID)*m+i;
        index.push(a,a+n+1,a+1,a+1,a+n+1,a+n+2);
      }
      close();
    }
    yield;
    // Skirts hide the gaps between squares of different fineness.
    const at=(i,j)=>(j-1)*(n+1)+i-1;
    for(const [f,flip] of [[k=>[k,1],0],[k=>[k,n+1],1],[k=>[1,k],1],[k=>[n+1,k],0]]) for(let k=1;k<=n+1;k++) {
      const a=put(...f(k),9);
      if(k===1) continue;
      const p=at(...f(k-1)), q=at(...f(k));
      if(flip) index.push(p,a-1,q,q,a-1,a); else index.push(p,q,a-1,q,a,a-1);
      if(k===n+1) close();
    }
    const g=new THREE.BufferGeometry();
    corners(g,pos); g.setAttribute("face",new THREE.BufferAttribute(normal,4));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(index),1));
    return bounded(inCells(g,cells),pos,4,v);
  }

  // Street lamps along the roads, seen as points of light after dark.
  function* lamps(t,data,detail) {
    const at=[];
    for(const f of data.features) if(malta.lampRoad(f)) {
      malta.lampSpots(f.val,f.pts,detail?34:68,(x,z,h)=>
        at.push((x-t.x0-HALF)*UNIT,(malta.height(x,z)+h)*UNIT,(z-t.z0-HALF)*UNIT,hash2(x,z)*99));
      if(at.length%400<8) yield;
    }
    return at;
  }
  function points(at) {
    const g=new THREE.BufferGeometry(), pos=new Int16Array(at);
    corners(g,pos);
    return bounded(g,pos,4,pos.length/4);
  }

  // ---------- shaders ----------
  const light={hemiSky:{value:new THREE.Color()},hemiGround:{value:new THREE.Color()},sunlight:{value:new THREE.Color()},fillLight:{value:new THREE.Color()},fillFrom:{value:new THREE.Vector3()},fogColor:MAT_SIGN.uniforms.fogColor};
  // Its own near and far plane; the rest of the projection is the camera's.
  const DEPTH=`uniform vec3 uAir;
    vec4 distant(vec4 p) {
      vec4 q=projectionMatrix*p;
      float near=max(8.,uAir.z*.5);
      q.z=(q.w*(60000.+near)-120000.*near)/(60000.-near);
      return q;
    }`;
  // LAMP: what a street lamp gives to the ground below it, as in engine/daylight.js.
  const LAMP="vec3(1.35,1.04,.66)";
  const SHARED=`uniform vec3 uAir, uSun, uSunCol, uSkyTop, fogColor, hemiSky, hemiGround, sunlight, fillLight, fillFrom;
    uniform float uNight, uDay;
    uniform sampler2D uGrain;
    ${landscape.clouds}
    float speck(vec2 p) { return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
    float hash(vec2 p) { p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*p.y*7.13+p.x); }
    // Same lamps and formula as the materials close by. The clouds take the sun, rain darkens what lies open to it.
    vec3 lit(vec3 n,float open,vec2 at) {
      vec3 sunlight=sunlight*cloudShade(at);
      vec3 sum=mix(hemiGround,hemiSky,.5+.5*n.y)*mix(.62,1.,open)+sunlight*max(0.,dot(n,uSun))*open+fillLight*max(0.,dot(n,fillFrom));
      return (sum+sunlight*vec3(.3,.247,.185)*(.3+.2*(1.-open))*max(.2,uSun.y)*(1.-uNight))*(1.-.34*uWeather.y*max(0.,n.y));
    }
    vec3 aired(vec3 c,float d) { return mix(c,fogColor,max(1.-exp(-max(0.,d-25.)/uAir.x),smoothstep(.72*uAir.y,uAir.y,d))); }`;
  const FINISH=`#include <tonemapping_fragment>
      #include <encodings_fragment>
      gl_FragColor.rgb=aired(gl_FragColor.rgb,d);`;
  const uniforms=extra=>({...U,...light,...extra});
  const standing=()=>new THREE.ShaderMaterial({
    side:THREE.DoubleSide,extensions:{derivatives:true},uniforms:uniforms(),
    vertexShader:`attribute vec4 face, tint; attribute vec2 cell; attribute float seed;
      varying vec3 vEye, vN; varying vec4 vTint; varying vec2 vCell, vKind;
      ${DEPTH}
      void main() {
        vEye=(modelMatrix*vec4(position.xyz,1.)).xyz-cameraPosition;
        vN=face.xyz/127.; vTint=tint; vCell=cell/${CELL}.; vKind=vec2(face.w,seed);
        gl_Position=distant(modelViewMatrix*vec4(position.xyz,1.));
      }`,
    fragmentShader:`${SHARED}
      varying vec3 vEye, vN; varying vec4 vTint; varying vec2 vCell, vKind;
      ${BLEACHED}
      // An opening in its bay, averaged over the pixel when it gets small.
      float opening(vec2 f,vec2 centre,vec2 half_,vec2 w) {
        vec2 e=clamp((half_-abs(f-centre))/max(w,vec2(.004))+.5,0.,1.);
        return e.x*e.y;
      }
      void main() {
        float d=length(vEye.xz);
        if(d<uAir.z*.97) discard;
        vec3 n=normalize(vN), v=normalize(vEye);
        if(dot(n,v)>0.) n=-n;
        vec3 c=pow(vTint.rgb,vec3(2.2)), glow=vec3(0.);
        float kind=floor(vKind.x+.5), open=1.;
        vec2 id=floor(vCell), f=vCell-id, w=fwidth(vCell);
        float far=smoothstep(.55,1.6,max(w.x,w.y));
        if(kind>.5 && kind<5.5 || kind>6.5) c=bleached(c*.95);
        vec3 plaster=c;
        if(kind>.5 && kind<5.5) {
          float seed=vKind.y, r=mix(hash(id+seed),.5,far), q=mix(hash(id*1.7+seed+9.),.5,far), street=step(vCell.y,1.);
          // Rain streaks and dust: walls are never one flat colour.
          float stain=texture2D(uGrain,vec2(vCell.x*.11+seed*.017,vCell.y*.045)).b-.5;
          c*=1.+.34*stain;
          open=mix(.5,1.,smoothstep(-.1,2.6,vCell.y));
          vec3 paint=vTint.a<.02?vec3(.05):pow(.5+.5*cos(6.283*(vTint.a*vec3(1.,1.3,1.7)+vec3(.62,.32,.18))),vec3(2.4))*.32+.02;
          vec3 pane=mix(vec3(.022,.03,.038),vec3(.2,.19,.165),step(.74,q)*.8);
          float hole=0., frame=0., slab=0.;
          if(kind<1.5) {
            // Tall sashes with painted louvres; some bays hold a timber balcony.
            float bow=step(r,.17)*(1.-street)*(1.-far);
            hole=mix(opening(f,vec2(.5,.5),vec2(.17,.27),w),opening(f,vec2(.5,.56),vec2(.3,.19),w),bow);
            frame=mix(opening(f,vec2(.5,.5),vec2(.25,.31),w),opening(f,vec2(.5,.46),vec2(.36,.41),w),bow);
            if(street>.5) { hole=opening(f,vec2(.5,.36),vec2(.2,.3)*step(.3,r),w); frame=opening(f,vec2(.5,.37),vec2(.27,.37),w); }
            c*=1.-.2*smoothstep(.93,1.,f.y)*(1.-far);
          } else if(kind<2.5) {
            // Open terraces: a pale slab, a rail and deep shade behind it.
            hole=opening(f,vec2(.5,.52),vec2(.42,.32),w); frame=opening(f,vec2(.5,.5),vec2(.45,.37),w);
            slab=opening(f,vec2(.5,.02),vec2(.6,.07),w)*(1.-street);
            pane*=.72; paint=mix(paint*.4,vec3(.38,.35,.3),step(.4,vTint.a));
            float rail=opening(f,vec2(.5,.22),vec2(.46,.13),w)*(1.-street);
            pane=mix(pane,mix(vec3(.13,.17,.18),c*.8,step(.55,fract(seed*.37))),rail);
          } else if(kind<3.5) {
            hole=opening(f,vec2(.5,.52),vec2(.43,.3),w); frame=opening(f,vec2(.5,.52),vec2(.47,.35),w); paint=vec3(.09,.1,.11);
          } else if(kind<4.5) {
            hole=opening(f,vec2(.5,.72),vec2(.3,.1),w)*step(.4,r); frame=0.;
          }
          float facing=1.-abs(dot(n,v));
          vec3 mirror=reflect(v,n), sky=pow(mix(fogColor,uSkyTop,clamp(mirror.y*1.4+.1,0.,1.)),vec3(2.2));
          c=mix(c,paint,clamp(frame-hole,0.,1.)*.86);
          c=mix(c,plaster*1.12,slab);
          c=mix(c,pane,hole);
          glow+=hole*sky*(.05+.75*pow(facing,4.))*(1.-.8*uNight);
          glow+=hole*uSunCol*step(.45,q)*2.2*pow(max(0.,dot(mirror,uSun)),180.)*(1.-uNight);
          // The street lamps reach the lowest storeys, but not the huts on the roofs (they are drawn as chapels).
          glow+=c*(1.-hole)*uNight*${LAMP}*(.3*step(kind,4.5)*(1.-smoothstep(.8,2.8,vCell.y))+.05);
          glow+=hole*uNight*step(q,.3)*mix(vec3(1.,.62,.27),vec3(.8,.85,.8),step(.24,q))*(.25+.5*r);
        } else if(kind>5.5 && kind<6.5) {
          vec2 p=(vEye+cameraPosition).xz;
          c*=.52+.3*texture2D(uGrain,p*.043).b; c*=.9+.2*hash(vec2(vKind.y,3.));
        }
        gl_FragColor=vec4(c*lit(n,open,(vEye+cameraPosition).xz)+glow,1.);
        ${FINISH}
      }`});
  // near: 1 draws the crowns that stand among the detailed streets, with the
  // ordinary depth; 0 the ones beyond.
  const leafy=near=>new THREE.ShaderMaterial({
    side:THREE.DoubleSide,uniforms:uniforms(),
    vertexShader:`attribute vec4 face, tint; varying vec3 vEye, vN; varying vec4 vTint; varying float vWood;
      ${DEPTH}
      void main() {
        vEye=(modelMatrix*vec4(position.xyz,1.)).xyz-cameraPosition; vN=face.xyz/127.; vTint=tint; vWood=face.w;
        vec4 p=modelViewMatrix*vec4(position.xyz,1.);
        gl_Position=${near?"projectionMatrix*p":"distant(p)"};
      }`,
    fragmentShader:`${SHARED}
      varying vec3 vEye, vN; varying vec4 vTint; varying float vWood;
      void main() {
        float d=length(vEye.xz), dots=speck(gl_FragCoord.xy);
        ${near?`if(d<${LOW?"92.":"131."}+8.*dots || d>uAir.z) discard;`:"if(d<uAir.z*.97) discard;"}
        vec3 n=normalize(vN), p=vEye+cameraPosition;
        float leaves=texture2D(uGrain,p.xy*.061+p.z*.043).b*.6+texture2D(uGrain,p.zy*.19+p.x*.07).b*.4, rim=abs(dot(n,normalize(vEye)));
        if(vWood<.5 && rim<(1.9*leaves-.45)*(1.-smoothstep(500.,1500.,d))) discard;
        vec3 c=pow(vTint.rgb,vec3(2.2))*(.12+1.05*leaves)*(.74+.26*n.y);
        // Close to the detailed streets a crown is as light as the trees in them (malta/streets/canopy.js); haze takes over far out.
        c*=mix(1.7,1.,smoothstep(300.,1500.,d));
        gl_FragColor=vec4(c*lit(n,.64+.36*n.y,p.xz),1.);
        ${FINISH}
      }`});
  // detail: with the shade of the houses and the light of the lamps from groundPlan().
  const ground=(map,shore,detail)=>new THREE.ShaderMaterial({
    extensions:{derivatives:true},defines:detail?{PLAN:1}:{},
    uniforms:uniforms({map:{value:map},coast:{value:shore},plan:{value:null}}),
    // Off the shore the sheet turns into shallow water and mixes with the sea below it. Alpha stays as the sea wrote it.
    blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,
    vertexShader:`attribute vec4 face; varying vec3 vEye, vN; varying vec2 vMap;
      ${DEPTH}
      void main() {
        vEye=(modelMatrix*vec4(position.xyz,1.)).xyz-cameraPosition; vN=face.xyz/127.; vMap=position.xz/${SIDE*UNIT}.+.5;
        gl_Position=distant(modelViewMatrix*vec4(position.xyz,1.));
      }`,
    fragmentShader:`uniform sampler2D map, coast, plan; uniform vec2 uOrigin; ${SHARED}
      varying vec3 vEye, vN; varying vec2 vMap;
      ${SCRUB}
      vec2 planned(vec2 at) { return texture2D(plan,(at*255.+.5)/256.).rg; }
      // Does the sun reach this spot, or is a house or a tree in its way?
      float sunny() {
        float lit=1.;
        #ifdef PLAN
          float level=length(uSun.xz), rise=uSun.y/level, far=2.;
          vec2 way=uSun.xz/(level*${SIDE}.);
          for(int i=0;i<${LOW?5:7};i++) {
            lit=min(lit,1.-smoothstep(-.4,1.6,planned(vMap+way*far).r*63.75-far*rise));
            far=far*${LOW?"1.9+1.5":"1.55+1.2"};
          }
        #endif
        return lit;
      }
      void main() {
        float d=length(vEye.xz);
        if(d<uAir.z*.97) discard;
        vec3 p=vEye+cameraPosition, n=normalize(vN);
        // The mirror of the water looks up from below the sea: the bottom of the sea would stand in it as a dark wall.
        if(cameraPosition.y<-.5 && p.y<-.4) discard;
        float shore=(texture2D(coast,(vMap*256.+.5)/257.).r-.5)*40., deep=max(0.,-shore);
        bool wet=p.y<1.2;
        if(deep>16. && wet) discard;
        vec3 c=pow(texture2D(map,vMap).rgb,vec3(2.2));
        float coarse=texture2D(uGrain,p.xz/310.).b, fine=texture2D(uGrain,p.xz/47.).b;
        // Earth and scrub, not roads and yards: only they have a colour of their own. Their patches are those of the
        // ground close by, as long as a pixel can show them.
        float sand=smoothstep(.62,.74,c.r);
        float soil=(1.-sand)*smoothstep(.44,.54,1.-min(c.r,min(c.g,c.b))/max(c.r,max(c.g,c.b)));
        vec2 q=p.xz-uOrigin, px=fwidth(q);
        float blur=max(px.x,px.y), macro=mix(sn(q*.24),.5,smoothstep(1.2,3.5,blur));
        float herb=mix(scrubAt(scrubBeds(q,macro),macro,.5),.5,smoothstep(5.,14.,blur));
        vec3 growth=(.76+.48*coarse)*mix(vec3(1.14,1.14,1.35),vec3(.49,.69,.85),herb);
        c*=mix(.66,.88,sand)*(.86+.28*fine)*mix(vec3(1.),growth,soil);
        // Limestone in level beds where the land is too steep for soil.
        float rock=max(1.-smoothstep(.72,.9,n.y),(1.-smoothstep(2.,14.,shore))*.8*(1.-sand));
        float beds=texture2D(uGrain,vec2(p.y/19.,(p.x+p.z)/420.)).b;
        c=mix(c,vec3(.42,.35,.24)*(.62+.6*beds)*(.8+.4*fine),rock);
        c*=mix(mix(.55,.85,sand),1.,smoothstep(.2,2.2,p.y+shore*.2));
        vec3 light=lit(n,1.,p.xz)-sunlight*cloudShade(p.xz)*max(0.,dot(n,uSun))*(1.-sunny());
        #ifdef PLAN
          light+=uNight*planned(vMap).g*${LAMP};
        #endif
        gl_FragColor=vec4(c*light,1.);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
        if(wet) {
          // Shallow water as engine/sea.js draws it: pale over the rock, then green, then the blue of the sea.
          vec3 water=mix(vec3(.13,.39,.42),vec3(.085,.235,.345),1.-exp(-deep*.13));
          water=mix(water,vec3(.46,.44,.35),.8*exp(-(.1+.3*deep)*vec3(1.5,.62,.5)))*1.15*uDay*(1.-.8*uNight);
          float clear=exp(-deep*.17)*smoothstep(16.,11.,deep)*(1.-pow(1.-abs(normalize(vEye).y),5.));
          float dry=clamp(shore/max(fwidth(shore),.05)+.5,0.,1.);
          gl_FragColor=vec4(mix(water,gl_FragColor.rgb,dry),mix(clear,1.,dry));
        }
        gl_FragColor.rgb=aired(gl_FragColor.rgb,d);
      }`});
  // Not marked as transparent: they have to be drawn before the depth is reset.
  const glowing=()=>new THREE.ShaderMaterial({
    blending:THREE.AdditiveBlending,depthWrite:false,uniforms:uniforms({uTall:{value:900}}),
    vertexShader:`attribute float seed; uniform float uTall; varying vec3 vC; varying float vD;
      ${DEPTH}
      void main() {
        vec3 eye=(modelMatrix*vec4(position.xyz,1.)).xyz-cameraPosition; vD=length(eye.xz);
        // Smaller than a pixel: dimmer instead of smaller.
        float size=uTall*2.1/max(vD,1.);
        vC=mix(vec3(1.,.48,.15),vec3(1.,.68,.38),step(38.,seed))*(.7+.006*seed)*min(1.,size*size*.3+.12);
        gl_PointSize=clamp(size,1.8,14.); gl_Position=distant(modelViewMatrix*vec4(position.xyz,1.));
      }`,
    fragmentShader:`uniform vec3 uAir; uniform float uNight; varying vec3 vC; varying float vD;
      void main() {
        if(vD<uAir.z*.97) discard;
        float r=max(0.,1.-2.*length(gl_PointCoord-.5));
        gl_FragColor=vec4(vC*(r*r*.9+.9*smoothstep(.55,.9,r))*uNight*exp(-max(0.,vD-25.)/uAir.x*.6)*(1.-smoothstep(.72*uAir.y,uAir.y,vD)),1.);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }`});
  let walls, leaves, grove, lights;

  // ---------- one square ----------
  function place(t,geometry,material,order,Kind=THREE.Mesh) {
    // The graphics card gets its own copy. What the page kept came to 90 MB for the whole island.
    for(const a of [geometry.index,...Object.values(geometry.attributes)])
      (a?.data || a)?.onUpload(function() { this.array=null; });
    const mesh=new Kind(geometry,material);
    mesh.position.set(t.x0+HALF,0,t.z0+HALF); mesh.scale.setScalar(1/UNIT);
    mesh.updateMatrix(); mesh.updateMatrixWorld(true); mesh.matrixAutoUpdate=false; mesh.renderOrder=order;
    mesh.userData.ring=material===grove?"in":"out";
    return mesh;
  }
  function* make(t,detail) {
    const data=yield* malta.square(t.i,t.j), made=[];
    yield;
    const map=yield* picture(t,data,detail);
    const soil=ground(map,shoreline(malta.coastline(t.i,t.j)),detail), tall=[];
    made.push(place(t,yield* land(t,detail),soil,-6));
    out.start(t.x0+HALF,t.z0+HALF);
    let k=0;
    const houses=byCell(t,data.features.filter(f=>f.type<100),f=>[(f.x0+f.x1)/2,(f.z0+f.z1)/2]);
    // Everything else that stands here and has a simple version of its own.
    const things=byCell(t,t.things ||= thingsIn(t),q=>[q.x,q.z]);
    for(let c=0;c<GRID*GRID;c++) {
      for(const f of houses[c]) {
        const rise=building(f,detail);
        if(rise && detail) tall.push([f,rise]);
        if(++k%12===0) yield;
      }
      for(const q of things[c]) {
        scratch.reset(out.x,out.z); scratch.at(q.x,q.y,q.z,q.ry); q.far(scratch);
        adopt(scratch,detail===2?.5:detail?1.1:3); yield;
      }
      out.close();
    }
    if(out.ni) made.push(place(t,out.geometry(),walls,-6));
    const posts=yield* lamps(t,data,detail);
    if(posts.length) { const m=place(t,points(posts),lights,-5.5,THREE.Points); m.lamp=true; made.push(m); }
    if(detail) soil.uniforms.plan.value=yield* groundPlan(t,tall);
    if(detail) {
      out.start(t.x0+HALF,t.z0+HALF); k=0;
      for(const cell of byCell(t,maltaCanopy.trees(t.i,t.j),q=>q)) {
        for(const [x,z,h,foot] of cell) { crown(x,z,h,foot); if(++k%60===0) yield; }
        out.close();
      }
      if(out.ni) {
        const g=out.geometry();
        made.push(place(t,g,leaves,-6));
        const close=place(t,g,grove,0); close.grove=true; made.push(close);
      }
    }
    return made;
  }
  function thingsIn(t) {
    const found=[], n=Math.ceil(SIDE/CH)+1, a=Math.floor(t.x0/CH), b=Math.floor(t.z0/CH);
    for(let i=a;i<=a+n;i++) for(let j=b;j<=b+n;j++) for(const q of CELLAT[slot(i,j)]?.cmds || [])
      if(q.far && q.x>=t.x0 && q.x<t.x0+SIDE && q.z>=t.z0 && q.z<t.z0+SIDE) found.push(q);
    return found;
  }
  function forget(t) {
    for(const m of t.meshes) {
      const {map,coast,plan}=m.material.uniforms;
      scene.remove(m); m.geometry.dispose();
      if(map) { map.value.dispose(); coast.value.dispose(); plan.value?.dispose(); m.material.dispose(); }
    }
    t.meshes=[]; t.detail=-1;
  }
  function clear() { job=null; lastX=1e9; for(const t of known) if(t.meshes.length) forget(t); }
  // Nothing of it is left in the page to draw it again from.
  gl.domElement.addEventListener("webglcontextrestored",clear);
  const away=(t,x,z)=>Math.hypot(Math.max(t.x0-x,0,x-t.x0-SIDE),Math.max(t.z0-z,0,z-t.z0-SIDE));
  const wish=(t,d)=>{
    const now=t.meshes.length?t.detail:-1, near=k=>d<(now>=k?MARGIN:0)+(k===2?ROOFTOPS:OUTLINES);
    return near(2)?2:near(1)?1:0;
  };

  function begin() {
    known=malta.squares().map(k=>{ const i=Math.round(k/100), j=k-100*i; return {i,j,x0:i*SIDE,z0:j*SIDE,meshes:[],detail:-1}; });
    for(const t of known) squares.set(t.i*100+t.j,t);
    walls=standing(); leaves=leafy(0); grove=leafy(1); lights=glowing();
    // Where the far city was drawn, the picture is marked as just nearer than
    // the sky, as if it were 5 km away. The detailed city then covers it, the
    // sky leaves it alone and engine/picture.js doesn't treat it as sky.
    stamp=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
      colorWrite:false,depthFunc:THREE.GreaterDepth,
      vertexShader:"void main(){ gl_Position=vec4(position.xy,.99996,1.); }",fragmentShader:"void main(){ gl_FragColor=vec4(0.); }"}));
    stamp.frustumCulled=false; stamp.renderOrder=-5;
    const s=sea.material;
    water=new THREE.Mesh(new THREE.RingGeometry(1,60000,48,1).rotateX(-Math.PI/2),new THREE.ShaderMaterial({
      uniforms:{...s.uniforms,limited:{value:0}},extensions:s.extensions,
      vertexShader:`uniform float uTime; varying vec3 vW; varying vec2 vTile; varying float vD; ${DEPTH}
        void main() { vec3 p=(modelMatrix*vec4(position,1.)).xyz; vW=p; vTile=p.xz; vec4 q=viewMatrix*vec4(p,1.); vD=length(q.xyz); gl_Position=distant(q); }`,
      fragmentShader:s.fragmentShader.replace("void main() {","void main() {\n    float vD=distance(vW,cameraPosition);\n    if(length(vW.xz-cameraPosition.xz)<uAir.z*.97) discard;").replace("varying float vD;","")}));
    water.position.y=sea.position.y; water.frustumCulled=false; water.renderOrder=-7;
  }
  // The rest of the map has arrived. Squares beside it were drawn without what reaches over their edge.
  function refresh() {
    lastX=1e9; streets.clear();
    for(const t of known) if(t.edge) t.detail=-1;
  }
  function show(on) { if(!stamp || !!stamp.parent===on) return; for(const m of [stamp,water]) on?scene.add(m):scene.remove(m); }
  // Picks the square that is most missed. Returns how many are not there at all.
  function plan(x,z) {
    let best, least=1e9, left=0;
    for(const t of known) {
      const d=away(t,x,z);
      t.away=d;
      if(malta.late(t.i,t.j)) continue;   // not there yet
      if(d>PICTURE.city) { if(d>PICTURE.city+SIDE && t.meshes.length) forget(t); continue; }
      const want=wish(t,d);
      if(want===t.detail) continue;
      const rank=d+(t.meshes.length?700:0);
      if(!t.meshes.length) left++;
      if(rank<least) { least=rank; best=t; best.want=want; }
    }
    plan.best=best;
    return left;
  }
  let missing=0;   // squares in sight that are not drawn at all
  function work(x,z,budget) {
    const until=performance.now()+budget;
    do {
      if(!job) {
        plan(x,z);
        if(!plan.best) return missing=0;
        const t=plan.best;
        job={t,want:t.want,run:make(t,t.want)};
      }
      const r=job.run.next();
      if(r.done) {
        const {t,want}=job;
        forget(t); t.meshes=r.value; t.detail=want; job=null;
        t.edge=[-1,0,1].some(a=>[-1,0,1].some(b=>malta.late(t.i+a,t.j+b)));
        for(const m of t.meshes) scene.add(m);
      }
    } while(performance.now()<until);
    return missing=plan(x,z);
  }
  // On arrival: all that can be seen from here before the picture opens. At the very beginning only what stands close by,
  // so that nobody waits for it; the rest comes up out of the haze in the first seconds.
  async function arrive(x,z,quick=false) {
    if(x<8000) return;
    if(!known.length) begin();
    for(let i=0;i<120 && work(x,z,24) && !(quick && plan.best?.away>160);i++) await frameDone();
  }
  function step() {
    const {x,z}=RIG.position, on=x>8000 && known.length>0;
    show(on);
    U.uAir.value.set(x>8000?PICTURE.clear*WEATHER.clear():0,PICTURE.city,Math.max(RF*.8,RF-26));
    if(!on) return clear();
    if(job || Math.hypot(x-lastX,z-lastZ)>30 || plan.best) { lastX=x;lastZ=z; work(x,z,(LOW?1.6:2.6)*(missing?2.5:1)); }
    water.position.x=x; water.position.z=z; water.updateMatrix(); water.updateMatrixWorld();
  }
  function draw() {
    if(!stamp?.parent) return;
    light.hemiSky.value.copy(hemi.color).multiplyScalar(hemi.intensity); light.hemiGround.value.copy(hemi.groundColor).multiplyScalar(hemi.intensity);
    light.sunlight.value.copy(key.color).multiplyScalar(key.intensity); light.fillLight.value.copy(fill.color).multiplyScalar(fill.intensity);
    light.fillFrom.value.copy(fill.position).sub(fill.target.position).normalize();
    const night=U.uNight.value>.03;
    lights.uniforms.uTall.value=gl.domElement.height/Math.tan(cam.fov*Math.PI/360)/2;
    for(const t of known) if(t.meshes.length) for(const m of t.meshes) if(m.grove) m.visible=t.away<U.uAir.value.z; else if(m.lamp) m.visible=night;
  }
  ON.step.push(step); ON.draw.push(draw);
  return {arrive,refresh,squares,stats:()=>({made:known.filter(t=>t.meshes.length).length,busy:!!job})};
})();
