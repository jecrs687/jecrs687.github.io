// Local X runs along the façade. +Z faces the visitor. All geometry shares
// the streamed Builder batches and uses the atlas terrain in world metres.
"use strict";
// Common to central-sights and northern-sights. The same clipped plan follows
// the rock from the shaded foot to the weathered lip, including at coarse LOD.
const maltaStone=(()=>{
  const plan=[[-.65,1],[.66,1],[1,.58],[1,-.62],[.59,-1],[-.67,-1],[-1,-.6],[-1,.51]];
  function slab(m,near,x,y,z,w,h,d,ry,seed,color){
    const [r,g,b]=rgbOf(color),c=Math.cos(ry),s=Math.sin(ry);
    const n=plan.length,rows=near?4:2,start=m.n;
    const lean=hash2(seed,23)*.21-.1,slant=hash2(seed,19)*.18-.09;
    m.room(rows*n+1,(6*rows-3)*n);
    for(let j=0;j<rows;j++){
      const row=near?j:j*3;
      for(let i=0;i<n;i++){
        const [u,v]=plan[i],chip=hash2(seed,i+8*row);
        const t=[0,.61,.86,1][row]+(hash2(seed,i+42)-.5)*.08;
        const a=[1,.96,1,.8][row]*(.89+.16*hash2(seed,i)+.12*chip);
        const dx=w*(u*a*.5+lean*t),dz=d*(v*a*.5+slant*t);
        const k=[.63,.82,.91,.99][row]*(.89+.11*chip);
        m.v(x+dx*c+dz*s,y+h*t,z+dz*c-dx*s,r*k,g*k,b*k,24);
        if(!j)continue;
        const p=start+(j-1)*n+i,q=start+(j-1)*n+(i+1)%n;
        m.t(p,q,p+n);m.t(q,q+n,p+n);
      }
    }
    const top=m.v(x+w*lean*c+d*slant*s,y+h*1.015,z+d*slant*c-w*lean*s,r,g,b,24);
    for(let i=0;i<n;i++)m.t(top,top-n+i,top-n+(i+1)%n);
  }
  // A radial rosette of fleshy folded leaves against dry grasses and thyme.
  function scrub(m,x,y,z,h,seed){
    const count=13;
    m.room(4*count,12*count);
    for(let i=0;i<count;i++){
      const a=i*2.4+seed,dx=Math.sin(a),dz=Math.cos(a),rise=.44+.05*i;
      const w=h*(.07+hash2(seed,i)*.07),l=h*(.92-.054*i);
      const p=m.v(x,y,z,56,67,37);
      for(const s of [-1,1])m.v(x+dx*l*.44+dz*w*s,y+rise*h*.39,z+dz*l*.44-dx*w*s,83+i,109+i,72+i);
      m.v(x+dx*l,y+rise*h,z+dz*l,177,178,103);
      for(const j of [1,2]){m.t(p,p+j,p+3);m.t(p,p+3,p+j);}
    }
    for(let i=0;i<9;i++){
      const a=2.4*i, u=x+h*.72*Math.sin(a),v=z+h*.72*Math.cos(a);
      m.tuft(u,y-.06,v,h*(.38+.41*hash2(seed,i)),"#776335","#c7b66c");
      if(i%3===2)m.blob(h*.37,h*.24,h*.32,i===2?"#7e864c":"#626c3d",u,y+.1*h,v,{rough:.31});
    }
  }
  // Discontinuous clusters leave the line of approach clear. Each one
  // samples its own height so the plants follow the actual terrain mesh.
  function verge(x,z,ry,offset,span,count){
    for(let i=0;i<count;i++)for(const side of [-1,1]){
      const seed=(x*19+z*7+i*13)*side;
      const [u,v]=turn((offset+hash2(seed,7)*3.7)*side,span*(i+hash2(seed,3))/count,ry);
      const px=x+u,pz=z+v;
      if(malta.distance(px,pz)<.9)continue;
      W3D.put(px,pz,m=>{
        const h=.46+hash2(seed,5)*.66;
        slab(m,true,0,-.55,0,h*2.7,.54+h*.31,h*1.93,i,seed,"#c7ad86");
        if(i%3!==1)scrub(m,h*.74,.03,0,h,seed);
        for(let k=0;k<4;k++){
          const r=.12+hash2(k,seed)*.32;
          slab(m,false,(k-1.5)*.66,-.16,.94,r,.13+r*.4,r*.85,k,seed+k,"#b99e77");
        }
      });
    }
  }
  function cornice(m,w,y,z){
    m.box(w,.15,.49,"#ab835c",0,y-.12,z);
    m.box(w+.24,.19,.64,"#f5ddb3",0,y+.28,z);
    const n=Math.ceil(w/.61);
    for(let i=0;i<n;i++)m.box(.27,.32,.51,"#e7c390",(i+.5-n*.5)*w/n,y,z+.06);
  }
  // Follow the engine's two-metre grid and diagonal, fading into the beach
  // at the edge of each patch. Split into independently streamed 20 m tiles.
  function groundCover(x,z,rx,rz,color,trim){
    const [r,g,b]=rgbOf(color),tile=20,n=tile/STEP;
    for(let u=-rx;u<rx;u+=tile)for(let v=-rz;v<rz;v+=tile){
      const draw=m=>{
        const k=m.n;
        m.room((n+1)**2,n*n*6);
        for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
          const dx=u+i*STEP,dz=v+j*STEP,px=x+dx,pz=z+dz;
          const edge=Math.hypot(dx/rx,dz/rz)+noise(px*.15,pz*.15)*.09;
          const fade=smooth(.69,1,edge);
          const grain=.95+noise(px*.31,pz*.31)*.07+.04*hash2(px,pz);
          const y=groundH(px,pz)+.033-.13*fade;
          m.v(i*STEP-tile/2,y,j*STEP-tile/2,lerp(r*grain,226,fade),lerp(g*grain,207,fade),lerp(b*grain,156,fade),trim);
          if(!i||!j)continue;
          const a=k+(j-1)*(n+1)+i-1;
          m.t(a,a+n+1,a+1);m.t(a+1,a+n+1,a+n+2);
        }
      };
      W3D.put(x+u+tile/2,z+v+tile/2,draw,draw,{y:0});
    }
  }
  return {slab,scrub,verge,cornice,groundCover};
})();

