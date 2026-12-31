// Shops of the open map. Each one gets a stretch of one wall, once, wherever
// the player stands. The house is then built around it: its ground floor stays
// open there, and the house draws the shopfront itself (see facades.js).
// Names are written for the nearest shops only. No third-party imagery.
"use strict";
const maltaShops=(()=>{
  const REACH=LOW?55:86, MOST=LOW?40:80;
  const venues=[], walls=new Map();          // footprint number → its shops
  const dark=["#233334","#62332b","#314e53","#25292e","#493e32"];
  const timber=["#63352c","#2f5548","#273343","#b9ae82","#6e252e"];
  function load(places) {
    venues.length=0; walls.clear();
    for(const [x,z,kind,name] of places) venues.push({x,z,kind,name,done:false});
  }

  // Doors, bars and arcades that other files build in front of a house. The
  // house leaves that part of its ground floor out, or all of it up to "top".
  const reserved=[];
  const reserve=(x,z,half,door=false,top=0)=>reserved.push({x,z,half,door,top});

  // ---------- which wall ----------
  // Prefer visible frontage over a rear or party wall. Skip mall interiors,
  // authored blocks, steep slopes and shops too far from a mapped road.
  function nearest(x,z,houses,all,roads) {
    let best=17, match;
    for(const f of houses) {
      if(x<f.x0-9 || x>f.x1+9 || z<f.z0-9 || z>f.z1+9) continue;
      for(let i=0;i<f.pts.length;i++) {
        const [a,b]=f.pts[i], [p,q]=f.pts[(i+1)%f.pts.length], len=Math.hypot(p-a,q-b);
        if(len<3.52 || Math.abs(groundH(a,b)-groundH(p,q))>.13*len) continue;
        if((walls.get(f.id)||[]).filter(s=>s.edge===i).length>=Math.max(1,Math.floor(len/5.5))) continue;
        const c=(p-a)/len, s=(q-b)/len, t=clamp((x-a)*c+(z-b)*s,1.76,len-1.76);
        const u=a+t*c, v=b+t*s, dist=Math.hypot(u-x,v-z);
        if(dist>best || dist>11) continue;
        const dir=malta.inside(f,u-s*.19,v+c*.19)?-1:1, nx=-s*dir, nz=c*dir;
        if(all.some(o=>o!==f && u+nx>o.x0 && u+nx<o.x1 && v+nz>o.z0 && v+nz<o.z1 && malta.inside(o,u+nx,v+nz))) continue;
        for(const {a:ra,b:rb,dx,dz,len:length,road} of roads.get(keyOf(u,v))||[]) {
          if(Math.abs(nx*dx+nz*dz)>.59*length) continue;
          const k=clamp(((u-ra)*dx+(v-rb)*dz)/(length*length),0,1);
          const ex=ra+k*dx-u, ez=rb+k*dz-v, gap=ex*nx+ez*nz;
          if(gap<1.52 || gap>12 || Math.abs(ex*nz-ez*nx)>3.6) continue;
          const cost=dist+.37*gap;
          if(cost>=best) continue;
          best=cost;
          match={f,u,v,edge:i,at:t,space:gap-road.val/2};
        }
      }
    }
    return match;
  }
  const byHand=f=>f.site || f.monument || f.pv || f.stairClub || f.central || f.harbour || f.north || f.spi || f.port || f.mer || f.bars;
  // In the order of the map data, so that the result never depends on the way
  // that the player came. "reach" is half the side of the map in memory.
  function assign(x,z,list,roads,reach) {
    const fresh=venues.filter(v=>!v.done && Math.abs(v.x-x)<reach && Math.abs(v.z-z)<reach);
    if(!fresh.length) return;
    const all=list.filter(f=>f.type<100), houses=all.filter(f=>[0,1,2,4,8].includes(f.type) && !byHand(f));
    for(const venue of fresh) {
      venue.done=true;
      const {x,z,kind,name}=venue;
      if(paceville.inLane(x,z) || maltaStreets.ursulaLane(x,z) || Math.hypot(x-40795,z-19650)<14) continue;
      // Buildings that are drawn by hand have their own shops and signs.
      if(all.some(f=>x>f.x0 && x<f.x1 && z>f.z0 && z<f.z1 && byHand(f) && malta.inside(f,x,z))) continue;
      const wall=nearest(x,z,houses,all,roads);
      if(!wall || maltaGuide.some(p=>Math.hypot(p.tx-wall.u,p.tz-wall.v)<10)) continue;
      const shop={kind,name,edge:wall.edge,at:wall.at,space:wall.space}, there=walls.get(wall.f.id);
      if(there) there.push(shop); else walls.set(wall.f.id,[shop]);
    }
  }
  // Streets where every house has a shop, also where the map names none:
  // Republic Street and a lane in Paceville. A row has two ends along the
  // street and the distance of the walls from its middle line at each end.
  const PARADES=[
    {at:[42639,22444,37.41*Math.PI/180],rows:[[-111,-103,-5.9,-5.9],[-93,-41,-6.43,-6.77],[-36,-3,-6.3,-6],
      [-122,-97,5.39,4.69],[-96,-1,4.71,5.71],[88,115,-5.4,-5.81],[133,165,-5.86,-5.94]]},
    {at:[40629,19577.8,-.1],rows:[[39,72,-4.87,-4.87],[31,72,4.87,4.87]]}
  ];
  const parade=(x,z)=>PARADES.some(({at:[a,b,ry],rows})=>{
    if(Math.abs(x-a)>190 || Math.abs(z-b)>190) return false;
    const [u,v]=turn(x-a,z-b,-ry);
    return rows.some(([p,q,vp,vq])=>u>p-1.5 && u<q+1.5 && Math.abs(v-lerp(vp,vq,(u-p)/(q-p)))<2.2);
  });

  const busy=f=>walls.has(f.id) || f.bars || f.pts.some(([x,z])=>parade(x,z)) ||
    reserved.some(r=>r.x>f.x0-2 && r.x<f.x1+2 && r.z>f.z0-2 && r.z<f.z1+2);

  // ---------- the shopfront ----------
  function look({kind,bars,x,z}) {
    const roll=hash2(Math.round(13*x+z),91);
    const old=Math.hypot(x-42788,z-22322)<785;
    return {old,bars,cafe:kind==="food"||kind==="pub",goods:!["food","pub","hotel","bank"].includes(kind) && !bars,
      tone:bars||(kind==="chemist"?"#266b46":kind==="market"?"#90302b":(old?timber:dark)[Math.floor(roll*5)]),
      awning:old && roll%.2<.07 ? (roll%.4<.2?"#b54a3f":"#ead9b5") : null, roll};
  }
  // Drawn in a frame that starts at the middle of the span, on the floor of the
  // shop, with Z towards the street. "h" is the height up to the first floor.
  function front(m,{width,h,space,shop,x,z},near) {
    const {old,bars,cafe,goods,tone,awning,roll}=look({...shop,x,z});
    const jamb=old?tone:"#423831", border=old?"#e6d3ab":"#bcaa88", sign=Math.min(.62,h*.21), glass=h-sign-.06;
    m.box(width,h+.4,.24,tone,0,-.4,.12,{trim:2});
    m.box(width+.1,sign,.2,tone,0,h-sign,.27,{trim:2});
    if(!near) {
      m.pane(width-.36,glass-.4,"#3c5054",0,.34,.25,{trim:5});
      m.box(width+.14,.07,.35,border,0,h-.06,.19);
      return;
    }
    for(const y of [h-sign-.05,h-.05]) m.box(width+.14,.058,old?.44:.37,border,0,y,.2);
    if(old) for(const s of [-1,1]) m.box(.2,.3,.34,border,s*(width/2-.1),h-sign-.32,.2,{trim:3});
    const panels=Math.max(3,Math.round(width/1.38)), span=(width-.32)/panels, light=glass-.38;
    for(let i=0;i<panels;i++) {
      const t=(i+.5-panels/2)*span, door=i===Math.floor(panels/2), sill=door?.05:.4;
      m.pane(span-.067,glass-sill,bars?"#203440":"#3c5054",t,sill,.25,{trim:5,glow:bars?NIGHT:0});
      m.box(.074,glass+.1,.1,jamb,t-span*.5,-.1,.29,{trim:2});
      m.box(span,.065,.09,jamb,t,light,.29);
      if(door) {
        m.box(.037,.58,.072,border,t+span*.37,.87,.32);
        m.box(span,.2,.42,"#93867a",t,-.17,.3,{trim:1});
        continue;
      }
      m.box(span,.099,.2,border,t,.31,.31);
      if(goods) for(let j=0;j<4;j++) {
        const y=.1+.23*hash2(j,i+roll*97);
        m.box(.15,y,.07,["#cdbb98","#f3e6c8","#8a5a36","#7d8f94"][(j+i)%4],t+(j-1.5)*span*.2,.41,.31);
      }
    }
    for(const s of [-1,1]) m.box(.181,glass+.25,.2,tone,(width/2-.094)*s,-.25,.27,{trim:2});
    if(bars) {
      m.pane(width-.5,.07,bars==="#2b6261"?"#ffd489":"#8ab8df",0,glass-.16,.36,{glow:NIGHT});
      for(let i=-4;i<=4;i++) m.box(width/9.4,.13,.85,i%2?tone:"#e9cfa8",i*width/9,h-sign-.02,.6);
    } else if((cafe || awning) && space>.87) {
      const depth=Math.min(1.29,space*.74), cloth=awning||tone, top=h-sign-.1;
      for(let i=0;i<6;i++) m.box(width,.07,depth/6+.023,cloth,0,top-i*.048,.34+depth*(i+.5)/6);
      m.box(width,.22,.045,cloth,0,top-.43,.34+depth);
      for(const s of [-1,1]) m.beam([(width/2-.22)*s,top-.6,.26],[(width/2-.22)*s,top-.24,.32+depth],.023,"#423831");
    }
  }

  // ---------- names ----------
  // The names of the map in view and of the one that is being drawn, each on a sheet of its own.
  const sheets=[];
  function sheet() {
    if(sheets.length===2) return sheets.reverse()[0];
    const canvas=document.createElement("canvas");
    canvas.width=1024; canvas.height=LOW?512:1024;
    const map=new THREE.CanvasTexture(canvas);
    map.anisotropy=2;
    sheets.unshift(new THREE.MeshLambertMaterial({map,alphaTest:.45}));
    return sheets[0];
  }
  // Writes the names of the nearest shops. Returns every shopfront near the
  // player, so that street furniture leaves the doors free.
  function names(x,z,list,spansOf) {
    const placed=[];
    for(const f of list)
      if(f.type<100 && Math.max(f.x0-x,x-f.x1,f.z0-z,z-f.z1)<REACH && busy(f)) placed.push(...spansOf(f).filter(s=>s.shop));
    const far=s=>(s.u-x)**2+(s.v-z)**2;
    const named=placed.filter(s=>s.shop.name && far(s)<REACH**2).sort((a,b)=>far(a)-far(b)).slice(0,MOST);
    if(!named.length) return placed;
    const material=sheet(), canvas=material.map.image, g=canvas.getContext("2d"), pos=[], uv=[], idx=[];
    g.clearRect(0,0,canvas.width,canvas.height);
    g.textAlign="center"; g.textBaseline="middle";
    named.forEach(({u,v,nx,nz,half,base,y,h,shop},n)=>{
      // Cells of 256 × 48 with a gutter around each inscription.
      const left=n%4*256, top=Math.floor(n/4)*48, first=pos.length/3, sign=Math.min(.62,h*.21);
      const pale=look({...shop,x:u,z:v}).tone==="#b9ae82";
      g.fillStyle=pale?"#3a2f22":"#fff3d3"; g.font=shop.kind==="hotel"?"bold 29px Georgia":"bold 28px sans-serif";
      g.fillText(shop.name,left+128,top+24,231);
      for(const up of [0,1]) for(const side of [-1,1]) {
        const t=side*Math.min(half-.1,sign*2.67), d=.378;
        pos.push(u+t*nz+d*nx,base+y+h-sign+.03+(sign-.08)*up,v-t*nx+d*nz);
        uv.push((left+(side<0?2:254))/1024,1-(top+(up?2:46))/canvas.height);
      }
      idx.push(first,first+1,first+2,first+2,first+1,first+3);
    });
    material.map.needsUpdate=true;
    const geo=new THREE.BufferGeometry();
    geo.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
    geo.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));
    geo.setIndex(idx); geo.computeVertexNormals();
    malta.stage(new THREE.Mesh(geo,material));
    return placed;
  }
  return {reserved,reserve,load,assign,busy,of:f=>f.bars||walls.get(f.id)||[],parade,front,names};
})();
