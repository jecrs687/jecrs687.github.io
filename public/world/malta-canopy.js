// One cutout mesh for the roadside canopy. The woody limbs share the street
// batch, while each spray of leaves has a real position and inclination.
"use strict";
const maltaCanopy = (()=>{
  const tiles=new Map(), occupied=new Set(), pts=[], uv=[], colors=[], normals=[], faces=[];
  let mesh, material, px, pz;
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

  let drawn;
  function picture() { leaves(); return drawn; }
  function leaves() {
    if(material) return material;
    const canvas=document.createElement("canvas");
    canvas.width=canvas.height=LOW?512:1024;
    const g=canvas.getContext("2d"), rng=mulberry32(61104);
    g.scale(canvas.width/512,canvas.width/512);
    // A forked branch and smaller sprays with curled, two-tone leaf blades.
    function branch(x,y,angle,length,level) {
      const u=x+length*Math.sin(angle), v=y-length*Math.cos(angle);
      g.lineWidth=.8+level*1.1;
      g.strokeStyle=level>1?"#584c33":"#77724b";
      g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
      if(level) {
        for(let j=0;j<4;j++) {
          const a=.42+.184*j, turn=(j%2?1:-1)*(.31+.79*rng());
          branch(x+(u-x)*a,y+(v-y)*a,angle+turn,length*(.52+.32*rng()),level-1);
        }
      } else {
        for(let i=0;i<34;i++) {
          const d=.1+1.15*rng(), size=4+rng()*6.4, shade=92+Math.floor(rng()*150);
          g.save();
          g.translate(x+(u-x)*d,y+(v-y)*d);
          g.rotate(angle+(i%2?1:-1)*(.4+1.35*rng()));
          g.scale(size*(.18+rng()*.26),size);
          g.fillStyle="rgb("+shade+","+shade+","+Math.floor(shade*.85)+")";
          g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(-1.32,-.54,.18,-1.55);
          g.quadraticCurveTo(1.17,-.8,0,0);g.fill();
          g.fillStyle="rgba(30,39,17,.29)";
          g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(-1.32,-.54,.18,-1.55);g.fill();
          g.restore();
        }
      }
    }
    for(let i=-2;i<=2;i++) branch(256,493,i*.366,i===0?143:121,3);
    const map=drawn=new THREE.CanvasTexture(canvas);
    map.anisotropy=LOW?2:4;
    const m=new THREE.MeshLambertMaterial({map,alphaTest:.37,side:THREE.DoubleSide,vertexColors:true,alphaToCoverage:!LOW});
    m.onBeforeCompile=s=>{
      islandDaylight.light(s);
      s.uniforms.uSunCol=U.uSunCol;
      // Cutout edges stay crisp at any distance, and backlit leaves glow.
      s.fragmentShader="uniform vec3 uSunCol;\n"+s.fragmentShader
        .replace("#include <alphatest_fragment>",`
          float edge=max(fwidth(diffuseColor.a),.0001);
          diffuseColor.a=clamp((diffuseColor.a-.37)/edge+.5,0.,1.);
          if(diffuseColor.a<.02) discard;`)
        .replace("#include <lights_fragment_begin>".length?"#include <lights_fragment_end>":"",`#include <lights_fragment_end>
          vec3 toSun=mat3(viewMatrix)*uSun;
          float back=max(0.,-dot(normal,toSun))*.8+.12, along=pow(max(0.,dot(-toSun,normalize(vViewPosition))),4.);
          totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.25,1.32,.42)*uSunCol*back*(.42+1.5*along)*day.z*(1.-uNight);`);
    };
    return material=m;
  }
  function begin(x,z) {
    if(mesh) {scene.remove(mesh);mesh.geometry.dispose();mesh=null;}
    px=x;pz=z;occupied.clear();
    pts.length=uv.length=colors.length=normals.length=faces.length=0;
  }
  function end() {
    if(!pts.length) return;
    const geo=new THREE.BufferGeometry();
    for(const [name,array,n] of [["position",pts,3],["normal",normals,3],["color",colors,3],["uv",uv,2]])
      geo.setAttribute(name,new THREE.Float32BufferAttribute(array,n));
    geo.setIndex(faces);
    mesh=new THREE.Mesh(geo,leaves());
    mesh.receiveShadow=mesh.castShadow=true;
    scene.add(mesh);
  }
  function spray(x,y,z,angle,elevation,length,width,tint,light) {
    if(pts.length>=(LOW?91000:189000)) return;
    const c=Math.cos(angle),s=Math.sin(angle),rise=Math.sin(elevation),reach=Math.cos(elevation);
    const first=pts.length/3;
    for(const v of [0,1]) for(const u of [-1,1]) {
      const a=width*.5*u, b=length*v, k=light*(v?1.25:.55);
      pts.push(x+c*b*reach-a*s,y+b*rise,z+s*b*reach+a*c);
      uv.push(u===1?1:0,v);
      const normal=Math.hypot(.5,.78+v*.18);
      normals.push(.5*c/normal,(.78+v*.18)/normal,.5*s/normal);
      colors.push(tint[0]*k,tint[1]*k,tint[2]*k);
    }
    faces.push(first,first+2,first+1,first+2,first+3,first+1);
  }
  const cell=(x,z)=>Math.floor(x/2)*32768+Math.floor(z/2);
  function tree(m,x,y,z,seed,h=4.2+1.2*hash2(seed,70),kind) {
    if(occupied.has(cell(x,z)) || pts.length>(LOW?65000:143000)) return;
    occupied.add(cell(x,z));
    const near=(px-x)**2+(pz-z)**2<66**2;
    // The terminal square has broad clipped shade trees.
    const plaza=(x-42316.3)**2+(z-22686.4)**2<56**2;
    if(plaza && !kind) h=Math.min(h,5.3);
    const r=mulberry32(seed|0), spire=kind ? kind==="spire" : !plaza && h>4 && r()<.26;
    if(spire) h*=1.42;
    const crown=spire?Math.min(1.66,h*.18):Math.min(5.9,h*(.42+.12*r()));
    const trunk=Math.max(1.32,h*(spire?.23:.46)), twist=r()*TAU;
    const pine=kind==="pine";
    const tint=[[.112,.15,.052],[.13,.162,.066],[.158,.172,.084],[.082,.121,.036]][Math.floor(r()*4)];
    m.cyl(trunk*.066,trunk*.033,trunk+.21,7,"#6a604b",x,y-.18,z,{shade:.48});
    if(spire) {
      // Dense tapering foliage down the entire stem of an Italian cypress.
      const levels=near?8:5;
      for(let i=0;i<levels;i++) {
        const k=i/levels, a=twist+i*2.4, l=h*(.31-.06*k);
        for(let j=0;j<5;j++) spray(x,y+h*(.11+.69*k),z,a+j*1.257,
          1.13+.34*k,l,crown*(1.51-.91*k),tint,.49+.32*k+.19*r());
      }
    }
    const n=pine?near?17:9:near?(LOW?9:14):7;
    for(let i=0;i<n;i++) {
      const a=twist+i*2.4, high=i/n, b=(.37+.28*r())*(1-high*.78)*crown;
      const u=x+Math.cos(a)*b,v=z+Math.sin(a)*b,t=y+h*(spire?.15+.78*high:.38+.39*high+.087*r());
      const root=[x,y+trunk*(.48+.49*high),z];
      if(pine){
        const fork=[x+(u-x)*.44+.36*(r()-.5),lerp(root[1],t,.52)+.23*r(),z+(v-z)*.44+.54*(r()-.5)];
        m.beam(root,fork,h*.006,"#55452f");
        m.beam(fork,[u,t,v],h*.003,"#52462c");
      } else m.beam(root,[u,t,v],h*.008,"#675944");
      const sprays=near?(LOW?4:6):3;
      for(let j=0;j<sprays;j++) {
        const angle=a+1.76*j, lift=j===0?1.18:r()*1.23-.34;
        const size=crown*(.59+.39*r())*(spire?1.29-high*.62:1);
        spray(u,t,v,angle,lift,size,size*(.86+.28*r()),tint,(spire?.51:.63)+high*.33+.28*r());
      }
    }
  }
  function populate(m,cx,cz,roads,g,known,access) {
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
    m.at(0,0,0,0);
    g.save();g.globalCompositeOperation="destination-out";
    const selected=[];
    for(const [,x,z,h] of candidates.sort((a,b)=>a[0]-b[0])) {
      if(selected.length>=(LOW?70:135)) break;
      if(access(x,z,.62) || maltaDistricts.frontageZone(x,z) || malta.distance(x,z)<4 || paceville.inLane(x,z) || maltaStreets.ursulaLane(x,z)) continue;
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
      tree(m,x,y,z,Math.floor(11*x+29*z),h);
      const gradient=g.createRadialGradient(x,z,0,x,z,h*.51);
      gradient.addColorStop(0,"rgba(0,0,0,.44)");gradient.addColorStop(.29,"rgba(0,0,0,.19)");
      gradient.addColorStop(1,"rgba(0,0,0,0)");
      g.fillStyle=gradient;g.fillRect(x-h,z-h,2*h,2*h);
    }
    g.restore();
  }
  return {picture,load,begin,tree,spray,populate,end};
})();
const streetTree = maltaCanopy.tree;
