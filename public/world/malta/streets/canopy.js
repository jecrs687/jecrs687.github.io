// The trees and shrubs along Malta's streets: where they stand, how much of each is drawn from where
// Emma is, and the mesh that holds all of them. malta/streets/tree-forms.js grows their shapes.
"use strict";
const maltaCanopy = (()=>{
  const tiles=new Map();
  function load(data) {
    tiles.clear();
    if(!data) return;
    for(let p=0;p+8<=data.byteLength;) {
      const i=data.getInt16(p,true), j=data.getInt16(p+2,true), length=data.getUint32(p+4,true);
      p+=8;
      if(length%5 || p+length>data.byteLength) {tiles.clear();return;}
      tiles.set(i*100+j,new DataView(data.buffer,data.byteOffset+p,length));
      p+=length;
    }
  }

  // Every known tree of a square kilometre: [x, z, height, where the crown of a palm begins].
  function trees(i,j) {
    const tile=tiles.get(i*100+j), found=[];
    if(tile) for(let k=0;k<tile.byteLength;
      k+=5) found.push([i*1024+tile.getInt16(k,true)/10,j*1024+tile.getInt16(k+2,true)/10,tile.getUint8(k+4)]);
    for(const t of planted) if(Math.floor(t.x/1024)===i && Math.floor(t.z/1024)===j) found.push([t.x,t.z,t.h,
      /date|fan/.test(t.kind)?.8:.2]);
    return found;
  }
  const picture=treeForms.picture;
  let material;
  function leaves() {
    if(material) return material;
    const m=new THREE.MeshLambertMaterial({map:picture(),alphaTest:.37,side:THREE.DoubleSide,alphaToCoverage:!LOW});
    m.onBeforeCompile=s=>{
      islandDaylight.light(s);
      s.uniforms.uSunCol=U.uSunCol; s.uniforms.uSkyLow=U.uSkyLow; s.uniforms.uTime=U.uTime; s.uniforms.uWind=wind;
      s.vertexShader="attribute vec4 leaf, tint; uniform float uTime, uWind; varying vec4 vTint; varying float vThin;\n"
        +s.vertexShader
        .replace("#include <beginnormal_vertex>","vec3 objectNormal=leaf.xyz;")
        .replace("#include <begin_vertex>",`#include <begin_vertex>
          float sway=abs(leaf.w);
          vTint=vec4(tint.rgb*tint.rgb,leaf.w<0.?.35:step(.004,sway));   // a: how much light comes through
          // Fronds and grass keep their shape from the edge; the pictures of palms are the lower left quarter of the sheet.
          vThin=leaf.w<0. || max(uv.x,uv.y)<.5?.2:vTint.a;
          if(leaf.w<0.) transformed.y-=.45*smoothstep(9.,14.,length((modelViewMatrix*vec4(position,1.)).xyz));
          // The whole tree leans in slow gusts that cross the street; its leaves flutter on top of that.
          vec2 root=(modelMatrix*vec4(position,1.)).xz;
          float gust=.6*sin(uTime*.8+dot(root,vec2(.045,.06)))+.4*sin(uTime*1.9+dot(root,vec2(.11,-.07)));
          transformed.xz+=uWind*tint.a*.2*(.7+gust)*vec2(.8,.6);
          transformed+=uWind*sway*.07*vec3(sin(uTime*2.3+position.x*1.7+position.z*1.3),.6*sin(uTime*3.1+position.x*2.3),
            cos(uTime*2.+position.z*1.9+position.y));`);
      s.fragmentShader="uniform vec3 uSunCol, uSkyLow; varying vec4 vTint; varying float vThin;\n"+s.fragmentShader
        // The normals belong to the crown, not to the card: a card seen from behind keeps them.
        .replace("#include <normal_fragment_begin>","vec3 normal=normalize(vNormal), geometryNormal=normal;")
        .replace("#include <alphatest_fragment>",`
          diffuseColor.rgb*=vTint.rgb/max(diffuseColor.a,.02);
          // Cards seen from the edge and leaves at the lens thin out instead of smearing.
          vec3 face=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
          float eye=length(vViewPosition), clear=smoothstep(.16,.44,abs(dot(face,vViewPosition))/eye)*smoothstep(.5,1.3,eye);
          diffuseColor.a*=mix(1.,clear,vThin);
          // Cutout edges stay crisp at any distance.
          diffuseColor.a=clamp((diffuseColor.a-.37)/max(fwidth(diffuseColor.a),.0001)+.5,0.,1.);
          if(diffuseColor.a<.02) discard;`)
        .replace("#include <lights_fragment_end>",`#include <lights_fragment_end>
          // Leaves let light through: sky from the far side, and the sun when it stands behind them.
          vec3 toSun=mat3(viewMatrix)*uSun;
          float back=max(0.,-dot(normal,toSun))*.8+.12, along=pow(max(0.,dot(-toSun,normalize(vViewPosition))),4.);
          totalEmissiveRadiance+=vTint.a*diffuseColor.rgb*vec3(1.1,1.25,.45)*uSunCol*back*(.32+1.4*along)*day.z*(1.-uNight);
          totalEmissiveRadiance+=vTint.a*diffuseColor.rgb*uSkyLow*uSkyLow*day.x*.45;`);
    };
    return material=m;
  }

  // ---------- the mesh: sprays of the hedges first, then the trees in the detail their distance asks for ----------
  // Two meshes share the arrays. `mesh` holds what can throw a shadow near Emma, `rest` what stands too far away for that.
  // malta/atlas.js draws the next map while Emma still walks in this one: what is planted there waits in `coming` until show().
  const wind={value:1}, planted=[], standing=[], crowns=[], occupied=new Set();
  let coming=null;
  const NEAR=LOW?13:21, MIDDLE=LOW?34:39, SHADED=40, STEP=7;
  const room={vertices:0,indices:0};                                       // how much the arrays can hold
  const used={vertices:0,indices:0}, hedges={vertices:0,indices:0};        // how much is in them, and how much of that is hedges
  let mesh, rest, pos, leaf, tint, uv, index, px=0, pz=0, seenX=0, seenZ=0, reach=0;
  const LAYOUT=[["position",3,Float32Array,false],["leaf",4,Int8Array,true],["tint",4,Uint8Array,true],["uv",2,Uint16Array,true]];
  function hold(vertices,indices) {
    if(used.vertices+vertices<=room.vertices && used.indices+indices<=room.indices) return;
    room.vertices=Math.max(room.vertices*1.5,used.vertices+vertices,12000)|0;
    room.indices=Math.max(room.indices*1.5,used.indices+indices,18000)|0;
    const geo=new THREE.BufferGeometry(), old=mesh?.geometry;
    [pos,leaf,tint,uv]=LAYOUT.map(([name,size,Kind,scaled])=>{
      const list=new Kind(room.vertices*size);
      if(old) list.set(old.attributes[name].array);
      geo.setAttribute(name,new THREE.BufferAttribute(list,size,scaled).setUsage(THREE.DynamicDrawUsage));
      return list;
    });
    const list=new Uint32Array(room.indices);
    if(old) list.set(index);
    geo.setIndex(new THREE.BufferAttribute(index=list,1).setUsage(THREE.DynamicDrawUsage));
    const far=new THREE.BufferGeometry().setIndex(geo.index);
    for(const [name] of LAYOUT) far.setAttribute(name,geo.attributes[name]);
    if(!mesh) {
      [mesh,rest]=["Trees","Trees beyond the shadows"].map(name=>{
        const m=new THREE.Mesh(geo,leaves());
        m.name=name; m.frustumCulled=false; m.receiveShadow=m.userData.still=true;
        scene.add(m);
        return m;
      });
      mesh.castShadow=true;
    }
    rest.geometry.dispose(); old?.dispose();
    mesh.geometry=geo; rest.geometry=far;
  }
  // `solids` collects the trunks.
  function begin(x,z,solids) {
    coming={x,z,solids,occupied:new Set(),standing:[],crowns:[],sprays:[]};
    for(const t of planted) if(Math.abs(t.x-x)<240 && Math.abs(t.z-z)<240) stand(t,coming);
  }
  // The new map is there: its trees and hedges take the place of the old ones.
  function show() {
    px=coming.x; pz=coming.z;
    standing.length=crowns.length=used.vertices=used.indices=0; occupied.clear();
    for(const t of coming.standing) standing.push(t);
    for(const c of coming.crowns) crowns.push(c);
    for(const k of coming.occupied) occupied.add(k);
    for(const s of coming.sprays) card(...s);
    coming=null;
    hedges.vertices=used.vertices; hedges.indices=used.indices;
    if(mesh) for(const m of [mesh,rest]) { m.position.set(px,0,pz); m.updateMatrix(); m.updateMatrixWorld(); }
    const {x,z}=RIG.position, here=Math.abs(x-px)<100 && Math.abs(z-pz)<100;
    stamp(here?x:px,here?z:pz,true);
  }
  // Emma has walked on: trees close to him get their twigs, those behind him lose them.
  ON.step.push(()=>{
    wind.value=calm?0:1;
    if(!mesh || px<8000) return;
    const {x,z}=RIG.position;
    if(Math.hypot(x-seenX,z-seenZ)>STEP || reach!==RF) stamp(x,z);
  });
  function stamp(x,z,all) {
    seenX=x; seenZ=z; reach=RF;
    used.vertices=hedges.vertices; used.indices=hedges.indices;
    grow(x,z,0,SHADED);
    const shaded=used.indices;
    grow(x,z,SHADED,RF+12);
    blades(x,z);
    if(!mesh) return;
    const geo=mesh.geometry, from=all?0:hedges.vertices;
    mesh.visible=shaded>0; rest.visible=used.indices>shaded;
    geo.setDrawRange(0,shaded); rest.geometry.setDrawRange(shaded,used.indices-shaded);
    for(const [name,size] of LAYOUT) send(geo.attributes[name],from*size,used.vertices*size);
    send(geo.index,all?0:hedges.indices,used.indices);
  }
  // The trees between two distances from Emma.
  function grow(x,z,from,to) {
    for(const t of standing) {
      const d=Math.hypot(t.x-x,t.z-z);
      if(d>=from && d<to) copy(t,treeForms.form(t.kind,t.h,d<NEAR?0:d<MIDDLE?1:2,t.seed));
    }
  }
  // Blades of grass on the lawns round Emma, always at the same spots. The street picture tells what the ground is:
  // red is paving, green the kind of field (see paintLand() in malta/atlas.js). The shader sinks them at the edge.
  const LAWN=100, BRUSH=175, GRASS=16, GAP=.4, DRY=[.3,.26,.12];
  // The colour of a lawn as the shader of the ground makes it (engine/materials.js), a little fresher at the tips.
  function lawnColour(x,z) {
    const c=maltaVerge(x,z).map((v,i)=>(v/255)**2*[.27,.49,.35][i]), grey=.3*c[0]+.59*c[1]+.11*c[2];
    return c.map((v,i)=>(.72*v+.28*grey)*[.76,.8,.62][i]);
  }
  function blades(x,z) {
    const data=malta.paved;
    if(LOW || !data) return;
    const n=Math.ceil(GRASS/GAP), a=Math.floor(x/GAP), b=Math.floor(z/GAP);
    for(let i=a-n;i<a+n;i++) for(let j=b-n;j<b+n;j++) {
      const u=(i+hash2(i,j))*GAP, v=(j+hash2(j,i+9))*GAP, p=malta.groundAt(u,v);
      if((u-x)**2+(v-z)**2>GRASS*GRASS || !data[p+3] || data[p]>20) continue;
      const kind=data[p+1], tall=Math.abs(kind-BRUSH)<9;
      if(!tall && Math.abs(kind-LAWN)>9 || tall && hash2(i,j+5)<.7) continue;
      const h=(tall?.3:.12)*(.7+.6*hash2(i+3,j)), y=groundH(u,v), turned=hash2(i,j+2)*TAU, light=.85+.3*hash2(j,i);
      if(tall) card(u,y-.02,v,turned,1.4,h,h*1.25,DRY,light,treeForms.SMALL,0,.5,-50);
      else card(u,y-.02,v,turned,1.4,h,.62,lawnColour(u,v),light,treeForms.SMALL,.5,.5,-24);
    }
  }
  // Sends a part of a list to the graphics card. A part that still waits for its picture has to go along: without
  // it the trees of the last map stay in the list and hang in the air over the new one.
  function send(list,from,to) {
    const part=list.updateRange;
    if(part.count>=0) { from=Math.min(from,part.offset); to=Math.max(to,part.offset+part.count); }
    part.offset=from; part.count=to-from; list.needsUpdate=true;
  }
  // Turns, stretches and colours a grown form into the mesh.
  function copy(t,form) {
    const n=form.pos.length/3, first=used.vertices, s=t.h/form.H, c=Math.cos(t.turn)*s, k=Math.sin(t.turn)*s, x=t.x-px, z=t.z-pz;
    const cn=Math.cos(t.turn), kn=Math.sin(t.turn);
    hold(n,form.index.length);
    for(let i=0,a=first*3,b=first*4;i<n;i++,a+=3,b+=4) {
      const u=form.pos[3*i], v=form.pos[3*i+2], nu=form.leaf[4*i], nv=form.leaf[4*i+2];
      pos[a]=x+c*u+k*v; pos[a+1]=t.y+s*form.pos[3*i+1]; pos[a+2]=z-k*u+c*v;
      leaf[b]=cn*nu+kn*nv; leaf[b+1]=form.leaf[4*i+1]; leaf[b+2]=cn*nv-kn*nu; leaf[b+3]=form.leaf[4*i+3];
      tint[b]=Math.min(255,form.tint[4*i]*t.tone); tint[b+1]=Math.min(255,form.tint[4*i+1]*t.tone);
      tint[b+2]=Math.min(255,form.tint[4*i+2]*t.tone); tint[b+3]=form.tint[4*i+3];
    }
    uv.set(form.uv,first*2);
    for(let i=0,q=used.indices;i<form.index.length;i++) index[q+i]=first+form.index[i];
    used.vertices+=n; used.indices+=form.index.length;
  }

  // One card of leaves from (x,y,z) outwards, for hedges, climbers and brush.
  function spray(x,y,z,angle,elevation,length,width,colour,light,tile=treeForms.BROAD) {
    if(coming.sprays.length<(LOW?2250:5000)) coming.sprays.push([x,y,z,angle,elevation,length,width,colour,light,tile]);
  }
  // `from` and `part`: which piece of the picture's foot is used; `sway`: how far the tip moves (grass: below zero).
  function card(x,y,z,angle,elevation,length,width,colour,light,tile,from=0,part=1,sway=64) {
    hold(4,6);
    const c=Math.cos(angle), s=Math.sin(angle), rise=Math.sin(elevation), out=Math.cos(elevation), first=used.vertices;
    for(let i=0;i<4;i++) {
      const v=i>>1, a=width*(i%2-.5), b=length*v, k=light*(v?1.6:sway<0?1.1:.8), p=first+i;
      // Grass takes the light of the ground it stands on, so no card stands out.
      const aside=sway<0?0:.5, up=.78+v*.18, l=127/Math.hypot(aside,up);
      const [U,V]=treeForms.place(tile,from+i%2*part,v*part);
      pos[3*p]=x-px+c*b*out-a*s; pos[3*p+1]=y+b*rise; pos[3*p+2]=z-pz+s*b*out+a*c;
      leaf[4*p]=aside*c*l; leaf[4*p+1]=up*l; leaf[4*p+2]=aside*s*l; leaf[4*p+3]=v?sway:sway/8;
      for(let j=0;j<3;j++) tint[4*p+j]=255*Math.sqrt(Math.min(1,colour[j]*k));
      tint[4*p+3]=0;
      uv[2*p]=U*65535; uv[2*p+1]=V*65535;
    }
    index.set([first,first+2,first+1,first+2,first+3,first+1],used.indices);
    used.vertices+=4; used.indices+=6;
  }

  // ---------- which tree stands where ----------
  // Neighbours are mostly of one kind, as people plant them in rows. Towns have oaks and figs, the
  // country carobs and olives. Pines need height.
  function pick(x,z,h,seed) {
    const row=hash2(Math.floor(x/64),Math.floor(z/64)), k=hash2(seed,70)<.72?row:hash2(seed,71);
    if(h>4 && hash2(seed,72)<.1) return "spire";
    if(h<2.7) return k<.45?"oleander":"olive";
    if(h>6.4 && k>.62) return "pine";
    return maltaSettlement(x,z)==="town"?k<.42?"holm":k<.7?"ficus":k<.85?"carob":"olive":k<.36?"carob":k<.78?"olive":"holm";
  }
  const cell=(x,z)=>Math.floor(x/2)*32768+Math.floor(z/2);
  function describe(x,y,z,seed,h,kind) {
    seed|=0;
    if(!kind) kind=pick(x,z,h,seed);
    else if(kind==="broad") kind=hash2(Math.floor(x/64),Math.floor(z/64))<.6?"holm":"ficus";
    if(kind==="spire") h*=1.42;
    return {x,y,z,seed,h,kind,turn:hash2(seed,73)*TAU,tone:.92+.16*hash2(seed,74)};
  }
  function stand(t,{occupied,standing,crowns,solids}) {
    if(occupied.has(cell(t.x,t.z)) || standing.length>=(LOW?110:220)) return;
    occupied.add(cell(t.x,t.z)); standing.push(t);
    solids?.push({x:t.x,z:t.z,r:clamp(.045*t.h,.12,.32),y0:t.y-.3,y1:t.y+t.h*.4});
    // Every lump of leaves is a ball that the camera keeps out of.
    const form=treeForms.form(t.kind,t.h,2,t.seed), s=t.h/form.H, c=Math.cos(t.turn)*s, k=Math.sin(t.turn)*s;
    for(const [x,y,z,r] of form.lumps) crowns.push([t.x+c*x+k*z,t.y+s*y,t.z-k*x+c*z,s*r]);
  }
  // A tree of the surroundings that are being drawn: between begin() and show().
  function tree(x,y,z,seed,h=4.2+1.2*hash2(seed,70),kind) { stand(describe(x,y,z,seed,h,kind),coming); }
  // A tree of a landmark. It is there whenever its surroundings are.
  function plant(kind,x,z,h,{y=groundH(x,z),seed=x*13+z*29}={}) {
    const t=describe(x,y,z,seed,h,kind);
    planted.push(t);
    // Its site was built late.
    if(mesh && Math.abs(x-px)<240 && Math.abs(z-pz)<240) { stand(t,{occupied,standing,crowns}); seenX=1e9; }
    if(coming && Math.abs(x-coming.x)<240 && Math.abs(z-coming.z)<240) stand(t,coming);
  }
  // The island's own models have their Maltese kin here.
  const KIN={palm_a:["palm",3.76],tree_oak:["carob",4.3],tree_small:["holm",3.3]};
  function adopt(name,x,y,z,s) {
    if(!KIN[name]) return false;
    const [kind,h]=KIN[name];
    plant(kind==="palm"?s>1.28?"fan":"date":kind,x,z,h*s,{y});
    return true;
  }
  function populate(cx,cz,roads,g,known,access) {
    const candidates=[];
    for(const f of known) if(f.type===101) candidates.push([0,f.x0,f.z0,6.8]);
    const radius=LOW?96:137;
    for(let i=Math.floor((cx-radius)/1024);i<=Math.floor((cx+radius)/1024);i++)
      for(let j=Math.floor((cz-radius)/1024);j<=Math.floor((cz+radius)/1024);j++) {
        const tile=tiles.get(i*100+j);
        if(!tile) continue;
        for(let k=0;k<tile.byteLength;k+=5) {
          const x=i*1024+tile.getInt16(k,true)/10,z=j*1024+tile.getInt16(k+2,true)/10;
          const d=(x-cx)**2+(z-cz)**2;
          if(d<radius*radius) candidates.push([d,x,z,tile.getUint8(k+4)]);
        }
      }
    g.save();g.globalCompositeOperation="destination-out";
    const selected=[];
    for(const [,x,z,h] of candidates.sort((a,b)=>a[0]-b[0])) {
      if(selected.length>=(LOW?70:135)) break;
      if(tritonSquare.holds(x,z) || floriana.holds(x,z) || floriana.clear(x,z) || maltaGardens.holds(x,z) || access(x,z,.62) || maltaDistricts.frontageZone(x,z) || malta.distance(x,z)<4 || bayStreet.treeless(x,z) || paceville.inLane(x,
        z) || maltaStreets.ursulaLane(x,z)) continue;
      if(maltaGuide.some(p=>(p.x-x)**2+(p.z-z)**2<17**2 || (p.tx-x)**2+(p.tz-z)**2<15**2)) continue;
      if(malta.roofs.get(keyOf(x,z))?.some(o=>malta.inside(o.f,x,z))) continue;
      if(selected.some(([u,v])=>(u-x)**2+(v-z)**2<Math.max(8,h*h*.18))) continue;
      if(roads.get(keyOf(x,z))?.some(e=>{
        const t=clamp(((x-e.a)*e.dx+(z-e.b)*e.dz)/(e.len*e.len),0,1);
        return (x-e.a-t*e.dx)**2+(z-e.b-t*e.dz)**2<(e.road.val*.5+.64)**2;
      })) continue;
      const y=groundH(x,z);
      if(y<.8 || Math.abs(groundH(x+1,z)-groundH(x-1,z))>1) continue;
      selected.push([x,z]);
      tree(x,y,z,Math.floor(11*x+29*z),h);
      const gradient=g.createRadialGradient(x,z,0,x,z,h*.51);
      gradient.addColorStop(0,"rgba(0,0,0,.44)");gradient.addColorStop(.29,"rgba(0,0,0,.19)");
      gradient.addColorStop(1,"rgba(0,0,0,0)");
      g.fillStyle=gradient;g.fillRect(x-h,z-h,2*h,2*h);
    }
    g.restore();
  }
  return {picture,load,trees,begin,tree,plant,adopt,spray,populate,show,crowns,standing};
})();
const streetTree = maltaCanopy.tree;