const centralSights=(()=>{
  const buff="#d3ac79", pale="#efd6ac", stone="#e3bf8d", shade="#a7825f", iron="#3a4141";
  const wood="#664032", bronze="#786047", dark="#342c29", sides=[-1,1];
  const key=(x,z)=>Math.round(10*x)*1000000+Math.round(10*z);
  const sites=new Map();
  function register(x,z,name){sites.set(key(x,z),name);}
  register(34849.7,21041.2,"mosta");
  register(32890.1,23687.6,"mdinaduomo");
  register(42179.9,25565.5,"hypogeum");
  register(44090.7,29238.8,"dalam");
  register(36320,30204.1,"qim");
  register(35795.3,30307.2,"mnajdra");
  register(42610.8,25593.7,"tarxien");

  function prepare(f) {
    const name=sites.get(key(f.x0,f.z0));
    if (name && f.type<100) f.central=name;
    return true;
  }
  // The regional elevation grid smooths both scarps at Dingli into a
  // single slope. Approximate a broken limestone lip over a clay bench.
  const lip=u=>12+5.1*Math.sin(.112*u)+2.9*Math.sin(.216*u+1.1)+
    22*Math.exp(-(((u-43)/13)**2))+14*Math.exp(-(((u+36)/11)**2));
  function level(x,z,h){
    // The southern lip of the pool is nearly level and undercut. Keep the
    // upper limestone terrace off the waterline and leave the inlet open.
    if(Math.abs(x-47185)<64 && Math.abs(z-29636)<46) {
      const d=malta.distance(x,z),u=x-47185;
      const shelf=(z>29636?2.85:1.63)+.38*Math.sin(u*.21)+.18*noise(x*.31,z*.31);
      h=lerp(h,shelf+.097*d,(1-smooth(28,60,Math.abs(u)))*(1-smooth(4,22,d)));
    }
    if(Math.abs(x-32865.5)<49 && Math.abs(z-23886)<49) {
      const [u,v]=turn(x-32865.5,z-23886,Math.atan2(11.5,29));
      const ditch=smooth(4.95,7.2,Math.abs(u))*(1-smooth(23,37,Math.abs(u)))*
        smooth(2,6,v)*(1-smooth(24,32,v));
      h-=ditch*5.5;
    }
    if(Math.abs(x-30562)<192 && Math.abs(z-27409)<192) {
      const a=x-30562,b=z-27409,u=.593*a+.805*b,v=.593*b-.805*a;
      const weight=(1-smooth(94,129,Math.abs(u)))*smooth(-26,-4,v)*(1-smooth(70,117,v));
      if(weight>0) {
        const edge=lip(u), drop=smooth(edge-2,edge+3.4,v);
        const ledge=192.8-.044*v-.018*u+.56*noise(x*.117,z*.117);
        const bank=164-.098*(v-edge)+2*noise(x*.05,z*.05);
        return lerp(h,lerp(ledge,bank,drop),weight);
      }
    }
    // Radar heights fall towards the reverse slope behind the cathedral.
    // Blend just the square and the museum forecourt onto their doorstep levels.
    // The coarse DEM blends the cliff-top viewpoint with the water below.
    if(Math.abs(x-37548)<32 && Math.abs(z-31107)<32)
      return lerp(Math.max(20.5,h),h,smooth(9,32,Math.hypot(x-37548,z-31107)));
    if(Math.abs(x-32881)<50 && Math.abs(z-23712)<50)
      return lerp(200.6,h,smooth(24,50,Math.hypot(x-32881,z-23712)));
    if(Math.abs(x-44102)<29 && Math.abs(z-29253)<29)
      return lerp(26.4,h,smooth(14,29,Math.hypot(x-44102,z-29253)));
    return h;
  }
  function roof(f,base) {
    if(f.central==="hypogeum") return groundH(42181,25575)+8.48;
    if(f.central==="mdinaduomo") return groundH(32893,23712)+20;
    if(f.central==="dalam") return base+5.7;
  }
  function draw(f,m,near,base,top) {
    if(!f.central) return false;
    const prev=[m.x+m.ox,m.y,m.z+m.oz,m.ry];
    let replace=false;
    if(f.central==="mosta"){
      m.at(34878,groundH(34889,21119),21087.5,Math.atan2(9.5,33.9));
      mosta(m,near);
    } else if(f.central==="mdinaduomo"){
      m.at(32893.1,top-20,23711.65,Math.atan2(-32.5,6));
      cathedral(m,near);
      replace=true;
    } else if(f.central==="hypogeum"){
      m.at(42181.05,groundH(42181,25575),25575,Math.atan2(-16.6,-2.7));
      hypogeum(m,near,f);
      replace=true;
    } else if(f.central==="dalam"){
      m.at(44102.5,base,29252.8,Math.atan2(-21.7,13));
      museum(m,near,top-base);
      replace=true;
    } else if(f.monument){
      const {x,z,ry,h}=f.monument;
      m.at(x,top-h,z,ry);
      temple(m,near,f.central,f.monument);
    }
    m.at(...prev);
    return replace;
  }
  function place(x,z,ry,model,y=groundH(x,z)){
    W3D.put(x,z,m=>model(m,true),m=>model(m,false),{ry,y});
  }
  function at(x,z,ry,u,v){
    const [dx,dz]=turn(u,v,ry);
    return [x+dx,z+dz];
  }
  function disc(m,x,y,z,r,color,n=18) {
    m.room(n+2,n*3);
    const c=m.v(x,y,z,...rgbOf(color));
    for(let i=0;i<=n;i++){
      const a=TAU*i/n,j=m.v(x+r*Math.cos(a),y+r*Math.sin(a),z,...rgbOf(color));
      if(i) m.t(c,j-1,j);
    }
  }
  // Extruded voussoirs leave the portal genuinely open on both sides.
  function arch(m,x,y,z,r,t,d,n,colors) {
    m.room(8*n,36*n);
    for(let i=0;i<n;i++){
      const f=m.n, rgb=rgbOf(colors[i%colors.length]);
      for(const k of sides) for(const a of [i*Math.PI/n,(i+1)*Math.PI/n])
        for(const R of [r,r+t]) m.v(x+R*Math.cos(a),y+R*Math.sin(a),z+k*d/2,...rgb,24);
      for(const [a,b,c,e] of [[0,2,3,1],[4,5,7,6],[0,4,6,2],[1,3,7,5],[0,1,5,4],[2,6,7,3]]){
        m.t(f+a,f+b,f+c);m.t(f+a,f+c,f+e);
      }
    }
  }
  function cross(m,x,y,z,h){
    m.box(.09*h,h,.09*h,bronze,x,y,z);
    m.box(.61*h,.09*h,.09*h,bronze,x,y+.61*h,z);
  }
  function column(m,x,y,z,h,r,near){
    m.box(r*2.74,h*.085,r*2.74,buff,x,y,z);
    m.cyl(r,r*.84,h*.79,near?12:7,pale,x,y+h*.085,z);
    m.cyl(r*.85,r*1.32,h*.08,9,stone,x,y+h*.875,z);
    m.box(r*2.82,h*.05,r*2.82,pale,x,y+h*.95,z);
  }
  function mosta(m,near){
    // Keep the uppermost ring below the stepped springing of the dome.
    const around=[m.x+m.ox,m.y,m.z+m.oz,m.ry];
    const n=near?72:36;
    m.cyl(26.19,26.19,12.68,n,buff,0,19.42,0);
    for(const h of [20.4,21.64,28.92,31.49,31.94])m.cyl(26.63,26.63,.31,n,pale,0,h,0);
    for(let i=0;i<24;i++){
      m.at(around[0],around[1]-4.72,around[2],around[3]+i*TAU/24);
      m.box(1.15,8.32,.66,stone,3.41,25.31,25.96,{ry:Math.PI/24});
      m.pane(2.36,3.88,dark,0,27.03,26.24);
      m.box(5.96,1.94,.47,"#c59b61",0,34.37,26.01,{trim:3});
      if(near)for(let j=-2;j<=2;j++){
        const u=j*1.14;
        m.beam([u-.37,34.59,26.32],[u+.37,36.04,26.32],.11,stone);
        m.beam([u+.39,34.59,26.32],[u-.39,36.04,26.32],.11,pale);
      }
      disc(m,0,30.91,26.25,1.18,dark,near?18:10);
      if(near){
        arch(m,0,30.91,26.34,1.18,.27,.38,11,[stone,pale]);
        m.box(3.23,.28,.59,pale,0,26.78,26.25);
        m.box(1.83,.49,.96,pale,3.41,33.17,25.98,{ry:Math.PI/24});
        m.pane(.123,5.06,buff,0,27.03,26.29);
        m.pane(2.36,.125,buff,0,30.82,26.29);
      }
    }
    m.at(...around);
    // Carved anthemion relief beneath the existing pediment and fluted shafts.
    for(const s of sides){
      const x=1.8+15.1*s;
      m.box(6.24,.33,6.34,stone,x,32.04,29.1);
      m.roof(6.41,1.52,6.46,buff,x,32.37,29.1,{ry:Math.PI/2,trim:1});
      for(const t of sides){
        m.beam([x,33.99,32.48],[x+3.38*t,32.3,32.48],.18,pale);
        m.cyl(.35,.29,1.17,8,pale,x+t*2.76,32.38,31.91);
        m.blob(.38,.47,.38,stone,x+t*2.76,33.63,31.91);
      }
      arch(m,x,29.32,32.01,1.54,.44,.74,near?11:7,[stone,pale]);
      m.cyl(.62,.49,.86,8,pale,x,3.22,32.53);
      m.blob(.39,.86,.37,stone,x,5.68,32.59);
      m.blob(.253,.32,.24,pale,x,6.77,32.58);
      m.cyl(.59,.29,1.48,9,pale,x,4,32.55);
      for(let i=0;i<7;i++) {
        const u=1.8+s*(2.15+i*.96);
        m.beam([u,20.78,34.29],[u+s*.55,22.04-i*.17,34.32],.091,stone);
      }
    }
    if(!near) return;
    for(const s of sides){
      const x=1.8+s*15.1;
      arch(m,x,8.5,32.31,1.57,.26,.37,13,[pale,buff]);
      for(const t of sides){
        m.box(.29,6,.37,pale,x+1.68*t,2.58,32.3);
        m.beam([x+.24*t,6.19,32.62],[x+.51*t,5.37,32.86],.11,stone);
      }
      m.box(3.86,.21,.94,pale,x,3.07,32.51);
    }
    // Scrolls and layered neck mouldings pick up a narrow band of shadow
    // below the abacus. Each column has a separate coffer behind it.
    for(let i=0;i<6;i++){
      const x=1.8+(i-2.5)*4.4;
      for(const s of sides){
        const p=j=>[x+s*(.87+(.378-.014*j)*Math.cos(j*.64)),16.42+(.378-.014*j)*Math.sin(j*.64),33.68];
        for(let j=0;j<19;j++)m.beam(p(j),p(j+1),.055,pale);
      }
      for(let j=-4;j<=4;j++){
        const a=.322*j;
        m.beam([x+Math.sin(a)*.935,2.53,32.48+Math.cos(a)*.935],
          [x+Math.sin(a)*.773,15.53,32.48+Math.cos(a)*.773],.043,stone);
      }
      m.cyl(.95,.91,.149,16,shade,x,15.66,32.48);
      m.cyl(1.05,1,.12,16,pale,x,15.78,32.48);
      m.box(.25,.29,6.55,stone,x,16.91,29.56);
      if(i<5)m.box(3.88,.07,4.56,"#8d6c47",x+2.2,17.01,29.16);
    }
  }
  function gate(m,near){
    const r=2.81;
    // Battered flank walls stand in front of the mapped town blocks.
    for(const s of sides){
      const angle=-.12*s;
      for(let k=0;k<4;k++){
        const x=(11.92+k*7.23)*s,z=2.15+k*.87;
        m.box(7.43,15.77,5.83,"#bf9d6d",x,-7.03,z,{ry:angle,tz:.51,trim:1});
        m.box(7.42,.46,3.64,pale,x,8.72,z,{ry:angle,trim:3});
        m.box(7.36,1.04,2.97,stone,x,9.16,z,{ry:angle,trim:1});
        m.box(7.42,.28,3.19,pale,x,10.18,z,{ry:angle,trim:3});
        if(near) for(let i=-2;i<=2;i++){
          const t=i*1.37;
          m.box(.13,.46,.16,dark,x+t-.18*s,9.52,z+1.47+t*.12*s,{ry:angle});
          if(k<2)m.blob(.93,1.39,.83,i%2?"#4e6b34":"#647d41",x+t,-2.24,z+4.21,{rough:.26});
        }
      }
      m.box(1.1,7.4,22.86,"#91714c",s*4.17,-7.39,16.83,{trim:1});
    }
    if(near){
      maltaStone.cornice(m,17.64,8.17,2.53);
      for(const s of sides)for(let j=0;j<7;j++){
        m.box(1.12,.52,.32,j%2?stone:pale,7.97*s,.43+j*1.08,2.46,{trim:3});
        m.box(.81,.49,.21,buff,7.84*s,.98+j*1.08,2.45,{trim:3});
      }
    }
    for(const s of sides){
      m.box(5.7,10.6,4.8,buff,s*(r+2.85),-2,0,{trim:1});
      for(const u of [3.42,6.9]) column(m,s*u,-.27,2.88,8.83,.48,near);
      for(const y of [.27,4.16,8.22]) m.box(5.85,.32,5.51,pale,s*5.72,y,0);
      m.box(3.22,2.64,.15,shade,s*5.15,4.69,2.45);
      for(let j=-1;j<=1;j++) m.beam([s*5.2,4.79,2.71],[s*5.2+j*.92,7.24,2.71],.094,pale);
      // Paired reclining lions, with shield, forepaws and mane.
      const x=4.19*s;
      m.box(1.63,1.95,2.31,stone,x,-.43,5.37,{trim:1});
      m.box(1.85,.22,2.58,pale,x,1.49,5.37);
      m.blob(.54,.56,1.08,buff,x,2.15,5.29);
      m.blob(.57,.62,.56,stone,x,2.72,5.89,{rough:.18});
      m.blob(.34,.24,.35,pale,x,2.61,6.25);
      for(const k of sides){
        m.blob(.127,.126,.158,shade,x+.316*k,3.1,6.08);
        m.blob(.16,.163,.57,pale,x+.36*k,1.89,5.95);
      }
      m.box(.58,.69,.16,pale,x,1.94,6.47,{tx:1.45});
    }
    arch(m,0,4.23,0,r,1.15,4.9,near?19:11,[pale,stone,buff]);
    m.box(6.15,1.73,4.78,buff,0,7.04,0,{trim:1});
    m.box(17.97,.48,5.51,pale,0,8.48,0);
    for(const s of sides){
      m.beam([0,11.29,2.81],[6.4*s,8.97,2.81],.28,pale);
      m.box(1.22,.83,1.24,stone,s*7.28,8.91,2.05);
      m.cyl(.33,.54,.69,8,buff,s*7.28,9.74,2.05);
      m.blob(.49,.36,.5,pale,s*7.28,10.51,2.05);
    }
    m.roof(4.65,2.45,12.9,stone,0,8.83,0,{ry:Math.PI/2,trim:3});
    for(let j=-1;j<=1;j++){
      const y=j?8.92:9.68;
      disc(m,j*1.91,y,3.09,.99,buff);
      disc(m,j*1.91,y,3.12,.72,pale);
      m.box(.94,1.12,.14,shade,j*1.91,y-.66,3.2,{tx:1.35});
      if(near) for(const s of sides) m.beam([j*1.91-.36,y-.37*s,3.29],[j*1.91+.36,y+.37*s,3.29],.06,pale);
    }
  }
  function cathedral(m,near){
    m.box(32.98,37.84,42.8,buff,0,-18,-21.4,{trim:1});
    m.box(26.7,37.14,15.1,stone,2.9,-18,-48.56,{trim:1});
    for(let j=0;j<3;j++)m.box(29.5-j*.63,.155,2.55-j*.64,pale,0,j*.15,1.24-j*.32,{trim:3});
    for(const h of [1.55,11.57,19.56]) m.box(33.81,.57,43.48,pale,0,h,-21.26);
    for(let j=-1;j<=1;j++){
      const x=j*11.62,r=j?1.49:2.28,h=j?4.33:6.41;
      m.box(2*r+.88,h+.47,.52,pale,x,-.15,.24);
      m.box(2*r,h,.33,wood,x,0,.45,{trim:2});
      m.box(2*r+1.67,.49,.91,pale,x,h+.22,.62);
      m.roof(1.2,1.64,2*r+1.47,buff,x,h+.69,.67,{ry:Math.PI/2,trim:3});
      for(const s of sides) for(let k=0;k<3;k++)
        m.pane(r*.79,h*.266,"#482d28",x+s*r*.5,.23+k*h*.312,.64);
      if(!j) continue;
      m.box(8.36,3.54,8,stone,x,19.74,-3.8,{trim:1});
      disc(m,x,16.1,.51,2.04,stone,32);
      disc(m,x,16.1,.56,1.83,shade,32);
      disc(m,x,16.1,.61,1.68,pale,32);
      for(let i=0;i<12;i++){
        const a=i*TAU/12;
        m.beam([x+1.32*Math.sin(a),16.1+1.32*Math.cos(a),.68],[x+1.56*Math.sin(a),16.1+1.56*Math.cos(a),.68],.049,iron);
      }
      for(const a of [.85*j,2.71*j])m.beam([x,16.1,.71],[x+1.23*Math.sin(a),16.1+1.23*Math.cos(a),.71],.068,iron);
      disc(m,x,16.1,.794,.138,bronze);
      for(const side of sides) for(const z of [-6.81,-.52]) column(m,x+side*2.97,23,z,6.5,.8,near);
      m.cyl(1.34,.69,1.72,10,bronze,x,25.04,-3.53);
      m.cyl(.115,.115,2.91,6,iron,x,26.7,-3.53);
      m.box(8.9,.84,8.71,pale,x,29.4,-3.5);
      // Alternating recessed bands and projecting ledges on the octagonal caps.
      let rise=30.19, radius=4.03;
      for(const [r,h,color] of [[4.15,.24,pale],[3.03,.89,stone],[2.84,.24,shade],[3.19,.15,pale],[3.18,.17,pale],
        [2.44,.56,buff],[2.04,.68,stone],[1.54,.16,shade],[1.67,.16,pale],[.68,.72,stone]]){
        m.cyl(radius,r,h,8,color,x,rise,-3.5,{cap:false});
        rise+=h; radius=r;
      }
      m.cyl(.68,.38,.24,8,pale,x,rise,-3.5);
      for(const t of sides){
        m.cyl(.53,.39,1.74,8,stone,x+t*3.37,30.12,-.24);
        m.blob(.41,.53,.41,pale,x+t*3.37,31.96,-.24);
        m.beam([x,30.96,.95],[x+3.56*t,29.55,.95],.19,stone);
      }
      cross(m,x,rise+.2,-3.5,2.06);
    }
    for(const s of sides){
      for(const u of [5.69,7.31,15.28]){
        column(m,s*u,.25,.62,11.35,.61,near);
        column(m,s*u,12,.53,7.65,.48,near);
      }
      m.beam([0,24.13,.86],[8.44*s,20,.86],.34,pale);
      for(let i=0;i<6;i++) m.box(.32,4.14,2.06,dark,s*16.47,13.53,-5.5-i*6.26);
    }
    m.roof(5.74,4.21,16.74,stone,0,19.92,-2.23,{ry:Math.PI/2,trim:3});
    cross(m,0,24.13,-1.52,2.55);
    // The Baroque upper window is a tall arch framed by pilasters and
    // a second, broken pediment. Its mullions continue into the fanlight.
    m.pane(2.96,3.53,"#4b5149",0,12.88,.38);
    disc(m,0,16.41,.38,1.48,"#4b5149");
    arch(m,0,16.41,.53,1.48,.51,.63,near?17:9,[pale,stone]);
    m.box(4.87,.32,1.03,pale,0,12.54,.58);
    for(const s of sides){
      m.box(.58,3.68,.83,stone,1.72*s,12.76,.48);
      column(m,2.39*s,12.46,.74,5.78,.29,near);
      m.beam([0,19.31,.9],[3.19*s,18.11,.9],.19,pale);
      m.beam([0,23.26,.93],[6.48*s,20.12,.93],.16,stone);
    }
    if(near){
      for(const y of [11.14,19.14]){
        m.box(33.61,.174,1.04,"#866440",0,y-.14,.27);
        m.box(33.82,.149,1.18,pale,0,y-.28,.32);
      }
      for(const side of sides)for(const dx of [5.69,7.31,15.28]){
        for(const [y,h,w] of [[1.48,9.32,.87],[12.68,6.36,.71]]){
          m.box(w+.38,h,.53,shade,side*dx,y,.17,{trim:1});
          m.box(w+.49,.19,1.46,pale,side*dx,y+h-.56,.56);
        }
      }
      maltaStone.cornice(m,33.45,19.18,.52);
      maltaStone.cornice(m,33.45,11.2,.51);
      for(let j=-1;j<=1;j++)m.box(.077,j?4.72:5.07,.09,stone,j*.74,12.86,.5);
      for(let j=0;j<4;j++)m.box(2.97,.085,.11,stone,0,13.69+j*.91,.52);
      disc(m,0,9.71,1.13,1.01,shade);
      disc(m,0,9.71,1.17,.73,pale);
      for(const t of sides){
        disc(m,1.38*t,9.19,1.16,.57,stone);
        m.beam([0,9.71,1.26],[.58*t,10.16,1.26],.08,bronze);
      }
      for(const s of sides){
        const x=11.62*s;
        arch(m,x,26.35,-.52,2.17,.56,1.3,13,[pale,stone]);
        m.cyl(1.5,1.45,.27,16,bronze,x,24.97,-3.53);
        m.blob(.23,.32,.23,iron,x,24.83,-3.53);
        for(let i=-2;i<=2;i++)m.box(.92,1.52,.22,shade,x+i*1.36,20.81,.26,{trim:3});
        for(const y of [2.26,4.34])m.box(1.74,.11,.09,bronze,s*1.18,y,.73);
      }
    }
    const n=near?32:16;
    m.cyl(10.19,10.19,5.51,n,stone,0,19.74,-32);
    for(let i=0;i<7;i++){
      const a=i*.2,b=a+.2;
      m.cyl(10.42*Math.cos(a),10.42*Math.cos(b),11*(Math.sin(b)-Math.sin(a)),n,"#a54e37",0,25.24+11*Math.sin(a),-32,{cap:false});
      if(near) for(let j=0;j<12;j++){
        const u=j*TAU/12,p=t=>[10.45*Math.cos(t)*Math.sin(u),25.24+11*Math.sin(t),10.45*Math.cos(t)*Math.cos(u)-32];
        m.beam(p(a),p(b),.117,pale);
      }
    }
    m.cyl(2.2,1.94,3.2,12,pale,0,35.96,-32);
    m.cyl(2.23,.3,1.94,12,"#a54e37",0,39.1,-32);
    cross(m,0,41,-32,2.68);
  }
  let inscription,heritage;
  function hypogeum(m,near,f) {
    // The museum occupies one long, largely unbroken street wall. Keep
    // the dogleg at the rear of the parcel, including the return wing.
    const points=f.pts.map(([x,z])=>new THREE.Vector2(
      (x-42181.05)*m.c-(z-25575)*m.s,(x-42181.05)*m.s+(z-25575)*m.c));
    const cap=THREE.ShapeUtils.triangulateShape(points,[]);
    const start=m.n;
    m.room(2*points.length,points.length*6+cap.length*3);
    for(const {x,y} of points){
      m.v(x,-1.56,y,172,146,116,8);
      m.v(x,8.48,y,236,212,177,8);
    }
    for(let j=0;j<points.length;j++){
      const a=start+2*j,b=start+2*((j+1)%points.length);
      m.t(a,b,b+1);m.t(a,b+1,a+1);
    }
    for(const [a,b,c] of cap)m.t(start+2*a+1,start+2*c+1,start+2*b+1);
    const door=5.54, limestone="#dec29b", red="#821c23";
    // Sunken field of coursed stone with dark vertical rain tracks.
    m.box(16.76,9.25,.25,limestone,-1.19,-.79,.084,{trim:3});
    m.pane(11.84,6.91,"#d5b58a",-1.97,1.26,.215,{trim:1});
    for(const side of sides)m.box(.19,7.07,.09,"#cead85",-1.97+side*6.01,1.21,.218,{trim:3});
    m.box(16.82,.154,.37,"#bc9e79",-1.19,8.39,.086,{trim:1});
    m.box(13.82,.061,.074,"#ac916c",-2.33,1.17,.232);
    m.pane(1.51,2.69,"#291f1b",door,0,.222);
    m.pane(1.28,2.57,red,door+.045,.014,.242);
    m.box(1.62,.29,.13,"#d0b38c",door,2.7,.224,{trim:1});
    m.box(1.65,.153,.57,"#c7aa88",door,-.085,.36);
    for(let j=0;j<32;j++){
      const a=j*TAU/32,b=(j+1)*TAU/32;
      const pt=t=>[-1.35+.69*Math.sin(t),3.89+.69*Math.cos(t),.26];
      if(j!==15 && j!==16)m.beam(pt(a),pt(b),.024,dark);
      if(j%8===0) {
        const corner=t=>[-1.35+.51*Math.sin(t),3.89+.51*Math.cos(t),.26];
        m.beam(corner(a),corner(a+Math.PI/2),.021,dark);
      }
    }
    for(const s of sides)
      m.beam([-1.35+s*.033,3.37,.26],[-1.35+s*.033,3.19,.26],.018,dark);
    if(!near)return;
    // Interrupted bed joints and paler replacement blocks on the front.
    for(let j=0;j<22;j++) {
      const y=1.25+j*.31, left=-9.45, right=j<6?4.61:7.05;
      m.pane(right-left,.012,"#b39572",(right+left)/2,y,.228);
      for(let k=0;k<18;k++) {
        const x=left+k*.943+(j%2?.471:0);
        if(x+.93>right)break;
        m.pane(.011,.302,"#c2a484",x,y,.228);
        if(j<4 && hash2(j,k)>.69)m.pane(.91,.277,k%2?"#e7cba3":"#dec198",x+.468,y+.02,.234,{trim:3});
      }
    }
    for(const side of sides) {
      m.box(.082,2.57,.067,"#64111a",door+.045+side*.585,.018,.289);
      for(let i=0;i<4;i++)
        m.pane(.48,.46,i%2?red:"#921d26",door+.045+side*.275,.19+.583*i,.277);
    }
    for(let i=0;i<4;i++){
      m.pane(.34,.163,"#fff5dd",door+.08,1.22+i*.179,.298);
      for(let j=0;j<3;j++)m.pane(.245,.009,iron,door+.08,1.257+i*.179+j*.032,.302);
    }
    m.pane(.636,.24,pale,door,4.11,.237);
    for(let i=0;i<4;i++)m.pane(.553,.024,"#746859",door,4.16+i*.042,.243);
    for(let i=0;i<66;i++){
      const x=-9.47+i*.253, stain=hash2(i,118);
      if(stain<.35)continue;
      const h=.29+2.24*stain**6;
      const shift=(hash2(166,i)-.5)*.149, width=.018+.096*hash2(i,209);
      const first=m.n;
      m.room(4,6);
      for(const edge of [-1,1]){
        m.v(x+edge*width,8.36,.231,135,106,76,8);
        m.v(x+shift+edge*.013,8.36-h,.231,211,182,141,8);
      }
      m.t(first,first+1,first+2);m.t(first+2,first+1,first+3);
    }
  }
  function catacombs(m,near){
    // Weathering steel shelters above the tomb entrances. No underground map.
    const rust="#884d35";
    m.box(7.04,.12,6.38,rust,0,3.13,.58);
    m.box(7.11,.055,6.43,"#b06746",0,3.25,.58);
    for(let j=0;j<7;j++)m.box(5.94,.056,.234,j%3?rust:"#a87a52",0,2.34+j*.117,2.51);
    m.box(5.98,.11,4.79,"#4b3932",0,3.028,0);
    for(const s of sides){
      m.box(.18,4.06,4.92,rust,s*3.015,-.81,0);
      for(let k=0;k<10;k++)m.box(.071,3.72,.21,k%3?rust:"#b06344",s*(1.893+k*.119),-.56,2.33,{ry:s*.21});
      m.box(.35,1.38,4.14,buff,s*1.73,-.81,.22,{trim:1});
      for(const z of [-1.49,.23,1.96])m.cyl(.04,.04,.49,6,iron,s*1.73,.54,z);
      m.beam([s*1.73,1,-1.55],[s*1.73,1,2.07],.037,iron);
      if(near)for(let i=0;i<8;i++)m.box(.063,.091,6.11,"#4a3227",s*(.29+i*.39),3.029,.57);
    }
    m.box(5.93,3.68,.15,"#78624a",0,-.55,-2.32);
    m.pane(2.47,1.47,dark,0,.01,-2.21);
    disc(m,0,1.48,-2.21,1.235,dark);
    arch(m,0,1.48,-2.14,1.22,.4,.22,11,[buff,stone]);
    for(const s of sides){
      m.box(.41,1.53,.33,buff,s*1.42,-.05,-2.11);
      for(let j=0;j<6;j++){
        const z=2.12+j*1.34, y=.118+j*.062;
        m.cyl(.041,.041,1.21,6,iron,1.72*s,y-.19,z);
        m.box(.32,.67,1.37,buff,s*3.16,y-.24,z+.38,{trim:1});
        m.blob(.65,.47+.32*hash2(s,j),.86,j%2?"#536b3d":"#64824b",s*2.73,y+.34,z+.39,{rough:.25});
        if(s>0)m.box(3.28,.23,1.37,"#b4a88d",0,y-.159,z+.56,{trim:3});
      }
      for(const y of [.53,1.12])m.beam([s*1.72,y,2],[s*1.72,y+.34,8.91],.037,iron);
    }
    if(near){
      for(let i=0;i<9;i++)m.box(5.83,.085,.095,"#b5744c",0,2.97,2.22-.52*i);
      for(const s of sides){
        m.box(.56,1.18,.09,"#494d4d",s*2.38,1.18,2.48);
        for(let k=0;k<6;k++)m.pane(k?.32:.41,k?.027:.096,pale,s*2.38,2.08-k*.123,2.534);
        m.box(.06,2.8,.13,"#b47554",s*1.86,.18,2.42);
      }
    }
    for(let j=0;j<5;j++) m.box(3.09,.08,.49,"#7b6e5c",0,.075-.014*j,1.45-j*.48);
  }
  function museum(m,near,h){
    m.box(25.3,h,12.27,buff,0,0,0,{trim:1});
    for(const y of [.75,h-.3]) m.box(25.67,.34,12.69,pale,0,y,0);
    for(let j=-3;j<=3;j++){
      const x=j*3.47,r=j?.78:1.29;
      m.box(r*2+.58,3.96,.27,pale,x,.33,6.2);
      m.pane(r*2,j?2.21:3.72,j?"#43575c":wood,x,j?1.62:.12,6.36,{trim:j?5:2});
      if(!near) continue;
      m.box(r*2+.46,.18,.59,stone,x,j?1.49:.1,6.39);
      for(let k=-2;k<=2;k++)m.pane(.045,2.28,iron,x+k*r*.36,1.58,6.41);
    }
    m.box(5.19,.29,2.14,stone,0,4.32,7.09);
    for(const s of sides) column(m,s*2.17,.16,7.81,4.18,.207,near);
    if(!near)return;
    // Complete the landings at both ends of the existing eleven flights.
    const prev=[m.x+m.ox,m.y,m.z+m.oz,m.ry],a=Math.atan2(-37,55);
    m.at(44062,groundH(44062,29307),29307,a);
    const grade=(x,t)=>groundH(...at(44062,29307,a,x,-t))-m.y;
    for(const [start,run] of [[0,4],[53.61,6.5]]){
      const n=Math.ceil(run/.52);
      for(let j=0;j<n;j++){
        const t=start+run*(j+.5)/n;
        m.box(2.98,.4,run/n+.003,j%2?buff:stone,0,grade(0,t)-.316,-t,{trim:3});
      }
      for(const s of sides)for(let j=0;j<=3;j++){
        const x=s*1.48,t=start+run*j/3,u=t+run/3;
        if(t!==4)m.cyl(.04,.04,1.32,6,iron,x,grade(0,t)-.3,-t);
        if(j<3)for(const h of [.54,1.01])m.beam([x,grade(0,t)+h,-t],[x,grade(0,u)+h,-u],.037,iron);
      }
    }
    for(const s of sides)for(let j=0;j<11;j++){
      const t=6.255+j*4.51,x=s*(2.24+hash2(j,s)*1.16),y=grade(x,t);
      m.cyl(.035,.035,1.31,6,iron,s*1.48,grade(0,t)-.3,-t);
      maltaStone.slab(m,false,x,y-.44,-t,1.45,.66+hash2(s,j)*.67,2.86,s*.21,j*23,stone);
      maltaStone.scrub(m,x,grade(x,t+1.4)-.12,-t-1.4,.76+hash2(j,s)*.72,j);
    }
    m.at(...prev);
  }
  function temple(m,near,name,{h:height,args:[width,depth]}){
    // Pick up the exact parabolic ribs and span of each existing membrane.
    // The lower chord and zigzag struts sit below the bright fabric.
    for(const s of sides){
      const z=s*depth*.5;
      const p=(i,dy)=>[(i/18-.5)*width,height-6.1*((i-9)/9)**2+dy,z];
      for(let i=0;i<18;i++){
        m.beam(p(i,-.59),p(i+1,-.59),.084,"#726f66");
        if(near){
          m.beam(p(i,-.59),p(i+.5,0),.041,"#9c978d");
          m.beam(p(i+.5,0),p(i+1,-.59),.041,"#9c978d");
        }
      }
      for(let i=0;i<6;i++){
        const x=s*width*.5, z0=(i/6-.5)*depth;
        m.beam([x,height-6.21,z0],[x,height-6.21,z0+depth/6],.09,"#726f66");
        if(near)for(const end of [0,1])
          m.beam([x*1.01,height-7.52,z0+end*depth/6],[x,height-6.21,z0+(end?.81:.19)*depth/6],.071,"#958779");
      }
    }
    const portal=Math.min(width,depth)*.26+1.13;
    for(const s of sides){
      maltaStone.slab(m,near,s*1.72,-.42,portal,1.89,4.16,1.87,0,s*27,"#bc976c");
      if(near)for(let k=0;k<4;k++)
        maltaStone.slab(m,false,s*(3.49+.12*k),-.58+k*.67,portal-.27,2.14,.87,1.81,.04*k,k+s*17,"#c2a378");
    }
    maltaStone.slab(m,near,0,3.61,portal,6.28,1.34,2.19,0,6,"#dcc197");
    // Secondary apses and fittings sit clear of the central ring in maltaHeritage.
    const qim=name==="qim", tarxien=name==="tarxien";
    const floor=(x,z)=>{
      const [u,v]=turn(x,z,m.ry);
      return groundH(m.ox+m.x+u,m.oz+m.z+v)-m.y;
    };
    // Lightweight secondary roof structure and the shaded excavation floor.
    if(near)for(let j=1;j<6;j++){
      const z=(j/6-.5)*depth;
      const p=(i,h)=>[(i/18-.5)*width,height-6.1*((i-9)/9)**2+h,z];
      for(let i=0;i<18;i++){
        m.beam(p(i,-.38),p(i+1,-.38),.067,"#746d64");
        m.beam(p(i,-.38),p(i+.5,0),.039,"#ada69b");
        if(i%3===0)m.beam(p(i,-.38),[...p(i,-.38).slice(0,2),z-depth/6],.042,"#8a847c");
      }
    }
    // Match groundH's exact grid and diagonal so the shadow cannot float
    // across hollows on the seaward side of Mnajdra.
    const ox=m.ox+m.x,oz=m.oz+m.z,c=Math.abs(m.c),s=Math.abs(m.s);
    const nx=Math.ceil((c*width+s*depth)/STEP)+2,nz=Math.ceil((s*width+c*depth)/STEP)+2;
    m.room((nx+1)*(nz+1),nx*nz*6);
    for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
      const u=(Math.round(ox/STEP-nx/2)+i)*STEP,v=(Math.round(oz/STEP-nz/2)+j)*STEP;
      const [x,z]=turn(u-ox,v-oz,-m.ry);
      const edge=Math.min(width*.5-Math.abs(x),depth*.5-Math.abs(z));
      const k=smooth(0,7,edge)*.19+hash2(i,j)*.055;
      const p=m.v(x,groundH(u,v)-m.y+.042-.12*(1-smooth(-1,1,edge)),z,213-204*k,188-182*k,149-137*k,24);
      if(i&&j&&edge>-STEP*2){m.t(p,p-nx-1,p-1);m.t(p-1,p-nx-1,p-nx-2);}
    }
    // Dig the jambs into the sloping bedrock. The forward threshold and
    // visitor route differ at each site.
    for(const s of sides){
      const y=floor(s*1.72,portal);
      if(y<0)maltaStone.slab(m,near,s*1.72,y-.64,portal,2.1,.97-y,2.1,.02,s*18,buff);
    }
    const tx=tarxien?-7:qim?0:1.5,tz=tarxien?9.5:qim?portal+1.43:18,ty=floor(tx,tz);
    const rise=qim?3.08:tarxien?2.56:2.37;
    for(const s of sides){
      const x=tx+s*1.58,y=floor(x,tz);
      maltaStone.slab(m,near,x,y-.74,tz,1.68,ty+rise-y+.88,1.52,.035*s,s*31,stone);
      for(let i=0;i<4;i++){
        const u=x+s*(1.7+i*1.23),v=tz+.35*Math.sin(i*2+s);
        maltaStone.slab(m,near,u,floor(u,v)-.68,v,1.53,1.68+hash2(i,s)*1.7,1.91,.12*i*s,i-s*17,i%2?buff:stone);
      }
    }
    maltaStone.slab(m,near,tx,ty+rise-.11,tz,4.93,.81,1.55,.018,11,"#ddc09a");
    maltaStone.slab(m,near,tx,ty-.34,tz,2.13,.53,1.72,0,7,buff);
    if(near){
      const start=tz+1.7,end=tarxien?23:26,posts=Math.ceil((end-start)/2);
      if(tarxien)for(let j=0;j<48;j++){
        const z=start+(end-start)*(j+.5)/48;
        m.box(2.54,.23,(end-start)/48-.008,j%3?"#a8845f":"#b09573",tx,floor(tx,z)-.1,z,{trim:2});
      }
      for(const s of sides)for(let i=0;i<=posts;i++){
        const x=tx+s*(tarxien?1.2:1.57),z=start+(end-start)*i/posts,u=z+(end-start)/posts;
        const y=floor(tarxien?tx:x,z),h=tarxien?1.14:.95;
        m.cyl(.055,.053,1+h,6,tarxien?iron:wood,x,y-1,z);
        if(i<posts)for(const r of [.48,h-.05])
          m.wire([x,y+r,z],[x,floor(tarxien?tx:x,u)+r,u],tarxien?0:.17,tarxien?iron:"#bc9f68",.026,tarxien?1:5);
      }
    }
    for(const s of sides){
      const cx=qim?s*6:tarxien?s*23:s*16,cz=qim?-12:s*(tarxien?3:14);
      const r=qim?4.71:tarxien?7.13:8.58;
      for(let i=1;i<16;i++){
        const a=i*TAU/16-(qim?0:s*1.12), x=cx+r*Math.sin(a),z=cz+r*.78*Math.cos(a);
        const h=1.11+hash2(i,s)*1.85,y=floor(x,z);
        maltaStone.slab(m,near,x,y-.71,z,.414*r,h+.73,1.19,a,i*s,i%3?buff:stone);
        if(near && i%2)maltaStone.slab(m,true,x,y+h-.19,z,.31*r,.47,1.07,a,i*31,stone);
      }
    }
    if(qim){
      const x=7.1,z=11.5,y=floor(x,z);
      for(const s of sides)m.box(1.06,3.33,1.1,stone,x+s*1.34,y-.41,z,{tx:.95,trim:3});
      m.box(3.65,.78,1.16,pale,x,y+2.7,z,{trim:3});
      m.box(3.51,.85,1.1,buff,x,y-.24,z,{trim:3});
      for(let k=0;k<3;k++)m.box(1.59,.61,.92,stone,x+3.62,y+k*.58,z-1,{tx:k===0?.61:k===1?1.23:1,trim:3});
    }else if(tarxien){
      // Paired spiral reliefs on an altar and the remains of a pleated skirt.
      const x=-13,z=12,y=floor(x,z);
      m.box(6.3,2.07,1.53,stone,x,y-.48,z,{trim:3});
      m.box(6.61,.29,1.72,pale,x,y+1.54,z);
      if(near) for(let j=-2;j<=2;j++){
        const p=i=>[x+1.18*j+.019*i*Math.cos(i*.41),y+.84+.019*i*Math.sin(i*.41),z+.775];
        for(let i=1;i<=27;i++)m.beam(p(i-1),p(i),.044,shade);
      }
      for(const s of sides)m.blob(.37,.89,.48,buff,x-4.71+s*.33,y+.42,z);
      m.cyl(1.02,.7,1.26,12,pale,x-4.71,y+.85,z);
      for(let j=-3;j<=3;j++)m.beam([x-4.71+j*.216,y+.92,z+Math.cos(j*.27)*.97],[x-4.71+j*.148,y+2.07,z+Math.cos(j*.27)*.72],.052,buff);
    }else{
      const x=13,z=17,y=floor(x,z);
      m.box(1.68,3.89,1.22,stone,x,y-.54,z,{tx:.94,trim:3});
      if(near) for(let j=0;j<7;j++)for(let i=0;i<6+(j%3);i++)
        disc(m,x-.56+i*.16,y+.83+j*.29,z+.623,.05,shade,6);
    }
  }
  function anton(m,near){
    m.cyl(3.75,3.83,1.32,32,stone,0,-.61,0);
    m.cyl(3.55,3.56,.057,32,"#4faba5",0,.71,0,{water:true});
    if(near)for(let j=0;j<40;j++){
      const a=j*TAU/40;
      m.box(.591,.16,.32,j%3?stone:pale,3.68*Math.sin(a),.69,3.68*Math.cos(a),{ry:a});
    }
    m.cyl(1.1,.42,1.69,12,buff,0,.72,0);
    m.cyl(.44,1.57,.54,20,pale,0,2.38,0);
    m.cyl(.29,.19,1.05,8,stone,0,2.9,0);
    m.blob(.31,.36,.31,bronze,0,4,0);
    for(let i=0;i<24;i++){
      const p=(a,r,h)=>[r*Math.sin(a),h,r*Math.cos(a)],a=i*TAU/24;
      m.beam(p(a,4,1.17),p(a+TAU/24,4,1.17),.046,"#efe8d5");
      m.cyl(.038,.038,1.77,5,"#efe8d5",...p(a,4,-.58));
      if(near){
        m.beam(p(a,4,.37),p(a+TAU/24,4,.37),.028,"#efe8d5");
        const oval=t=>p(a+TAU/48+.11*Math.sin(t),4,.77+.37*Math.cos(t));
        for(let j=0;j<10;j++)m.beam(oval(j*TAU/10),oval((j+1)*TAU/10),.018,"#efe8d5");
      }
      if(near && i%3===0){
        const jet=t=>p(a,1.36+t*1.46,2.94+1.1*t-3.3*t*t);
        for(let j=0;j<7;j++)m.beam(jet(j/7),jet((j+1)/7),.027,"#a0e0e2");
      }
    }
    for(const s of sides){
      column(m,3*s,-.8,-6,4.2,.39,near);
      m.cyl(.37,.78,1.18,10,buff,6*s,.12,2.6);
      m.cyl(.81,.81,.12,10,pale,6*s,1.26,2.6);
      m.blob(.91,.72,.86,"#3e7032",6*s,1.7,2.6);
      if(near)for(let j=0;j<7;j++)m.blob(.13,.13,.11,"#d75a78",6*s+Math.sin(j*2)*.61,1.71+j*.07,3.09);
    }
    arch(m,0,3.38,-6,2.69,.627,1.06,15,[buff,pale]);
    // Stagger the crowns across the walk and keep the sightline to the jets.
    for(const s of sides)for(let i=0;i<3;i++){
      const x=s*(6.8+hash2(s,i)*1.9),z=8.7+i*6.6+s*1.21;
      const y=groundH(...at(m.x+m.ox,m.z+m.oz,m.ry,x,z))-m.y,h=4.9+hash2(i,s)*1.89;
      m.cyl(.69,.33,h+.61,9,"#685545",x,y-.71,z);
      for(let j=0;j<5;j++){
        const a=j*2.4+s,u=x+Math.cos(a)*2.21-s*1.03,v=z+Math.sin(a)*2.33,b=y+h+1.52+Math.sin(j*3.7);
        m.beam([x,y+h*.55,z],[u,b,v],.19,"#645442");
        m.blob(3.13,2.39,2.87,["#536d32","#455f30","#587a3e","#364e28","#658341"][j],u,b,v,{rough:.21,sway:24});
        if(near)m.blob(2.19,1.62,2.09,"#718640",u-.45*s,b+1.31,v,{rough:.21,sway:32});
      }
    }
  }
  // A limestone bridge with a continuous soffit and strata that follow the
  // opening. The rear shoulders overlap the existing headland.
  function grotto(m,near){
    const steps=near?108:48;
    const layers=["#433e37","#776a56","#a78c6a","#c4ab8a","#a58d71","#ceb391","#be9f79","#c2ae87","#988957"];
    for(let side=0;side<2;side++){
      const f=m.n,rows=layers.length;
      m.room(rows*(steps+1),6*rows*steps);
      for(let i=0;i<=steps;i++){
        // Horizontal bedding continues over the arch to either side. The
        // ledges recede at the crown instead of radiating from the cave.
        const u=35-i*84/steps;
        const opening=(u+1.3)/13.7;
        const rise=15.2*Math.sqrt(Math.max(0,1-opening*opening))-1.7+.42*Math.sin(u*.81);
        const top=19.4-.147*u+.56*Math.cos(.37*u)+.32*Math.sin(.86*u);
        const front=4.9+1.8*Math.cos(.41*u)+1.47*Math.sin(.21*u)-Math.max(0,u-15)*.93;
        const rear=-28+.9*Math.sin(.24*u);
        for(let j=0;j<rows;j++){
          const t=[0,.12,.26,.44,.58,.66,.79,.92,1][j],rock=hash2(Math.round(u*2),j)-.5;
          const x=u+.46*rock+.63*Math.sin(t*3.4+u*.29);
          const y=rise+(top-rise)*t+rock*.54-(side?4.3*t:0);
          const z=(side?rear:front+[0,.39,.61,.46,1.15,.41,-.29,-1.9,-3.61][j])+rock*1.23;
          const [r,g,blue]=rgbOf(layers[j]),tone=.91+.14*rock+.05*Math.cos(u*.52);
          m.v(x,y,z,r*tone,g*tone,blue*tone,13);
          if(!j||!i)continue;
          const k=f+i*rows+j,b=k-rows,c=b-1;
          if(!side){m.t(c,b,k);m.t(c,k,k-1);}
          else {m.t(c,k,b);m.t(c,k-1,k);}
        }
      }
    }
    const rows=layers.length,d=rows*(steps+1),first=m.n-2*d;
    m.room(0,(2*steps+2*(rows-1))*6);
    const bridge=(a,b)=>{m.t(a,b,b+d);m.t(a,b+d,a+d);};
    for(let i=0;i<steps;i++){
      const a=first+i*rows;
      bridge(a,a+rows);bridge(a+2*rows-1,a+rows-1);
    }
    for(let i=0;i<rows-1;i++){
      const a=first+i;
      bridge(a+1,a);bridge(a+d-rows,a+d-rows+1);
    }
    for(const s of sides)for(let j=0;j<6;j++){
      const x=s*(16.8+j*3.24),z=s<0?3.8:6-j*3.3;
      maltaStone.slab(m,near,x,-1.81,z,10.58,3.21,11.8,.13*j,s*(17+j),"#99805c");
      maltaStone.slab(m,near,x,.92,z,9.82,3.86,10.12,-.13*j,s*(31+j),j%2?buff:stone);
      if(near)for(let k=0;k<3;k++)
        maltaStone.slab(m,true,x+k-.9,-.93,z+4.9,3.21,1.3+hash2(j,k),2.78,k,s*(j*13+k),"#8f775a");
      if(s<0)m.blob(3.52,.83,2.81,"#737244",x,19.4-.147*x,-2.45,{rough:.29});
    }
  }
  function dingli(){
    // Each ledge follows the same edge used by the walkable heightfield.
    for(let i=-24;i<=24;i++) {
      const axis=i*3.85, edge=lip(axis), yaw=-.936;
      const [x,z]=at(30562,27409,yaw,axis,edge);
      const [u,v]=at(30562,27409,yaw,axis,edge-3.28);
      const top=groundH(u,v);
      place(x,z,yaw,(m,near)=>{
        const n=near?11:6;
        for(let j=0;j<n;j++){
          const k=hash2(i,j), cap=j===0, d=32/n;
          const colour=cap?"#dac199":j%4===2?"#998064":k>.39?"#c1a786":"#aa8c6e";
          maltaStone.slab(m,near,k-.5,-(j+1)*d-.17,-2.7+.22*j+k,5.21+1.16*k,
            d+.43,4.38+1.12*hash2(j,i),.22*k-.12,i*61+j,colour);
        }
        if(near)maltaStone.scrub(m,0,.06,-3.41,.65+.33*hash2(i,7),i+43);
      },top);
    }
    for(let i=0;i<117;i++){
      const axis=163*hash2(i,194)-81, along=lip(axis)+7+hash2(i,196)*52;
      const [x,z]=at(30562,27409,-.936,axis,along);
      place(x,z,0,(m,near)=>{
        const size=.74+hash2(i,198)*1.39;
        maltaStone.slab(m,near,0,-.32,0,size*1.24,.52+size*.39,size,i,i,"#ab916e");
        if(near)maltaStone.scrub(m,.73,.02,0,size*.53,i);
      });
    }
  }
  function shelves(x,z,ry,length,cliff){
    for(let i=-length;i<=length;i++){
      const [u,v]=at(x,z,ry,i*4.6,Math.sin(i*.76)*1.46);
      // Keep the bottom stratum submerged wherever the terrain meets the sea.
      const y=cliff?groundH(u,v):Math.max(.46,groundH(u,v));
      if(!cliff && malta.distance(u,v)<-3)continue;
      place(u,v,ry,(m,near)=>{
        const scale=cliff?2.56:Math.max(1,y*.55);
        for(let j=0;j<(near?5:3);j++){
          const t=j/(near?4:2),w=2.97+hash2(i,j)*.93;
          const h=scale*(near?.64:1.18);
          maltaStone.slab(m,near,0,scale*(-1.57+1.87*t)-h,1.76*t,2.23*w,h,6.7+.6*Math.cos(t*13.6),
            .12*Math.sin(i),i*31+j,[cliff?"#858071":shade,"#c4a27d",buff,"#d0aa82",pale][Math.round(t*4)]);
        }
        if(near && y>1.65)for(let k=0;k<3;k++)m.tuft(k-1,.28*scale,1.16,.53+hash2(k,i)*.36,"#807140","#a4a35d");
      },y);
    }
  }
  function rubble(x,z,ry,count){
    for(let j=0;j<count;j++){
      const [u,v]=at(x,z,ry,j*2.53,0);
      place(u,v,ry,(m,near)=>{
        if(!near){m.box(2.61,1.48,.82,buff,0,-.69,0,{tx:.94,tz:.65,trim:1});return;}
        for(let r=0;r<4;r++)for(let k=0;k<4;k++){
          const seed=4*r+k+16*j;
          maltaStone.slab(m,false,k*.631-1.07+(r%2)*.29,r*.283-.31+.036*hash2(9,seed),0,
            .75,.36,.86-r*.077,.28*hash2(seed,3)-.14,seed,hash2(seed,1)<.48?buff:stone);
        }
        m.tuft(.54,.01,.45,.82,"#645634","#abb45f");
      });
    }
  }
  function quay(m,near){
    // Sorting crates, fishing floats, mooring bitts and coiled rope frame
    // the existing luzzijiet without putting a new boat over another hull.
    m.cyl(.155,.133,.63,8,iron,0,-.12,0);
    m.cyl(.212,.214,.07,8,bronze,0,.51,0);
    for(let i=0;i<3;i++){
      const x=i*.92+1.1, color=["#245d75","#ae4431","#b19755"][i];
      m.box(.87,.37,.65,color,x,-.042,0);
      m.box(.79,.047,.59,"#605242",x,.326,0);
      if(!near)continue;
      for(let j=0;j<5;j++){
        m.pane(.073,.17,dark,x-.29+j*.144,.077,.336);
        m.blob(.19,.044,.058,"#c7cec3",x,.4,-.225+j*.115,{rough:.05});
      }
    }
    if(!near)return;
    for(let i=0;i<3;i++){
      const r=.29+.057*i;
      for(let k=0;k<12;k++){
        const p=t=>[-.82+r*Math.sin(t*TAU/12),.064,r*Math.cos(t*TAU/12)];
        m.beam(p(k),p(k+1),.029,"#c9a066");
      }
      m.blob(.151,.164,.151,i===1?pale:"#de6030",-1.48,.137,.3*i-.33);
    }
  }
  function fishStall(m,near,color){
    for(const s of sides)for(const k of sides)m.cyl(.053,.053,2.71,6,iron,1.55*s,-.19,.96*k);
    m.box(3.18,.84,1.08,"#695143",0,-.07,.46,{trim:2});
    m.box(3.31,.13,1.23,"#ddd9c8",0,.77,.46);
    for(let j=-4;j<=4;j++){
      const cloth=j%2?color:"#f1ebd7";
      m.roof(2.78,.57,.395,cloth,.392*j,2.41,0,{ry:Math.PI/2,trim:0});
      m.box(.393,.19,.068,cloth,.392*j,2.26,1.37);
    }
    for(let j=-1;j<=1;j++){
      m.box(.94,.13,.94,"#315970",j,.9,.45);
      if(near)for(let i=0;i<5;i++)m.blob(.079,.061,.369,j?"#b9cacc":"#b78868",j+(i-2)*.169,1.07,.45,{rough:.05});
    }
  }
  function harbour(){
    const ry=-1.148;
    // Stone paving and the occasional painted mooring ring.
    maltaStone.groundCover(45576,28870,20,20,"#cab9a4",24);
    // Align the blocks with the mapped edge and keep a central view of the boats.
    for(let j=-8;j<=8;j++){
      const [x,z]=at(45580,28870,ry,j*3.16,-6.39);
      place(x,z,ry,(m,near)=>{
        m.box(3.17,3.21,1.48,buff,0,-3.21,0,{trim:1});
        m.box(3.15,.16,1.61,pale,0,0,0,{trim:3});
        if(j%2===0){
          m.cyl(.131,.12,.36,8,iron,0,.15,0);
          m.cyl(.18,.18,.09,8,iron,0,.51,0);
        }
        if(near){
          for(const s of sides)m.box(.14,.86,.12,iron,s*.37,-.63,-.81);
          if(j%3===0){
            for(let i=0;i<12;i++){
              const p=k=>[.75+.27*Math.sin(k*TAU/12),-.24+.27*Math.cos(k*TAU/12),-.88];
              m.beam(p(i),p(i+1),.072,iron);
            }
            m.wire([0,.38,0],[.75,.09,-.89],.22,"#bf9a68",.039,5);
          }
        }
      },2.06);
    }
    for(const [x,z,cloth] of [[45581,28864,"#c14738"],[45583,28860,"#2e7786"],[45575,28880,"#c68434"]])
      place(x,z,ry+Math.PI,(m,near)=>fishStall(m,near,cloth));
    for(const s of sides)place(45584+s*2.63,28871-s*5.98,ry,quay);
    // Loose outer moorings beyond the three awnings.
    for(const [x,z,a] of [[45596,28880,-.71],[45603,28884,.2],[45613,28885,.45],
      [45623,28881,-.61],[45613,28848,-.18],[45623,28851,.57],[45603,28847,-.43]]){
      if(malta.distance(x,z)>=-4)continue;
      W3D.kit("luzzu",x,z,{y:-.45,ry:a,s:1.26+hash2(x,z)*.32,solid:false});
    }
    for(const [x,z,a] of [[45592,28870,.66],[45588,28879,-.33],[45598,28857,.4]]){
      if(malta.distance(x,z)>=-2.2)continue;
      W3D.kit("luzzu",x,z,{y:-.5,ry:a,s:1.64,solid:false});
      // The local fishing model runs along X, with its keel below water.
      place(x,z,a,(m,near)=>{
        const paint=a<0?"#b53b29":"#21718c";
        for(const s of sides)for(const t of sides)
          m.cyl(.031,.031,1.98,6,iron,s*.98,.41,t*.67);
        for(let j=-3;j<=3;j++)
          m.box(.331,.078,1.67,j%2?"#f0dec0":paint,.33*j,2.34,0);
        m.cyl(.046,.033,3.06,7,wood,-1.48,.44,0);
        for(const s of sides)m.box(.39,.46,.04,s>0?"#c0312d":"#f3eee1",-1.08+s*.195,3.02,0);
        if(near)for(const s of sides)
          m.wire([-1.48,3.46,0],[-2.12,1.05,s*.36],.08,pale,.016,4);
        if(near){
          const [u]=turn(x-45580,z-28870,-ry);
          const [qx,qz]=at(45580,28870,ry,Math.round(u/6.32)*6.32,-6.39);
          const [dx,dz]=turn(qx-x,qz-z,-a);
          m.wire([Math.sign(dx)*2.22,.83,0],[dx,2.44,dz],.62,"#aa8c59",.024,8);
          for(const s of sides){
            m.cyl(.144,.122,.34,8,pale,s*.69,.24,1.04);
            m.cyl(.146,.141,.09,8,paint,s*.69,.29,1.04);
            m.beam([s*.69,.55,1.04],[s*.69,.98,.87],.017,wood);
          }
          m.blob(.27,.28,.27,"#e68236",3.97,.1,-.66);
          m.wire([2.17,.79,0],[3.97,.15,-.66],.27,pale,.019,5);
        }
      },0);
    }
  }
  function planting(){
    maltaStone.groundCover(36906,22626,20,20,"#728647",24);
    for(let j=-2;j<=8;j++){
      const [x,z]=at(36905,22618,.56,0,2.74*j);
      place(x,z,.56,m=>{
        m.box(4.41,.31,2.78,"#c1aa89",0,-.251,0,{trim:3});
        for(const s of sides)m.box(.2,.28,2.78,pale,s*2.19,-.154,0);
      });
    }
    // Keep a clear central vista to the fountain and tree cover beyond the arch.
    for(const side of sides){
      for(let j=-2;j<=3;j++){
        const [x,z]=at(36905,22618,.56,side*(j<0?6.2:9.6),6.4*j);
        W3D.kit(j===1||j===3?"palm_a":"tree_oak",x,z,{s:1.21+.26*hash2(j,side),ry:j,solid:false});
      }
      for(let j=0;j<5;j++){
        const [x,z]=at(36905,22618,.56,side*5.47,6.1+j*2.88);
        place(x,z,.56,(m,near)=>{
          m.box(1.62,.5,2.91,buff,0,-.21,0,{trim:1});
          m.blob(.84,.71,1.57,"#436539",0,.67,0,{rough:.17});
          if(near)for(let k=-2;k<=2;k++)
            m.blob(.126,.115,.121,j%2?"#d16580":"#f1b9a6",-.53*side,1.08,k*.46);
        });
      }
      // A lower boundary frames the sheltered descent at Rabat.
      const [u,v]=at(32330,24347,.32,side*4.31,1.13);
      place(u,v,.32,(m,near)=>{
        m.box(2.48,1.19,1.12,buff,0,-.45,0,{trim:1});
        m.box(2.58,.12,1.23,pale,0,.74,0);
        m.blob(1.24,.54,.61,"#627345",0,1,0);
        if(near)for(let i=-2;i<=2;i++)m.tuft(i*.412,.96,.39,.77,"#556e36","#b1b761");
      });
      const slope=Math.atan2(-37,55);
      for(let j=0;j<=4;j++){
        const [x,z]=at(44062,29307,slope,side*(6.19+hash2(side,j)*2.27),-7-j*9.2);
        W3D.kit(j%3?"tree_small":"tree_oak",x,z,{s:1.01+hash2(j,side)*.46,ry:j,solid:false});
      }
    }
    // Low cliff-edge plants are small enough to see the span between them.
    for(let j=0;j<12;j++){
      const [x,z]=at(37548,31107,-.547,(j<6?-1:1)*(4.65+j%6*1.12),-3.23+hash2(43,j));
      if(malta.distance(x,z)<2)continue;
      W3D.put(x,z,m=>{
        m.blob(.93,.52,.78,j%2?buff:pale,0,.047,0,{rough:.22});
        for(let k=-2;k<=2;k++)m.tuft(k*.246,.19,.37,.63+hash2(j,k)*.54,"#646943","#9f9956");
      },null);
    }
  }
  function build(){
    const lettering=(title,subtitle,w)=>paintSign(w,62,(g,width)=>{
      g.fillStyle="#382c22";g.textAlign="center";
      g.font="bold 25px Georgia,serif";g.fillText(title,width/2,26,width-7);
      g.font="bold 18px Georgia,serif";g.fillText(subtitle,width/2,52,width-7);
    },-1);
    inscription=lettering("Ħ A L  S A F L I E N I","PREHISTORIC HYPOGEUM",266);
    heritage=lettering("U N E S C O","World Heritage Site",186);
    // Lettering belongs to a sign batch. The regional building mesh holds
    // only opaque geometry, so register these two decal quads separately.
    place(42181.05,25575,Math.atan2(-16.6,-2.7),m=>{
      m.sign(inscription,6.03,1.58,-1.35,5.22,.259);
      m.sign(heritage,2.73,.79,-1.35,1.71,.259);
    },groundH(42181,25575));
    planting();
    // Flank the walks at Dingli, Delimara, the Grotto and the covered sites.
    for(const args of [[30562,27409,-.936,3.3,40,18],[47181,29633,1.63,3.75,18,9],
      [37548,31107,2.59,3.1,8,5],[36376,30257,-2.29,4.6,24,10],
      [35859,30368,-2.29,4.9,24,10],[42621,25649,2.31,5.5,16,6],
      [44062,29307,2.55,3.36,44,13]])maltaStone.verge(...args);
    maltaStone.groundCover(44080,29280,20,40,"#c6b08e",24);
    const gateRy=Math.atan2(-11.5,29);
    place(32865.5,23886,gateRy,gate);
    for(const s of sides){
      const [x,z]=at(32865.5,23886,gateRy,s*16.83,.51);
      place(x,z,gateRy,(m,near)=>{
        m.box(16.69,15.64,5.04,buff,0,-8.06,-.22,{trim:1,tz:.63});
        m.box(16.61,.39,3.59,pale,0,7.4,-.22,{trim:3});
        if(near)for(let j=0;j<14;j++)m.box(.98,.21,.47,shade,j*1.19-7.65,6.91,1.47);
      });
      for(const v of [9.23,14.62]){
        const [u,w]=at(32865.5,23886,gateRy,s*11.84,v);
        W3D.kit("tree_oak",u,w,{s:1.47,ry:v,solid:false});
      }
    }
    for(const s of sides){
      const [x,z]=at(32865.5,23886,gateRy,5.67*s,0);
      W3D.block(x,z,5.61,4.84,gateRy);
      for(let j=0;j<8;j++){
        const [u,v]=at(32865.5,23886,gateRy,4.16*s,7.44+2.68*j);
        place(u,v,gateRy,(m,near)=>{
          m.box(.82,1.86,2.74,buff,0,-.89,0,{trim:1});
          m.box(.94,.16,2.74,pale,0,.96,0);
          if(near&&j%2===0)m.box(1.14,1.69,1.05,stone,0,-.33,0,{trim:3});
        });
        W3D.block(u,v,.8,2.7,gateRy,groundH(u,v)-1,groundH(u,v)+1.03,false);
      }
    }
    place(32330,24347,.32,catacombs);
    place(36905,22618,.56,anton);
    W3D.round(36905,22618,3.74,1.23);
    // Two broken walls frame the lookout and leave the central footpath free.
    for(const side of sides){
      const [x,z]=at(30562,27409,-.936,4.82*side,4.51);
      rubble(x,z,-.936+(side<0?Math.PI:0),5);
    }
    rubble(30560,27417,-.936,6);
    rubble(30546,27397,-.936,6);
    maltaStone.verge(30537,27378,-.936,6.2,19,11);
    dingli();
    place(37578,31058,-.547,grotto,0);
    // Build up the opposite wall behind the sea arch. Each buttress
    // recedes towards the inlet and has a darker wave-cut lower course.
    for(let j=0;j<25;j++){
      const a=j*.076,x=37543+56*Math.sin(a),z=31037-8*Math.sin(a*2.2);
      // Leave the sightline through the arch open to the water.
      if((x-37578)*.854+(z-31058)*.52 > -21) continue;
      const high=18+5*Math.cos(a*4.3)+5*hash2(j,23);
      place(x,z,.44-a,(m,near)=>{
        const n=near?9:5;
        for(let i=0;i<n;i++){
          const k=i/n,r=hash2(i,j);
          maltaStone.slab(m,near,0,k*(high+2)-2,1.1-k*3.62+r,7.1+r,high/n+1.26,9+r,
            .19*Math.sin(i),i*39+j,k<.16?"#635446":i%3?"#b79c76":"#cdb18c");
        }
        maltaStone.scrub(m,1,high,-2,1.45,j);
      },0);
    }
    for(const s of sides){
      const [x,z]=at(37548,31107,-.547,4.1*s,-3.3);
      rubble(x,z,-.547+(s<0?Math.PI:0),4);
    }
    maltaStone.groundCover(47180,29622,40,20,"#c6b696",24);
    // Bedrock follows the two sides of the horseshoe. Keep the channel clear.
    // Layer thin sun-bleached ledges above a dark undercut. The two
    // opposing edges are sampled from the coastline perpendicular to shore.
    for(const side of sides)for(let i=0;i<31;i++) {
      const x=47161+i*2.39,mid=29639+Math.sin(i*.23)*1.9;
      let z=mid;
      while(malta.distance(x,z)<.85 && Math.abs(z-mid)<36) z+=.5*side;
      if(Math.abs(z-mid)>35) continue;
      const y=groundH(x,z+side*1.7);
      place(x,z,side<0?0:Math.PI,(m,near)=>{
        const n=near?8:4;
        for(let j=0;j<n;j++){
          const k=j/(n-1),r=hash2(i,j+18),step=(y+1.16)/n;
          const forward=.26+.36*r+.24*Math.sin(6*k)+.79*k*k;
          maltaStone.slab(m,near,0,-1.04+j*step,-1.75+forward,
            3.73+.85*r,step*1.32,4.75+.64*r,.08*Math.sin(i),i*33+j,
            k<.28?"#564537":k<.69?"#aa926f":j===n-1?"#e2ceaa":"#d2b993");
        }
      },0);
    }


    shelves(47239,29622,-1.53,3,false);
    // Twin runs of guardrail follow the valley path in short level sections.
    const ry=Math.atan2(-37,55);
    for(let i=0;i<11;i++){
      const [x,z]=at(44062,29307,ry,0,-4-i*4.51);
      const [u,v]=at(x,z,ry,0,-4.51);
      const y=groundH(x,z),rise=groundH(u,v)-y;
      place(x,z,ry,(m,near)=>{
        for(const s of sides){
          m.cyl(.04,.04,1.33,6,iron,s*1.48,-.31,0);
          for(const h of [.54,1.01])m.beam([s*1.48,h,0],[s*1.48,h+rise,-4.51],.037,iron);
        }
        if(near)for(let j=0;j<6;j++)m.box(2.98,.38,.754,j%2?buff:stone,0,rise*(j+1)/6-.313,-(j+.5)*.751,{trim:3});
        if(i%3===1) m.blob(1.28,1.14,1.41,"#658043",2.97,.8,-1.54);
      },y);
    }
    harbour();
  }
  return {build,prepare,roof,draw,level};
})();
