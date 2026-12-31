// Local X runs along the façade. +Z faces the visitor. All geometry shares
// the streamed Builder batches and uses the atlas terrain in world metres.
"use strict";
// Common to central-sights and northern-sights. The same clipped plan follows
// the rock from the shaded foot to the weathered lip, including at coarse LOD.
const maltaStone=(()=>{
  const plan=[[-.65,1],[.66,1],[1,.58],[1,-.62],[.59,-1],[-.67,-1],[-1,-.6],[-1,.51]];
  function slab(m,near,x,y,z,w,h,d,ry,seed,color,tag=24){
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
        m.v(x+dx*c+dz*s,y+h*t,z+dz*c-dx*s,r*k,g*k,b*k,tag);
        if(!j)continue;
        const p=start+(j-1)*n+i,q=start+(j-1)*n+(i+1)%n;
        m.t(p,q,p+n);m.t(q,q+n,p+n);
      }
    }
    const top=m.v(x+w*lean*c+d*slant*s,y+h*1.015,z+d*slant*c-w*lean*s,r,g,b,tag);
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
      const h=.46+hash2(seed,5)*.66;
      W3D.plat(px,pz,h*2.1,h*1.5,i,groundH(px,pz)+h*.31-.02);
      W3D.put(px,pz,m=>{
        slab(m,true,0,-.55,0,h*2.7,.54+h*.31,h*1.93,i,seed,"#c7ad86",29);
        if(i%3!==1)scrub(m,h*.74,.03,0,h,seed);
        for(let k=0;k<4;k++){
          const r=.12+hash2(k,seed)*.32;
          slab(m,false,(k-1.5)*.66,-.16,.94,r,.13+r*.4,r*.85,k,seed+k,"#b99e77",29);
        }
      },undefined,{berth:h*1.5});
    }
  }
  function cornice(m,w,y,z){
    m.box(w,.15,.49,"#ab835c",0,y-.12,z);
    m.box(w+.24,.19,.64,"#f5ddb3",0,y+.28,z);
    const n=Math.ceil(w/.61);
    for(let i=0;i<n;i++)m.box(.27,.32,.51,"#e7c390",(i+.5-n*.5)*w/n,y,z+.06);
  }
  // Follow the engine's two-metre grid and diagonal, fading into the beach
  // at the edge of each patch and under the pavement of a street. Split into
  // independently streamed 20 m tiles.
  function groundCover(x,z,rx,rz,color,trim){
    const [r,g,b]=rgbOf(color),tile=20,n=tile/STEP;
    for(let u=-rx;u<rx;u+=tile)for(let v=-rz;v<rz;v+=tile){
      const draw=m=>{
        const k=m.n;
        m.room((n+1)**2,n*n*6);
        for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
          const dx=u+i*STEP,dz=v+j*STEP,px=x+dx,pz=z+dz;
          const edge=Math.hypot(dx/rx,dz/rz)+noise(px*.15,pz*.15)*.09;
          // It ends under the pavements: a mapped street runs on uncovered.
          const fade=Math.max(smooth(.69,1,edge),1-smooth(.4,1.6,malta.roadside(px,pz)));
          const grain=.95+noise(px*.31,pz*.31)*.07+.04*hash2(px,pz);
          // Down by the same amount for every metre, so that the edge is as straight as the street.
          const street=clamp((malta.roadside(px,pz)-1.7)*.02,-.2,.033);
          const y=groundH(px,pz)+Math.min(street,.033-.13*fade);
          m.v(i*STEP-tile/2,y,j*STEP-tile/2,lerp(r*grain,226,fade),lerp(g*grain,207,fade),lerp(b*grain,156,fade),trim);
          if(!i||!j)continue;
          const a=k+(j-1)*(n+1)+i-1;
          m.t(a,a+n+1,a+1);m.t(a+1,a+n+1,a+n+2);
        }
      };
      W3D.put(x+u+tile/2,z+v+tile/2,draw,draw,{y:0});
    }
  }
  // A wall pierced by a true round arch, open on both sides. With `ring` only
  // the moulding around the opening is drawn. y is the foot, `spring` the
  // height at which the curve begins and `rise` its height (a circle if left out).
  function archway(m,x,y,z,w,h,d,r,spring,{n=10,col="#e3bf8d",under,ring=0,rise=r,trim=3,ry=0}={}){
    const c=Math.cos(ry),s=Math.sin(ry),face=rgbOf(col),dim=rgbOf(under||col).map(v=>v*.8);
    const V=(u,v,k,rgb)=>m.v(x+c*u+s*k,y+v,z-s*u+c*k,...rgb,trim*8);
    const inner=[[-r,0]],outer=[[ring?-r-ring:-w/2,0]];
    for(let i=0;i<=n;i++){
      const a=Math.PI*(1-i/n),p=[r*Math.cos(a),spring+rise*Math.sin(a)];
      inner.push(p);
      outer.push(ring?[(r+ring)*Math.cos(a),spring+(rise+ring)*Math.sin(a)]:[i===0?-w/2:i===n?w/2:p[0],h]);
    }
    inner.push([r,0]);outer.push([ring?r+ring:w/2,0]);
    const N=inner.length;
    m.room(N*8+8,N*24+12);
    const strip=(A,B,za,zb,rgb)=>{
      for(let i=1;i<N;i++){
        const k=V(...A[i-1],za,rgb);V(...A[i],za,rgb);V(...B[i],zb,rgb);V(...B[i-1],zb,rgb);
        m.t(k,k+1,k+2);m.t(k,k+2,k+3);
      }
    };
    if(!ring){                                   // the piers reach up to the head of the wall
      for(const [k,q] of [[d/2,1],[-d/2,-1]])for(const e of [-1,1]){
        const a=V(e*r,spring,k,face);V(e*w/2,0,k,face);V(e*w/2,h,k,face);V(e*r,h,k,face);V(e*r,0,k,face);
        if(e*q>0){m.t(a+4,a+1,a);m.t(a,a+1,a+2);m.t(a,a+2,a+3);}
        else{m.t(a+4,a,a+1);m.t(a,a+2,a+1);m.t(a,a+3,a+2);}
      }
      const cut=(q)=>{for(let i=2;i<N-1;i++){
        const A=inner[i-1],B=inner[i],k=V(...A,q*d/2,face);V(...B,q*d/2,face);V(B[0],h,q*d/2,face);V(A[0],h,q*d/2,face);
        if(q>0){m.t(k,k+1,k+2);m.t(k,k+2,k+3);}else{m.t(k,k+2,k+1);m.t(k,k+3,k+2);}
      }};
      cut(1);cut(-1);
      const top=V(-w/2,h,-d/2,face);V(w/2,h,-d/2,face);V(w/2,h,d/2,face);V(-w/2,h,d/2,face);
      m.t(top,top+2,top+1);m.t(top,top+3,top+2);
      for(const e of [-1,1]){
        const k=V(e*w/2,0,-d/2,dim);V(e*w/2,0,d/2,dim);V(e*w/2,h,d/2,face);V(e*w/2,h,-d/2,face);
        if(e<0){m.t(k,k+1,k+2);m.t(k,k+2,k+3);}else{m.t(k,k+2,k+1);m.t(k,k+3,k+2);}
      }
    }else{
      strip(inner,outer,d/2,d/2,face);
      strip(outer,outer,d/2,-d/2,face);
    }
    strip(inner,inner,-d/2,d/2,dim);             // soffit and reveals
  }
  // A shaft with real flutes: a star-shaped section reads crisply in low sun.
  function fluted(m,x,y,z,r0,r1,h,n,col){
    const [r,g,b]=rgbOf(col),k=m.n,N=n*2;
    m.room(N*2,N*6);
    for(let i=0;i<N;i++){
      const a=i*TAU/N,e=i%2?.9:1,q=i%2?.84:1;
      m.v(x+Math.cos(a)*r0*e,y,z+Math.sin(a)*r0*e,r*q*.94,g*q*.94,b*q*.94,24);
      m.v(x+Math.cos(a)*r1*e,y+h,z+Math.sin(a)*r1*e,r*q,g*q,b*q,24);
    }
    for(let i=0;i<N;i++){const a=k+i*2,c=k+(i+1)%N*2;m.t(a,a+1,c);m.t(c,a+1,c+1);}
  }
  // A volute lying along z, with a spiral cut into both ends.
  function roll(m,x,y,z,r,len,n,col,cut,fine){
    const rgb=rgbOf(col),k=m.n;
    m.room(2*n+2,12*n);
    for(let i=0;i<n;i++)for(const e of [-.5,.5])m.v(x+r*Math.cos(i*TAU/n),y+r*Math.sin(i*TAU/n),z+e*len,...rgb,24);
    const a=m.v(x,y,z-len/2,...rgb,24),b=m.v(x,y,z+len/2,...rgb,24);
    for(let i=0;i<n;i++){
      const p=k+2*i,q=k+2*((i+1)%n);
      m.t(p,q,q+1);m.t(p,q+1,p+1);m.t(a,q,p);m.t(b,p+1,q+1);
    }
    if(!fine)return;
    const p=j=>[x+r*(.86-j*.075)*Math.cos(j*.95+1),y+r*(.86-j*.075)*Math.sin(j*.95+1),z+len/2+.01];
    for(let j=0;j<9;j++)m.beam(p(j),p(j+1),r*.055,cut);
  }
  // Palmette: ridged petals fanned from a foot. A free-standing antefix has
  // a solid leaf-shaped plate behind the petals, seen from both sides.
  function frond(m,x,y,z,w,h,petals,col,cut,plate=false){
    const c=rgbOf(col),e=rgbOf(cut),d=Math.min(w,h)*.13;
    if(plate){
      const k=m.n,pts=[[-.3,0],[.3,0],[.5,.38],[.36,.76],[0,1],[-.36,.76],[-.5,.38]];
      m.room(14,30);
      for(const q of [0,1])for(const [u,v] of pts)m.v(x+u*w,y+v*h,z-q*.12,c[0]*.93,c[1]*.93,c[2]*.93,24);
      for(let i=1;i<6;i++){m.t(k,k+i,k+i+1);m.t(k+7,k+8+i,k+7+i);}
      if(petals<2)return;
      z+=.015;
    }
    m.room(petals*5,petals*12);
    for(let i=0;i<petals;i++){
      const t=petals>1?i/(petals-1)*2-1:0,a=t*1.18,l=h*(1-.36*t*t)*(plate?.9:1),q=.62*w/petals+.03;
      const sx=Math.sin(a)*w*.5/h*1.12,cy=Math.cos(a),L=Math.hypot(sx,cy)||1,nx=cy/L,ny=-sx/L;
      const k=m.v(x+sx*l*.12,y+cy*l*.1,z,...e,24);
      m.v(x+sx*l*.62-nx*q,y+cy*l*.64-ny*q,z,...e,24);
      m.v(x+sx*l*.6,y+cy*l*.66,z+d,...c,24);
      m.v(x+sx*l*.62+nx*q,y+cy*l*.64+ny*q,z,...e,24);
      const tip=m.v(x+sx*l,y+cy*l,z,...c,24);
      m.t(k,k+2,k+1);m.t(k,k+3,k+2);m.t(k+1,k+2,tip);m.t(k+2,k+3,tip);
    }
  }
  // A flat outline [x, y] cut to a thickness: curved gables and shields.
  function extrude(m,pts,z,d,col,tag=24){
    const c=rgbOf(col),n=pts.length,k=m.n;
    const faces=THREE.ShapeUtils.triangulateShape(pts.map(([x,y])=>new THREE.Vector2(x,y)),[]);
    const wind=THREE.ShapeUtils.area(pts.map(([x,y])=>({x,y})))>0;
    m.room(n*2,faces.length*6+n*6);
    for(const e of [0,1])for(const [x,y] of pts)m.v(x,y,z-e*d,c[0]*(1-.1*e),c[1]*(1-.1*e),c[2]*(1-.1*e),tag);
    const t=(a,b,q)=>wind?m.t(a,b,q):m.t(a,q,b);
    for(let [a,b,q] of faces){
      const ccw=(pts[b][0]-pts[a][0])*(pts[q][1]-pts[a][1])-(pts[q][0]-pts[a][0])*(pts[b][1]-pts[a][1])>0;
      if(!ccw)[b,q]=[q,b];
      m.t(k+a,k+b,k+q);m.t(k+n+a,k+n+q,k+n+b);
    }
    for(let i=0;i<n;i++){const a=k+i,b=k+(i+1)%n;t(a,a+n,b);t(b,a+n,b+n);}
  }
  // One unbroken run of bedded limestone. `cols` lists points along the lip:
  // {x,z,nx,nz,top,bottom}, where n points out of the rock. Courses keep their
  // height and set-back along the whole cliff, because both come from the
  // height above the sea, and joints and hollows cut across them.
  function face(m,near,cols,{bed=1.5,out=1,lip=1.2,lean=.09,cap=5,wet=-99,cleft=1,tint=["#d8c59d","#cdb58c","#ddc9a3","#c8b088"]}={}){
    const high=Math.max(...cols.map(c=>c.top-c.bottom)),beds=Math.max(2,Math.round(high/bed));
    const rows=near?beds*2:beds,start=m.n,n=cols.length,rgb=tint.map(rgbOf);
    m.room(n*(rows+2),(n-1)*(rows+1)*6);
    for(const c of cols){
      const tall=c.top-c.bottom;
      for(let j=-1;j<=rows;j++){
        // Courses differ in thickness, some thin as slate, some massive.
        const e=near?j>>1:j,skew=e>0&&e<beds?(hash2(e,41)-.5)*.75:0;
        const t=j<0?0:(e+skew+(near&&j%2?.84:0))/beds;
        const y=c.top-tall*Math.min(1,t),wx=c.wx??c.x,wz=c.wz??c.z,abs=(c.wy??0)+y;
        const b=Math.floor((abs+.01)/bed),grain=noise(wx*.15+b*3.7,wz*.15-b*1.9)*(near?1:.5),joint=cleft*smooth(.3,.62,noise((wx+wz)*.33+5,(wx-wz)*.33+abs*.02)),big=noise(wx*.055,wz*.055+abs*.035);
        // Every second line of points is tucked in under the bed above.
        let o=out*(lip*(1-smooth(0,.16,t))+lean*tall*t+(hash2(b,7)-.5)*(near?.7:.5)+grain*.75+big*2.3-joint*.9*Math.min(1,t*6)-(near&&j%2?.3:0));
        if(j<0)o=-cap;
        const q=rgb[Math.floor(hash2(b,3)*4)%4],stain=.86+.14*Math.min(1,.55+noise(wx*(near?.5:.13),abs*.06))+.05*grain;
        const g=j<0?1:stain*(near&&j%2?.72:1)*(1-.1*t)*(abs<wet?.55:1)*(1-.2*joint),drop=j<0?.05:j===0?-.16+.2*grain:0;
        m.v(c.x+c.nx*o,y+drop,c.z+c.nz*o,Math.min(255,q[0]*g),Math.min(255,q[1]*g),Math.min(255,q[2]*g*(1-.05*big)),29);
      }
    }
    // Columns run to the right as seen from outside the rock.
    const w=rows+2;
    for(let i=1;i<n;i++)for(let j=0;j<=rows;j++){
      const a=start+(i-1)*w+j,b=start+i*w+j;
      m.t(a,a+1,b+1);m.t(a,b+1,b);
    }
  }
  // A weathered megalith: a rounded block with sagging shoulders, chipped
  // corners and pits. `laid` stones are softened at the bottom edge as well.
  function megalith(m,near,x,y,z,w,h,d,ry,seed,color,{laid=false,fine=1,tag=7}={}){
    const n=near?(fine>1?14:fine?10:8):6,rows=near?(laid?3:fine>1?9:fine?6:4):2;
    const c=Math.cos(ry),s=Math.sin(ry),rgb=rgbOf(color),start=m.n;
    const tilt=(hash2(seed,4)-.5)*.3,lean=(hash2(seed,8)-.5)*.09*h,taper=.78+.2*hash2(seed,6);
    m.room(n*(rows+1)+1,n*rows*6+n*3);
    for(let j=0;j<=rows;j++){
      const t=j/rows,e=laid?2*t-1:Math.max(0,(t-.62)/.38);
      const k=(laid?1-.13*e**4:(1-.3*e**2.4)*lerp(1,taper,t))*(j===rows?.93:1);
      for(let i=0;i<n;i++){
        const a=TAU*(i+.5*(j%2))/n,u=Math.cos(a),v=Math.sin(a);
        const q=(Math.abs(u)**4+Math.abs(v)**4)**-.25;
        const rough=hash2(seed*3+i,j*7+seed),pit=near&&rough>.86&&j<rows;
        const f=k*q*(1+.055*Math.sin(3*a+seed*1.7+t*4)+.05*Math.sin(5*a-seed+t*7)-(pit?.1:0)+(rough-.5)*.07);
        const X=u*f*w*.5+lean*t,Z=v*f*d*.5;
        const Y=h*(t-(j===rows?.05*rough:0))+tilt*X*t;
        const g=(pit?.7:.9+.17*hash2(seed+i,j+31))*(laid?1:.84+.17*Math.min(1,t*3))*(.96+.08*hash2(seed,2));
        m.v(x+X*c+Z*s,y+Y,z+Z*c-X*s,Math.min(255,rgb[0]*g),Math.min(255,rgb[1]*g),Math.min(255,rgb[2]*g*(1-.06*hash2(i,seed+j))),tag);
      }
    }
    for(let j=1;j<=rows;j++)for(let i=0;i<n;i++){
      // Alternate rows are turned half a step, so no edge runs up the stone.
      const o=j%2?0:1,A=start+(j-1)*n,B=start+j*n,i1=(i+1)%n;
      if(!o){m.t(A+i,B+i,A+i1);m.t(A+i1,B+i,B+i1);}
      else{m.t(A+i,B+i,B+i1);m.t(A+i,B+i1,A+i1);}
    }
    const top=m.v(x+lean*c,y+h*1.02,z-lean*s,...rgb,tag),K=start+rows*n;
    for(let i=0;i<n;i++)m.t(top,K+(i+1)%n,K+i);
  }
  return {slab,scrub,verge,cornice,groundCover,archway,fluted,roll,frond,extrude,megalith,face};
})();

const centralSights=(()=>{
  const buff="#d3ac79", pale="#efd6ac", stone="#e3bf8d", shade="#a7825f", iron="#3a4141", rail="#8f9794";
  const wood="#664032", bronze="#786047", dark="#342c29", sides=[-1,1];
  const key=(x,z)=>Math.round(10*x)*1000000+Math.round(10*z);
  const sites=new Map();
  function register(x,z,name){sites.set(key(x,z),name);}
  register(32890.1,23687.6,"mdinaduomo");
  register(42179.9,25565.5,"hypogeum");
  register(44090.7,29238.8,"dalam");
  register(36320,30204.1,"qim");
  register(35795.3,30307.2,"mnajdra");
  register(42610.8,25593.7,"tarxien");

  function prepare(f) {
    const name=sites.get(key(f.x0,f.z0));
    if (name && f.type<100) f.central=name;
    if (f.central==="mdinaduomo") f.parapet=-.2;   // the cornice slab lies on top of the walls
    return true;
  }
  // The regional elevation grid smooths both scarps at Dingli into a
  // single slope. Approximate a broken limestone lip over a clay bench.
  const lip=u=>12+5.1*Math.sin(.112*u)+2.9*Math.sin(.216*u+1.1)+
    22*Math.exp(-(((u-43)/13)**2))+14*Math.exp(-(((u+36)/11)**2));
  // Height of the cliff top before it breaks off. (u,v) is the frame of lip.
  const upland=(u,v,x,z)=>192.8-.044*v-.018*u+.56*noise(x*.117,z*.117);
  const terrace=13;                                   // width of a field below the cliff
  const cape=[37643,30945,-2.977],lookout=[37624,30892];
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
      // Steep under the walls and the bridge. Its two ends rise as grass
      // slopes, so anyone who drops in can walk out again.
      h-=ditch*smooth(1.2,2.4,Math.abs(u))*(1-smooth(21,36,Math.abs(u)))*
        smooth(1.4,3.6,v)*(1-smooth(23.4,25.4,v));
    }
    if(Math.abs(x-30562)<192 && Math.abs(z-27409)<192) {
      const a=x-30562,b=z-27409,u=.593*a+.805*b,v=.593*b-.805*a;
      const weight=(1-smooth(94,129,Math.abs(u)))*smooth(-26,-4,v)*(1-smooth(70,117,v));
      if(weight>0) {
        // The grid cannot fall as sharply as rock. It drops a little behind
        // the modelled face, measured square to the edge, so it never shows.
        const edge=lip(u),l=Math.hypot(1,(lip(u+1)-lip(u-1))/2),drop=smooth(-3.6,-1,(v-edge)/l);
        const ledge=upland(u,v,x,z);
        // The slope below is cut into fields, each a wall lower than the last.
        const w=(v-edge)/terrace,step=Math.floor(w);
        const bank=164-1.9*(w>.5?step+smooth(.02,.2,w-step):0)+1.1*noise(x*.05,z*.05);
        return lerp(h,lerp(ledge,bank,drop),weight);
      }
    }
    // Blue Grotto: a small level lookout high on the north side, and an inlet
    // that reaches in under the arch.
    if(Math.abs(x-37640)<70 && Math.abs(z-30950)<70){
      const [q,w]=turn(x-cape[0],z-cape[1],-cape[2]),a=-q;
      const [side,back]=turn(x-lookout[0],z-lookout[1],-cape[2]);
      h=lerp(40,h,smooth(3.4,9,Math.hypot(side,back)));
      // The ground drops away in front, so the foot of the arch stays in view.
      h=lerp(h,Math.min(h,40+1.4*Math.min(0,back+2.4)),1-smooth(13,24,Math.abs(side)));
      if(w>-14&&w<34)h=lerp(h,Math.min(h,-4),smooth(-21,-17,a)*(1-smooth(24,33,w)));
      return h;
    }
    // Mnajdra stands on a terrace cut into the slope above the sea.
    if(Math.abs(x-35825)<54 && Math.abs(z-30338)<54){
      const [u,v]=turn(x-35825,z-30338,.61);
      return lerp(84.4-.06*v-.02*u,h,smooth(21,35,Math.hypot(u*.86,v>0?v*.7:v)));
    }
    // Radar heights fall towards the reverse slope behind the cathedral.
    // Blend just the square and the museum forecourt onto their doorstep levels.
    if(Math.abs(x-32881)<50 && Math.abs(z-23712)<50)
      return lerp(200.6,h,smooth(24,50,Math.hypot(x-32881,z-23712)));
    if(Math.abs(x-44102)<29 && Math.abs(z-29253)<29)
      return lerp(26.4,h,smooth(14,29,Math.hypot(x-44102,z-29253)));
    return h;
  }
  function roof(f,base) {
    if(f.central==="hypogeum") return groundH(42181,25575)+8.48;
    if(f.central==="mdinaduomo") return groundH(32893,23712)+23.6;
    if(f.central==="dalam") return base+5.7;
  }
  function draw(f,m,near,base,top) {
    if(!f.central) return false;
    const prev=[m.x+m.ox,m.y,m.z+m.oz,m.ry];
    let replace=false;
    if(f.central==="mdinaduomo"){
      m.at(32893.1,top-23.6,23711.65,Math.atan2(-32.5,6));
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
  function place(x,z,ry,model,y=groundH(x,z),afloat){
    W3D.put(x,z,m=>model(m,true),m=>model(m,false),{ry,y,afloat});
  }
  function at(x,z,ry,u,v){
    const [dx,dz]=turn(u,v,ry);
    return [x+dx,z+dz];
  }
  // A slab, `v` in front of the middle, that rises from the height a at its left end to b at its right.
  function incline(m,w,d,a,b,v,col){
    const k=m.n,rgb=rgbOf(col);
    m.room(8,30);
    for(const low of [0,1])for(const [x,z,h] of [[-1,1,a],[1,1,b],[1,-1,b],[-1,-1,a]])m.v(x*w*.5,h-low,v+z*d*.5,...rgb,24);
    m.t(k,k+1,k+2);m.t(k,k+2,k+3);
    for(let i=0;i<4;i++){const j=(i+1)%4;m.t(k+4+i,k+4+j,k+j);m.t(k+4+i,k+j,k+i);}
  }
  // A platform as steep as the drawn surface `h(x, z)` it belongs to.
  function slope(x,z,w,d,ry,h){
    const [a,b]=turn(w*.5,0,ry),[c,e]=turn(0,d*.5,ry);
    W3D.ramp(x,z,w,d,ry,h(x,z),(h(x+a,z+b)-h(x-a,z-b))/w,(h(x+c,z+e)-h(x-c,z-e))/d);
  }
  function disc(m,x,y,z,r,color,n=18) {
    m.room(n+2,n*3);
    const c=m.v(x,y,z,...rgbOf(color));
    for(let i=0;i<=n;i++){
      const a=TAU*i/n,j=m.v(x+r*Math.cos(a),y+r*Math.sin(a),z,...rgbOf(color));
      if(i) m.t(c,j-1,j);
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
  // Vilhena's gate of 1724, measured off a square-on photograph: a tall
  // narrow frontispiece with banded pilasters and a curved gable, standing
  // above plain curtain walls that drop into the ditch.
  const ditch=7.3;
  function gate(m,near){
    const {archway,extrude,roll,frond}=maltaStone, D=ditch+1.4;
    // Battered flank walls stand in front of the mapped town blocks.
    for(const s of sides){
      const angle=-.12*s;
      for(let k=0;k<4;k++){
        const x=(9.4+k*7.23)*s,z=1.4+k*.87;
        m.box(7.43,D+6.6,5.4,"#dcb27a",x,-D,z,{ry:angle,tz:.62,trim:1});
        m.box(7.42,.5,3.75,pale,x,6.6,z,{ry:angle,trim:3});
        if(!near)continue;
        // One blind opening on each side and dark weep holes low down.
        const on=(u,y,w,h,d,col)=>{               // a block set into the battered face
          const [a,b]=turn(u,2.7-(y+h/2+D)*.067,angle);
          m.box(w,h,d,col,x+a,y,z+b,{ry:angle,trim:3});
        };
        if(k===1){
          on(0,3.8,3.7,.3,.36,"#c39a63");
          for(const t of sides)for(let i=0;i<5;i++)on(t*1.5,.1+i*.74,i%2?.42:.56,.7,.26,"#d2a870");
        }
        for(let i=-1;i<=1;i++)on(i*2.3,-3.4,.16,.34,.16,dark);
      }
    }
    // Body and passage. The opening has a low segmental head under a deep
    // round-arched recess that holds the carved trophy of arms.
    const front=2.4;
    for(const s of sides){
      m.box(4.1,D+8.4,front+3.6,stone,s*4.15,-D,(front-3.6)/2,{trim:1});
      m.box(4.6,1.1,.4,buff,s*4,-D+2,front+.1,{trim:3});
    }
    m.box(4.2,D+.2,front+3.4,buff,0,-D-.2,(front-3.6)/2-.1,{trim:1});
    archway(m,0,0,-.95,4.2,8.4,4.9,1.55,2.55,{rise:.5,n:near?8:4,col:stone,trim:1});
    archway(m,0,0,front-.42,4.2,8.4,.84,1.86,3.5,{n:near?16:8,col:stone,trim:1});
    archway(m,0,0,front+.12,4.4,8.4,.26,1.86,3.5,{n:near?16:8,col:pale,ring:.34});
    if(near)archway(m,0,0,front+.07,4.4,8.4,.16,2.2,3.5,{n:16,col:buff,ring:.24});
    for(const s of sides)m.box(.7,.26,1,pale,s*2.05,3.4,front-.36);
    const T=front-.85;                            // face of the tympanum
    extrude(m,[[-.62,5.05],[-.68,4.2],[-.4,3.55],[0,3.3],[.4,3.55],[.68,4.2],[.62,5.05],[0,4.9]],T+.3,.3,pale);
    extrude(m,[[-.44,4.86],[-.5,4.2],[-.28,3.75],[0,3.56],[.28,3.75],[.5,4.2],[.44,4.86],[0,4.74]],T+.36,.1,stone);
    m.box(.86,.2,.3,pale,0,5.02,T+.18);
    if(near){
      for(let j=-2;j<=2;j++)m.blob(.09,.1,.09,stone,j*.19,5.26,T+.2,{rough:0});
      for(const s of sides){
        // Flags, pikes, cannon and drums piled either side of the arms.
        for(let j=0;j<5;j++){
          const a=.42+j*.27, p=t=>[s*(.3+t*Math.sin(a)),3.6+t*Math.cos(a)*.92,T+.14];
          m.beam(p(.1),p(1.56-j*.05),.035,pale);
          frond(m,...p(1.0-j*.02),.42,.5,3,pale,shade);
        }
        m.blob(.34,.3,.2,stone,s*.92,3.5,T+.14,{rough:.2});
        m.blob(.24,.24,.18,pale,s*1.36,3.42,T+.14,{rough:.2});
        m.beam([s*.5,3.36,T+.2],[s*1.62,3.62,T+.2],.09,stone);
        // Small lions sit on the imposts.
        m.blob(.17,.24,.2,pale,s*2.05,3.86,front+.12);
        m.blob(.13,.14,.14,stone,s*2.05,4.16,front+.24);
      }
      // Dressed joints in the recess wall and the inscribed tablet.
      m.box(3.1,1.02,.14,pale,0,6.42,front+.04,{trim:3});
      m.box(2.8,.76,.08,"#e6cb9c",0,6.55,front+.1,{trim:3});
      for(let j=0;j<3;j++)m.pane(2.4-j*.3,.05,"#a08058",0,6.7+j*.19,front+.15);
    }
    for(const s of sides)for(const [u,w] of [[3.2,1.25],[5.28,1.4]]){
      const x=u*s, rows=near?13:0;
      m.box(w*.8,8.1,.42,buff,x,0,front+.1,{trim:3});
      m.box(w+.24,.55,.8,pale,x,-.05,front+.16,{trim:3});
      for(let j=0;j<rows;j++)m.box(w,.36,.66,j%2?stone:pale,x,.6+j*.565,front+.14,{trim:3});
      if(!near)for(let j=0;j<4;j++)m.box(w,1.1,.6,pale,x,.6+j*1.85,front+.12);
      m.box(w+.16,.3,.78,pale,x,7.95,front+.14,{trim:3});
    }
    // Main entablature, breaking forward over each pair of pilasters.
    m.box(12.5,.62,6.3,buff,0,8.25,(front-3.6)/2+.15,{trim:3});
    for(const s of sides)m.box(3.7,.62,1,buff,s*4.25,8.25,front+.2,{trim:3});
    m.box(13,.3,6.8,pale,0,8.87,(front-3.6)/2+.25,{trim:3});
    for(const s of sides)m.box(4.2,.3,1.2,pale,s*4.25,8.87,front+.35,{trim:3});
    m.box(13.3,.16,7.1,stone,0,9.17,(front-3.6)/2+.3,{trim:3});
    if(near)for(let j=-14;j<=14;j++)m.box(.24,.2,.26,pale,j*.44,8.64,front+.42);
    // Attic with a single square window and a sweeping ogee gable.
    m.box(11.2,2.7,5,stone,0,9.3,-.5,{trim:1});
    m.box(1.35,2,.24,pale,0,9.35,2.02);
    m.pane(.92,1.7,"#553a2c",0,9.4,2.16,{trim:2});
    for(const s of sides){
      m.box(1.1,2.6,.3,buff,s*5,9.3,2.05,{trim:3});
      if(near)for(let j=0;j<4;j++)m.box(1.25,.38,.46,pale,s*5,9.42+j*.62,2.06,{trim:3});
      m.box(.5,2.6,.2,pale,s*3,9.3,2.02,{trim:3});
    }
    m.box(11.7,.26,5.5,pale,0,11.95,-.45,{trim:3});
    m.box(12,.18,5.8,stone,0,12.21,-.42,{trim:3});
    const sweep=[];
    for(let j=0;j<=(near?8:4);j++){               // quarter curves rising to the middle block
      const t=j/(near?8:4);
      sweep.push([4.3-2.9*Math.sin(t*Math.PI/2),12.95+1.75*(1-Math.cos(t*Math.PI/2))]);
    }
    const outline=[[5.4,12.39],[5.5,13],[5,13.35],...sweep,[1.4,15.3]];
    extrude(m,[...outline,...outline.slice().reverse().map(([x,y])=>[-x,y])],1.9,1.5,stone);
    for(const s of sides){
      for(let j=1;j<sweep.length;j++){
        const [a,b]=sweep[j-1],[c,d]=sweep[j];
        m.beam([s*a,b,1.35],[s*c,d,1.35],.16,pale);
      }
      roll(m,s*4.75,13.1,1.3,.82,1.5,near?14:8,pale,shade,near);
      extrude(m,[[-.45,.55],[-.5,-.1],[0,-.65],[.5,-.1],[.45,.55]].map(([u,v])=>[s*4.75+u,13.15+v]),2.2,.2,pale);
      if(near)m.box(.7,.14,.2,stone,s*4.75,13.75,2.12);
    }
    m.box(3.1,.24,2,pale,0,15.3,1.1,{trim:3});
    m.box(1,.5,1,stone,0,15.54,1.1,{trim:3});
    m.cyl(.06,.04,6.4,6,"#d9d6cc",0,16,1.1);
    for(const s of sides)m.box(.85,1.05,.03,s<0?"#f3efe4":"#b3262f",.92+s*.42,21.2,1.1);
  }
  // Seated lion holding a shield, as on the pillars at the outer end.
  function lion(m,near){
    m.box(1.15,1.5,2,stone,0,-.3,0,{trim:1});
    m.box(1.4,.2,2.3,pale,0,1.2,0,{trim:3});
    m.box(1,.18,1.7,buff,0,1.4,-.1,{trim:3});
    const B=(x,y,z,r,l,d,c=pale,k=.05)=>m.blob(r,l,d,c,x,y+1.58,z,{rough:k});
    B(0,.4,-.5,.37,.42,.48);                         // haunches
    B(0,.76,-.14,.32,.46,.4);
    B(0,1.12,.12,.33,.44,.34);                       // chest
    B(0,1.5,.12,.4,.46,.36,stone,.22);               // mane
    B(0,1.6,.36,.23,.27,.24,pale,.02);               // brow
    B(0,1.47,.6,.15,.13,.19,pale,.02);               // muzzle
    if(near){
      B(0,1.33,.56,.12,.07,.15,buff);
      B(0,1.57,.74,.075,.05,.05,buff,0);
      m.beam([-.1,2.97,.74],[.1,2.97,.74],.014,shade);
      for(const s of sides){
        B(s*.2,1.86,.3,.075,.09,.05,pale);
        B(s*.105,1.655,.555,.034,.022,.02,shade,0);
        m.beam([s*.03,3.31,.6],[s*.18,3.29,.53],.026,pale);
        // Curled locks run from the brow down to the shoulders.
        for(let j=0;j<4;j++)for(let k=0;k<2;k++)
          B(s*(.27+.09*k-.02*j),1.78-j*.21,.27-.17*k-.02*j,.115,.16,.11,(j+k)%2?stone:buff,.18);
        B(s*.33,.24,-.42,.17,.3,.36);
        B(s*.36,.08,-.02,.13,.1,.3);
      }
      B(0,1.95,.2,.17,.12,.17,stone,.2);
      m.beam([.05,1.62,-.95],[.42,1.75,-1.15],.05,stone);
    }
    for(const s of sides)m.beam([s*.25,2.75,.35],[s*.2,2.5,.86],.1,pale);
    maltaStone.extrude(m,[[-.38,.95],[-.42,.35],[-.22,-.1],[0,-.25],[.22,-.1],[.42,.35],[.38,.95],[0,1.05]].map(([u,v])=>[u,v+1.7]),1.02,.16,stone);
  }
  // The three steps along the front of the cathedral, for the drawing and for the walker.
  const duomoSteps=[0,1,2].map(j=>({w:29.5-j*.63,d:2.75-j*.64,z:1.44-j*.32,top:.155+j*.15}));
  // Gafà's front, measured off a square-on photograph and scaled to the
  // mapped 33 m width: two orders of flat paired pilasters, a wide pediment
  // and belfries that end in flared, stepped caps.
  function cathedral(m,near){
    const {archway,extrude,roll,frond}=maltaStone;
    const wall="#e6c08a", trimmed="#f0d5a4", worn="#c89f69", glass="#4b5149";
    const at0=[m.x+m.ox,m.y,m.z+m.oz,m.ry];
    m.box(32.98,41.4,42.8,wall,0,-18,-21.4,{trim:1});
    m.box(26.7,37.14,15.1,wall,2.9,-18,-48.56,{trim:1});
    m.box(17.4,24,.5,wall,0,-.6,.2,{trim:1});        // the middle bay stands forward
    for(const {w,d,z,top} of duomoSteps)m.box(w,.155,d,pale,0,top-.155,z,{trim:3});
    // An entablature: architrave, plain frieze and a deep cornice that
    // breaks forward over the pilasters.
    function band(y,h){
      for(const [w,z,d] of [[33.2,-21.3,43.1],[17.7,.25,.75]]){
        m.box(w,h*.26,d,trimmed,0,y,z,{trim:3});
        m.box(w-.1,h*.34,d-.1,wall,0,y+h*.26,z,{trim:3});
        m.box(w+.7,h*.12,d+.7,worn,0,y+h*.6,z,{trim:3});
        m.box(w+1.3,h*.16,d+1.3,trimmed,0,y+h*.72,z,{trim:3});
        m.box(w+1.6,h*.12,d+1.6,"#d9b988",0,y+h*.88,z,{trim:3});
      }
      for(const s of sides)for(const [u,w] of [[6.2,3.3],[14.95,2.5]]){
        const z=u<9?.4:.05;
        m.box(w,h*.6,1,trimmed,s*u,y,z,{trim:3});
        m.box(w+.9,h*.28,1.7,trimmed,s*u,y+h*.72,z+.12,{trim:3});
      }
      if(near)for(let i=-27;i<=27;i++)m.box(.3,.2,.4,trimmed,i*.6,y+h*.5,Math.abs(i)<15?.78:.4);
    }
    // Flat pilaster with a moulded base and a leafy capital between volutes.
    function pilaster(x,y,z,h,w){
      m.box(w+.3,.42,.5,trimmed,x,y,z+.06,{trim:3});
      m.box(w+.16,.22,.42,worn,x,y+.42,z+.05,{trim:3});
      m.box(w,h-1.9,.34,trimmed,x,y+.64,z,{trim:3});
      m.box(w+.06,1.05,.4,worn,x,y+h-1.3,z,{trim:3});
      m.box(w+.36,.2,.66,trimmed,x,y+h-.22,z+.06,{trim:3});
      if(!near)return;
      for(const e of sides)roll(m,x+e*w*.46,y+h-.42,z+.16,.2,.36,8,trimmed,shade,true);
      for(let k=-1;k<=1;k++){
        frond(m,x+k*w*.33,y+h-1.28,z+.21,w*.42,.56,3,trimmed,shade);
        frond(m,x+k*w*.3,y+h-.86,z+.23,w*.36,.46,3,trimmed,shade);
      }
    }
    for(const s of sides)for(const [y,h] of [[.4,10.6],[14,8.4]]){
      for(const u of [5.3,7.1])pilaster(s*u,y,.52,h,1.12);
      pilaster(s*15.25,y,.12,h,1.2);
      for(const u of [8.55,13.95])m.box(.8,h,.2,trimmed,s*u,y,.02,{trim:3});
    }
    band(11,2.4);
    band(22.3,1.5);
    // Worn lime and felt between the cornices, behind the towers.
    m.floor(32.4,42.2,"#b7aa92",0,23.82,-21.5,{trim:1.5});
    // Segmental pediment: a shallow bow over a flat bracket course.
    function bow(x,y,z,w,h,d){
      m.box(w,.24,d,trimmed,x,y,z,{trim:3});
      const n=near?9:5,p=i=>{const t=i/n*2-1;return [x+t*w*.5,y+.24+h*(1-t*t),z+d*.32];};
      for(let i=0;i<n;i++)m.beam(p(i),p(i+1),.15,trimmed);
      const rim=[];for(let i=0;i<=n;i++){const q=p(i);rim.push([q[0],q[1]]);}
      extrude(m,rim,z+d*.22,d*.5,worn);
    }
    // Three doors. The middle one has a carved case and the arms above.
    for(let j=-1;j<=1;j++){
      const x=j*11.4,w=j?2.15:2.5,h=j?4.5:5.4,z=j?.05:.5;
      for(const s of sides){
        m.box(j?.42:.95,h+.3,j?.3:.6,trimmed,x+s*(w/2+(j?.2:.75)),.42,z+.1,{trim:3});
        if(!j)m.box(.4,h+.1,.3,"#5a463a",s*(w/2+.12),.42,z+.12,{trim:2});
      }
      m.box(w+(j?.9:2.6),.5,j?.4:.75,trimmed,x,h+.6,z+.12,{trim:3});
      m.pane(w,h+.2,"#4a2f27",x,.42,z+.06);
      if(near)for(const s of sides)for(let k=0;k<4;k++){
        m.box(w*.36,h*.2,.06,"#5c3c30",x+s*w*.24,.6+k*h*.25,z+.07,{trim:2});
        m.box(w*.24,h*.13,.05,"#4b3028",x+s*w*.24,.6+h*.035+k*h*.25,z+.11,{trim:2});
      }
      bow(x,h+(j?1:1.5),z+.4,j?4.5:6.1,j?.95:1.35,j?.95:1.25);
      if(near&&j){m.blob(.34,.2,.14,trimmed,x,h+1.5,z+.75);for(const s of sides)frond(m,x+s*.75,h+1.25,z+.68,.7,.5,5,trimmed,shade);}
      if(near&&!j)for(const s of sides)for(const y of [2,4])m.blob(.08,.08,.07,"#b08b55",s*.3,y,z+.2);
    }
    // Oval medallion, crown and two small shields in the middle of the front.
    const oval=(x,y,z,a,b,col)=>{const pts=[];for(let i=0;i<(near?20:10);i++){const t=i*TAU/(near?20:10);pts.push([x+a*Math.cos(t),y+b*Math.sin(t)]);}extrude(m,pts,z,.2,col);};
    oval(0,10.1,.78,1.02,1.25,trimmed);oval(0,10.1,.86,.78,1,worn);oval(0,10.1,.92,.52,.74,trimmed);
    if(near){
      frond(m,0,11.25,.8,1.1,.6,5,trimmed,shade);
      for(const s of sides){
        oval(s*2.15,9.55,.72,.42,.55,trimmed);oval(s*2.15,9.55,.78,.28,.4,worn);
      }
    }
    // The great window under its own bowed pediment.
    m.pane(2.4,3.9,glass,0,14.5,.5,{trim:5});
    disc(m,0,18.4,.5,1.2,glass);
    archway(m,0,14.5,.62,3.6,5.4,.42,1.22,3.9,{n:near?16:8,col:trimmed,ring:.34});
    for(const s of sides){
      m.box(.5,5.9,.5,trimmed,s*1.95,14.2,.6,{trim:3});
      m.box(.42,1.1,.62,worn,s*2.5,19.1,.6,{trim:3});
      m.box(.36,6,.3,trimmed,s*2.5,14.2,.5,{trim:3});
    }
    m.box(5.6,.5,.8,trimmed,0,20.1,.6,{trim:3});
    if(near)for(let i=-2;i<=2;i++)frond(m,i*.62,20.12,1.02,.6,.44,3,trimmed,shade);
    bow(0,20.6,.75,6.2,1.15,1.05);
    m.box(4.6,.3,.9,trimmed,0,14.1,.6,{trim:3});
    m.box(.12,5,.1,"#c9b690",0,14.5,.56);
    for(let j=0;j<4;j++)m.box(2.4,.1,.1,"#c9b690",0,15.45+j*.98,.56);
    if(near)for(const s of sides)m.box(.045,4.7,.06,"#c9b690",s*.6,14.5,.55);
    // Pediment with returned corners and an archbishop's double cross.
    m.box(16.6,.3,1.7,trimmed,0,23.75,.3,{trim:3});
    m.roof(2.2,4.3,16.9,wall,0,24,-.5,{ry:Math.PI/2,trim:3});
    for(const s of sides){
      m.beam([0,28.45,.85],[s*8.7,24.1,.85],.3,trimmed);
      m.beam([0,28.85,1.05],[s*8.95,24.35,1.05],.14,worn);
      m.beam([0,27,.72],[s*5,24.4,.72],.13,trimmed);
      m.beam([s*4.35,25.9,1.05],[s*8.7,23.95,1.05],.3,trimmed);
    }
    m.box(1.5,.6,1.2,trimmed,0,28.7,.4,{trim:3});
    m.blob(.26,.34,.26,iron,0,29.5,.4,{rough:0});
    m.cyl(.075,.05,2.5,6,iron,0,29.6,.4);
    m.box(1.6,.1,.1,iron,0,30.7,.4);m.box(1.1,.1,.1,iron,0,31.3,.4);

    for(const s of sides){
      // Dials, one for the hour and one for the calendar.
      const x=11.3*s;
      m.at(...at0);
      const ring=(r,z,col)=>{const pts=[];for(let i=0;i<(near?28:14);i++)pts.push([x+r*Math.cos(i*TAU/(near?28:14)),20.55+r*Math.sin(i*TAU/(near?28:14))]);extrude(m,pts,z,.24,col);};
      ring(1.5,.34,trimmed);ring(1.36,.4,"#c6bfae");ring(1.02,.43,"#dcd7c9");
      if(near)for(let i=0;i<12;i++){
        const a=i*TAU/12,q=R=>[x+R*Math.sin(a),20.55+R*Math.cos(a),.45];
        m.beam(q(1.08),q(1.3),i%3?.03:.055,"#4a4a46");
      }
      m.beam([x,20.55,.48],[x+.92,20.6,.48],.045,"#3f423f");
      m.beam([x,20.55,.5],[x+.55,20.42,.5],.06,"#3f423f");
      m.blob(.12,.12,.06,"#3f423f",x,20.55,.48,{rough:0});

      // Belfry: arched on four sides, coupled piers at the corners.
      const cx=11.3*s, z=-4.2, w=8.6;
      for(let q=0;q<4;q++){
        if(!near&&q===2)continue;
        const ry=q*Math.PI/2,[dx,dz]=turn(cx,z,at0[3]);
        m.at(at0[0]+dx,at0[1],at0[2]+dz,at0[3]+ry);
        archway(m,0,23.6,w/2-.75,w-1.5,5.6,.9,1.08,3.9,{n:near?12:6,col:wall,trim:1});
        archway(m,0,23.6,w/2-.24,4,5.6,.2,1.1,3.9,{n:near?12:6,col:trimmed,ring:.4});
        // The cornice arches over the opening.
        const hump=i=>{const a=Math.PI*(1-i/8);return [1.75*Math.cos(a),28.05+1.35*Math.sin(a),w/2-.1];};
        for(let i=0;i<8;i++)m.beam(hump(i),hump(i+1),.2,trimmed);
        for(const e of sides){
          m.box(w/2-2.9,.55,1.15,trimmed,e*(w/4+.75),28.1,w/2-.35,{trim:3});
          m.box(1.25,5,1.25,wall,e*(w/2-.62),23.6,w/2-.62,{trim:3});
          m.box(1.5,.9,1.5,trimmed,e*(w/2-.62),24.3,w/2-.62,{trim:3});
          if(near){
            for(const t of sides)roll(m,e*(w/2-.62)+t*.6,24.95,w/2-.1,.24,.4,8,trimmed,shade,true);
            frond(m,e*(w/2-.62),24.3,w/2+.14,.9,.75,5,trimmed,shade);
            for(let k=0;k<3;k++)m.cyl(.09,.07,.62,6,trimmed,e*(.18+k*.32),23.75,w/2-.55);
          }
          m.box(2,.3,2,worn,e*(w/2-.62),28.05,w/2-.62,{trim:3});
          m.box(2.3,.34,2.3,trimmed,e*(w/2-.62),28.35,w/2-.62,{trim:3});
          // A stone flame burns above every pier.
          if(e>0){
            m.box(1.05,1,1.05,wall,w/2-.62,28.7,w/2-.62,{trim:3});
            m.box(1.25,.16,1.25,trimmed,w/2-.62,29.7,w/2-.62,{trim:3});
            m.cyl(.22,.42,.55,8,trimmed,w/2-.62,29.86,w/2-.62);
            m.cyl(.44,.05,1.05,7,"#d9b988",w/2-.62,30.4,w/2-.62);
          }
        }
        m.box(2.2,.16,.4,trimmed,0,24.4,w/2-.55,{trim:3});
        // Concave steps draw the cap in to a small crowned lantern.
        if(near&&q!==2)for(const e of sides){
          roll(m,e*1.35,33.1,1.35,.42,.3,10,trimmed,shade,true);
          roll(m,e*.95,33.75,1.05,.26,.3,8,trimmed,shade,true);
        }
        if(near&&q!==2){extrude(m,[[-.42,33.9],[-.5,33.2],[0,32.6],[.5,33.2],[.42,33.9]],1.5,.4,trimmed);frond(m,0,33.95,1.35,.9,.5,5,trimmed,shade);}
      }
      m.at(...at0);
      m.box(w-1.4,.5,w-1.4,wall,cx,28.7,z,{trim:3});
      const cap=[[3,29.1],[3,29.7],[2.55,29.9],[2.2,30.4],[2,31],[2,31.5],[2.35,31.75],[2.5,32.05],[2.5,32.25],[1.75,32.35],[1.5,32.9],[1,33.9],[.74,34.6],[.74,34.9],[.98,35.05],[.98,35.3],[.5,35.5],[.1,35.7]];
      // Square with cut corners, so the light breaks across eight faces.
      const start=m.n,plan=[[-1,.62],[-.62,1],[.62,1],[1,.62],[1,-.62],[.62,-1],[-.62,-1],[-1,-.62]];
      m.room(cap.length*8,cap.length*48);
      for(const [q,y] of cap){
        const c=rgbOf(y===31.75||y===32.05||y===35.05?worn:y>32.3&&y<34.7?wall:trimmed);
        for(const [u,v] of plan)m.v(cx+u*q,y,z+v*q,...c,24);
      }
      for(let j=1;j<cap.length;j++)for(let i=0;i<8;i++){
        const a=start+(j-1)*8+i,b=start+(j-1)*8+(i+1)%8;
        m.t(a,b,b+8);m.t(a,b+8,a+8);
      }
      m.blob(.24,.28,.24,iron,cx,35.85,z,{rough:0});
      m.cyl(.05,.03,2.6,5,iron,cx,36,z);
      m.beam([cx-.8,36.9,z],[cx+.85,37.25,z],.05,"#5e6a58");
      m.beam([cx+.45,37,z],[cx+1,37.3,z],.12,"#5e6a58");
      // Bells hang well inside the arches.
      m.cyl(.95,.62,.5,near?14:7,"#4d5f52",cx,25.1,z+2.2);
      m.cyl(.62,.44,.95,near?14:7,"#5b6e5f",cx,25.6,z+2.2);
      m.blob(.44,.3,.44,"#4d5f52",cx,26.55,z+2.2,{rough:0});
      m.beam([cx-1.4,27,z+2.2],[cx+1.4,27,z+2.2],.1,dark);
      m.box(5.6,.4,5.6,"#8f7650",cx,23.4,z);

      // The flank along the lane: pilasters, lunettes and oval lights.
      const [fx,fz]=turn(s*16.49,-21.4,at0[3]);
      m.at(at0[0]+fx,at0[1],at0[2]+fz,at0[3]+s*Math.PI/2);
      for(const u of [-19.6,-9.8,-2.2,8.2,18.6]){
        m.box(1.2,10.4,.3,trimmed,u,.6,.06,{trim:3});
        m.box(1.45,.9,.5,trimmed,u,10.1,.08,{trim:3});
        m.box(1.2,8.2,.24,trimmed,u,13.9,.04,{trim:3});
      }
      for(const u of [-14.6,-6,3,13.4]){
        m.pane(2.4,1.6,dark,u,15.9,.06);
        disc(m,u,17.5,.06,1.2,dark);
        if(near)archway(m,u,15.9,.06,3,3.4,.3,1.22,1.6,{n:10,col:trimmed,ring:.26});
        m.pane(1.1,.6,dark,u,7.6,.06);
      }
      m.at(...at0);
    }
    // Drum and red dome over the crossing.
    const n=near?32:16;
    m.cyl(10.19,10.19,5.51,n,wall,0,23.3,-32);
    m.cyl(10.7,10.7,.4,n,trimmed,0,28.5,-32);
    for(let i=0;i<8;i++){
      const a=(i+.5)*TAU/8,x=10.2*Math.sin(a),z=-32+10.2*Math.cos(a);
      m.box(1.9,3.2,.3,trimmed,x,24.4,z,{ry:a});
      m.box(1.3,2.6,.36,glass,x,24.7,z,{ry:a});
    }
    for(let i=0;i<7;i++){
      const a=i*.2,b=a+.2;
      m.cyl(10.42*Math.cos(a),10.42*Math.cos(b),11*(Math.sin(b)-Math.sin(a)),n,"#97543f",0,28.84+11*Math.sin(a),-32,{cap:false});
      if(near) for(let j=0;j<8;j++){
        const u=j*TAU/8,p=t=>[10.45*Math.cos(t)*Math.sin(u),28.84+11*Math.sin(t),10.45*Math.cos(t)*Math.cos(u)-32];
        m.beam(p(a),p(b),.16,pale);
      }
    }
    m.cyl(2.2,1.94,3.2,12,trimmed,0,39.56,-32);
    for(let i=0;i<8;i++){const a=i*TAU/8;m.box(.7,2.1,.2,glass,2*Math.sin(a),40,-32+2*Math.cos(a),{ry:a});}
    m.cyl(2.35,2.35,.3,12,trimmed,0,42.7,-32);
    m.cyl(2.23,.3,1.94,12,"#97543f",0,43,-32);
    cross(m,0,44.7,-32,2.68);
  }
  // One of the two old field guns that guard the cathedral steps.
  function cannon(m,near){                            // the barrel lies along +x
    for(const s of sides){
      m.box(2.1,.5,.16,"#6b4d3a",-.15,.3,s*.36,{trim:2,tx:.8});
      for(const x of [-.85,.6])maltaStone.roll(m,x,.32,s*.52,.32,.14,near?12:7,"#5a4232","#2f231c",false);
    }
    for(const x of [-.85,.6])m.beam([x,.32,-.5],[x,.32,.5],.07,"#5a4232");
    const p=t=>[-1.1+t,.92+t*.12,0];
    m.beam(p(0),p(1.2),.25,"#4b504c");
    m.beam(p(1.2),p(2.9),.19,"#525753");
    m.beam(p(2.7),p(2.92),.24,"#4b504c");
    m.blob(.16,.16,.16,"#4b504c",-1.25,.9,0,{rough:0});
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
    // The old stone porch over the stair: a temple front of banded piers.
    const honey="#dcb27c",light="#ecca98",x=1.5,E=maltaStone.extrude;
    m.box(3,4.9,4.4,honey,x,-.4,-.6,{trim:1});
    m.box(3.5,.6,.62,"#b98f5f",x,-.42,1.7,{trim:3});
    for(const s of sides){
      for(let k=0;k<9;k++)m.box(.62,.42,.5,k%2?honey:light,x+s*1.28,.18+k*.45,1.72,{trim:3});
      m.box(.5,4.05,.38,"#a67d50",x+s*1.28,.16,1.7);
      m.box(.2,3,.24,light,x+s*.72,.05,1.7,{trim:3});
      E(m,[[-.16,0],[.16,0],[.19,.34],[.09,.72],[0,.86],[-.09,.72],[-.19,.34]].map(([a,b])=>[x+s*1.52+a,5.02+b]),1.85,.3,light);
    }
    m.box(1.64,.24,.28,light,x,2.95,1.7,{trim:3});
    m.pane(1.24,2.92,"#241d19",x,.03,1.615);
    m.box(1.3,.1,.9,"#a89572",x,-.04,1.9,{trim:3});
    // Scrolled ironwork lights the stair, under the Latin inscription.
    m.pane(1.44,.66,"#332a24",x,3.24,1.63);
    if(near)for(const s of sides)for(const [a,b] of [[.3,.19],[.52,.12]])for(let k=0;k<9;k++){
      const q=t=>[x+s*(a+b*Math.cos(t*TAU/9)),3.57+b*1.25*Math.sin(t*TAU/9),1.66];
      m.beam(q(k),q(k+1),.016,"#7e766c");
    }
    m.box(1.94,.5,.12,light,x,3.98,1.7,{trim:3});
    for(const [y,w,t] of [[4.5,3.3,.14],[4.64,3.56,.12],[4.76,3.8,.14]])m.box(w,t,w+1.4,light,x,y,-.6+(3.3-w)*.02,{trim:3});
    E(m,[[x-1.86,4.9],[x+1.86,4.9],[x,5.84]],1.72,4.7,honey);
    for(const s of sides)m.beam([x+s*1.9,4.94,1.78],[x,5.9,1.78],.09,light);
    // Palm and cross in the gable.
    m.box(.07,.6,.06,light,x,4.98,1.76);m.box(.3,.07,.06,light,x,5.34,1.76);
    if(near)for(const s of sides)for(let k=0;k<6;k++)m.beam([x+s*(.16+k*.16),5.02+k*.02,1.76],[x+s*(.26+k*.17),5.26-k*.03,1.78],.026,light);
    // The visitor centre beside it: rust-brown panels on concrete stubs,
    // reached by a grey steel deck.
    const steel="#7f8c97",rust="#80563f";
    m.box(4.6,3.5,4.6,rust,-2.95,.62,-.9);
    m.box(4.7,.09,4.7,"#5d3a2d",-2.95,4.12,-.9);
    for(const y of [1.3,2,2.7,3.4])m.box(4.63,.025,4.63,"#5d3528",-2.95,y,-.9);
    if(near)for(const u of [-1.2,.2,1.4])m.box(.025,3.46,.03,"#5d3528",-2.95+u,.63,1.405);
    for(const a of [-1.8,0,1.8])for(const b of [-2.7,.7])m.box(.5,1.2,.5,"#b9b3a6",-2.95+a,-.55,b,{trim:3});
    m.pane(1.5,2.1,"#40545c",-1.72,.74,1.415,{trim:5});
    m.box(5,.1,1.7,steel,-2.9,.5,2.25);
    for(let k=0;k<=6;k++)m.cyl(.03,.03,1.15,6,steel,-5.3+k*.68,.55,3.04);
    for(const y of [.78,.98,1.18,1.38,1.68])m.beam([-5.35,y,3.04],[-1.2,y,3.04],y>1.6?.035:.016,steel);
    for(let k=0;k<4;k++)m.cyl(.045,.045,.9,6,steel,-5.1+k*1.5,-.38,3);
    m.beam([-5.6,3.5,3.4],[-1,3.62,1.4],.08,steel);
    m.beam([-.7,3.5,3.4],[-4.9,3.62,1.4],.08,steel);
    m.beam([-5.6,3.5,3.4],[-.7,3.5,3.4],.07,steel);
    for(const u of [-5.6,-.7])m.cyl(.06,.06,3.9,7,steel,u,-.4,3.4);
    // Pale bedrock, a gravel path and thin rails lead up to the porch.
    for(let j=0;j<7;j++)m.box(2.7,.23,1.37,"#c9b894",x,.02,2.7+j*1.34,{trim:3});
    for(const s of sides)for(let j=0;j<6;j++){
      const z=2.9+j*1.5;
      if(s<0&&j<1)continue;
      m.cyl(.03,.03,1.1,6,steel,x+s*1.45,.02,z);
      if(j<5)for(const y of [.6,1.08])m.beam([x+s*1.45,y,z],[x+s*1.45,y,z+1.5],.024,steel);
    }
    for(let j=0;j<(near?9:4);j++)
      maltaStone.megalith(m,false,(j%2?3.9:-3.4)+hash2(j,3)*1.2,-.35,3.9+j*.72,1.2+hash2(j,4),.6+.3*hash2(j,5),.9,j,j+60,"#dcc79f",{laid:true,fine:0});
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
    for(const [start,run] of landings){
      const n=Math.ceil(run/tread);
      for(let j=0;j<n;j++){
        const t=start+run*(j+.5)/n;
        m.box(2.98,.4,run/n+.003,j%2?buff:stone,0,grade(0,t)-.316,-t,{trim:3});
      }
      for(const s of sides)for(let j=0;j<=3;j++){
        const x=s*1.48,t=start+run*j/3,u=t+run/3;
        if(t!==4)m.cyl(.028,.028,1.32,6,rail,x,grade(0,t)-.3,-t);
        if(j<3)for(const h of [.54,1.01])m.beam([x,grade(0,t)+h,-t],[x,grade(0,u)+h,-u],.024,rail);
      }
    }
    for(const s of sides)for(let j=0;j<11;j++){
      const t=6.255+j*4.51,x=s*(4.1+hash2(j,s)*1.8),y=grade(x,t);
      m.cyl(.026,.026,1.31,6,rail,s*1.48,grade(0,t)-.3,-t);
      maltaStone.slab(m,false,x,y-.44,-t,1.45,.66+hash2(s,j)*.67,2.86,s*.21,j*23,"#cdb58c",29);
      maltaStone.scrub(m,x,grade(x,t+1.4)-.12,-t-1.4,.76+hash2(j,s)*.72,j);
    }
    m.at(...prev);
  }
  // The straight stretches at both ends of the stair at Għar Dalam: where they start and how long they are.
  const landings=[[0,4],[53.61,6.5]],tread=.52;
  // Plan of each group of temples, one entry per stone, shared by the drawing
  // and the collisions. A unit has a concave front with a trilithon door,
  // two pairs of horseshoe apses on an axis and a ring of larger blocks.
  const plans=new Map(),honey=["#f7d9a3","#fbe2b4","#efcb93","#f9ddab"];
  function doors(name){
    return name==="qim"?[[0,12]]:name==="mnajdra"?[[-8,11],[9,9]]:[[-7,9.5],[14,5]];
  }
  function layout(name){
    if(plans.has(name))return plans.get(name);
    const out=[];let seed=name.length*37;
    const add=(u,v,w,h,d,a=0,more={})=>{seed++;out.push({u,v,w,h,d,a,seed,col:honey[seed%4],...more});};
    function unit(ox,oz,fw,fh,scale,rubble){
      const door=2.35*scale;
      for(const z of [oz,oz-2.5*scale]){
        const k=z===oz?1:.92;
        for(const s of sides)add(ox+s*1.5*scale,z,1.15*scale,door*k,1.5*scale,0,{fine:2});
        add(ox,z,4.5*scale*k,.85*scale,1.6*scale,0,{top:door*k-.06,laid:true,fine:2});
      }
      for(const s of sides){
        // The front bends forward towards its two tall end stones.
        let u=2.25*scale;
        while(u<fw){
          const w=1.35+hash2(seed,1)*.95,v=oz+.012*u*u-.15,end=u+w>=fw,h=fh*(end?1.42:.72+.12*hash2(seed,2));
          if(rubble&&!end)add(ox+s*(u+w/2),v,w,fh*.7,.9,-s*.024*u,{rubble:true,small:true});
          else add(ox+s*(u+w/2),v,w*1.03,h,1.15,-s*.024*u);
          if(!end&&!rubble){
            add(ox+s*(u+w/2),v,w*1.1,.52,1.2,-s*.024*u,{top:h-.1,laid:true,fine:0,small:true});
            if(hash2(seed,5)>.3)add(ox+s*(u+w*.6),v-.1,w*.96,.45,1,-s*.03*u,{top:h+.36,laid:true,fine:0,small:true});
          }
          add(ox+s*(u+w/2),v+1.05,w*.97,.42,.75,-s*.024*u,{fine:0,laid:true,small:true});
          u+=w;
        }
        for(const [dz,r] of [[-6.2*scale,4.1*scale],[-13.6*scale,3.5*scale]]){
          const cx=ox+s*(r+.75),cz=oz+dz,n=Math.round(r*4.5/1.28);
          for(let i=0;i<n;i++){
            const a=(i/(n-1)-.5)*4.45,x=cx+s*r*Math.cos(a),z=cz+r*.86*Math.sin(a),turnTo=Math.atan2(s*Math.cos(a),Math.sin(a));
            const h=1.9+.35*hash2(i,seed);
            add(x,z,1.34*(r*4.5/1.28/n),h,.62,turnTo);
            // Corbelled courses lean in over the uprights.
            if(i%2===0)for(let k=0;k<(hash2(seed,9)>.45?2:1);k++)
              add(x-s*Math.cos(a)*(.1+.1*k),z-Math.sin(a)*(.1+.1*k),2.35,.42,.85,turnTo,{top:h-.12+k*.4,laid:true,fine:0,small:true});
          }
        }
      }
      // Doorway to the inner pair, then a closed niche with a table altar.
      const z=oz-9.9*scale;
      for(const s of sides)add(ox+s*1.3,z,1,2.2,1);
      add(ox,z,3.7,.6,1.2,0,{top:2.1,laid:true});
      add(ox,oz-17*scale,2.6,2.4,.7);
      for(const s of sides)add(ox+s*1.55,oz-16*scale,.8,2.2,1.3);
      add(ox,oz-16*scale,2.6,.35,1.1,0,{top:1,laid:true,fine:0});
      // Outer wall of coarse blocks, alternately broad and narrow.
      const n=Math.round(fw*2.1);
      for(let i=0;i<=n;i++){
        const a=-1.35+(i/n)*(Math.PI+2.7),x=ox+(fw+.9)*Math.cos(a),v=oz-8.6*scale-10.4*scale*Math.sin(a);
        if(v>oz-1.2)continue;
        add(x,v,i%2?1.35:2.5,2.4+1.5*hash2(i,seed),1.15,Math.atan2(Math.cos(a),-Math.sin(a)));
      }
    }
    if(name==="qim"){
      unit(0,12,11,3,1,false);
      // The great uprights at the back: a slender one beside broad slabs.
      add(10.9,-4.2,1,5.6,.9,.3,{fine:2});
      add(13.2,-5,2.7,4.5,1.2,.4,{fine:2});
      add(8.7,-8.4,3.3,4.3,1.2,.7,{fine:2});
      add(-12.9,1,5.4,3.3,1,1.45,{fine:2});
      for(let i=0;i<9;i++){const a=i*.62+.6;add(-9+3.4*Math.sin(a),-13+3.1*Math.cos(a),1.7,1.6+hash2(i,4)*.9,.8,a);}
    }else if(name==="mnajdra"){
      unit(-8,11,7.6,3.3,.94,false);
      unit(9,9,7.2,2.9,.9,false);
      for(let i=0;i<9;i++){const a=i*.6-1.2;add(21.5+3.3*Math.sin(a),4+3*Math.cos(a),1.5,1.4+hash2(i,4)*.8,.7,a);}
    }else{
      unit(-7,9.5,9,2.7,1.08,true);
      unit(14,5,8.5,2.5,.95,false);
      for(let i=0;i<11;i++){const a=i*.52-.4;add(-27+4.4*Math.sin(a),2+4*Math.cos(a),1.8,1.3+hash2(i,4),.8,a);}
    }
    // Fallen and re-set blocks lie around the forecourt.
    for(let i=0;i<13;i++){
      const [u,v]=doors(name)[0],s=i%2?1:-1;
      add(u+s*(3.4+hash2(i,71)*8),v+2.4+hash2(i,72)*4.6,.7+hash2(i,73)*1.1,.35+hash2(i,74)*.55,.6+hash2(i,75)*.8,i,{fine:0,loose:true});
    }
    plans.set(name,out);
    return out;
  }
  function temple(m,near,name,{h:height,args:[width,depth]}){
    // Pick up the exact parabolic ribs and span of each existing membrane.
    // The lower chord and zigzag struts sit below the bright fabric.
    for(const s of sides){
      const z=s*depth*.5;
      const p=(i,dy)=>[(i/18-.5)*width,height-6.1*((i-9)/9)**2+dy,z];
      for(let i=0;i<18;i++){
        m.beam(p(i,-.59),p(i+1,-.59),.084,"#cbbd9e");
        if(near){
          m.beam(p(i,-.59),p(i+.5,0),.041,"#d8ccb0");
          m.beam(p(i+.5,0),p(i+1,-.59),.041,"#d8ccb0");
        }
      }
      for(let i=0;i<6;i++){
        const x=s*width*.5, z0=(i/6-.5)*depth;
        m.beam([x,height-6.21,z0],[x,height-6.21,z0+depth/6],.09,"#cbbd9e");
        if(near)for(const end of [0,1])
          m.beam([x*1.01,height-7.52,z0+end*depth/6],[x,height-6.21,z0+(end?.81:.19)*depth/6],.071,"#cbbd9e");
      }
    }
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
        m.beam(p(i,-.38),p(i+1,-.38),.067,"#c4b798");
        m.beam(p(i,-.38),p(i+.5,0),.039,"#d8ccb0");
        if(i%3===0)m.beam(p(i,-.38),[...p(i,-.38).slice(0,2),z-depth/6],.042,"#cbbd9e");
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
      const k=smooth(0,7,edge)*.12+hash2(i,j)*.2;
      const p=m.v(x,groundH(u,v)-m.y+.042-.12*(1-smooth(-1,1,edge)),z,222-70*k,190-66*k,138-54*k,7);
      if(i&&j&&edge>-STEP*2){m.t(p,p-nx-1,p-1);m.t(p-1,p-nx-1,p-nx-2);}
    }
    const tx=tarxien?-7:qim?0:-8,tz=tarxien?9.5:qim?12:11;
    for(const q of layout(name)){
      if(!near&&q.small)continue;
      const y=q.top===undefined?floor(q.u,q.v)-.5:floor(q.at?q.at[0]:q.u,q.at?q.at[1]:q.v)+q.top;
      if(q.rubble){
        // Coursed field stones packed between the uprights.
        for(let j=0;j<7;j++)for(let i=0;i<Math.ceil(q.w/.55);i++){
          const h=hash2(i+q.seed,j),u=(i+.5+(j%2)*.4-q.w/1.1)*.55,[a,b]=turn(u,0,q.a);
          m.box(.46+.12*h,.24+.06*h,.55+.2*h,["#e9c890","#ffe6b8","#d3aa70","#f5d6a0"][Math.floor(h*4)],q.u+a,y+.45+j*.29,q.v+b,{ry:q.a+(h-.5)*.5,tx:.86,glow:7});
        }
        continue;
      }
      maltaStone.megalith(m,near,q.u,y,q.v,q.w,q.h+(q.top===undefined?.5:0),q.d,q.a,q.seed,q.col,{laid:q.laid,fine:q.fine??1});
    }
    // Two threshold slabs, worn smooth by visitors.
    for(const [u,v] of doors(name))
      m.box(1.7,.3,1.5,"#dcbb8a",u,floor(u,v)-.2,v,{trim:3});
    if(near){
      const start=tz+1.7,end=tarxien?23:26,posts=Math.ceil((end-start)/2);
      if(tarxien)for(let j=0;j<48;j++){
        const z=start+(end-start)*(j+.5)/48;
        m.box(2.54,.23,(end-start)/48-.008,j%3?"#a8845f":"#b09573",tx,floor(tx,z)-.1,z,{trim:2});
      }
      for(const s of sides)for(let i=0;i<=posts;i++){
        const x=tx+s*(tarxien?1.2:1.57),z=start+(end-start)*i/posts,u=z+(end-start)/posts;
        const y=floor(tarxien?tx:x,z),h=tarxien?1.14:.95;
        m.cyl(.035,.035,1+h,6,"#d9d5c8",x,y-1,z);
        if(i<posts)for(const r of [.48,h-.05])
          m.wire([x,y+r,z],[x,floor(tarxien?tx:x,u)+r,u],tarxien?0:.17,tarxien?"#d9d5c8":"#e4dcc6",.02,tarxien?1:5);
      }
    }
    if(qim){
      // The pillar altar, carved with a plant in a pot, stands indoors.
      const x=2.6,z=8.4,y=floor(x,z);
      m.box(.95,.24,.95,pale,x,y,z,{trim:3});
      m.box(.62,1.05,.62,"#d8a56c",x,y+.24,z,{trim:3});
      for(const a of sides)for(const b of sides)m.box(.16,1.05,.16,pale,x+a*.34,y+.24,z+b*.34,{trim:3});
      m.box(1,.2,1,pale,x,y+1.29,z,{trim:3});
      m.cyl(.36,.5,.26,near?14:8,"#d8a56c",x,y+1.49,z);
      // A slab with a square window cut through it closes the passage.
      maltaStone.archway(m,0,floor(0,9)-.2,8.9,2.6,2.6,.5,.52,1.5,{n:4,rise:.16,col:"#e0ba82",trim:3});
      m.box(1.2,.95,.56,"#d9b27a",0,floor(0,9)-.2,8.9,{trim:3});
    }else if(tarxien){
      // Paired spiral reliefs on an altar and the remains of a pleated skirt.
      const x=-13,z=12,y=floor(x,z);
      m.box(6.3,2.07,1.53,"#f3d39c",x,y-.48,z,{glow:7});
      m.box(6.5,.29,1.66,"#fbe2b4",x,y+1.56,z,{glow:7});
      if(near) for(let j=-2;j<=2;j++){
        const p=i=>[x+1.18*j+.019*i*Math.cos(i*.41),y+.84+.019*i*Math.sin(i*.41),z+.775];
        for(let i=5;i<=27;i++)m.beam(p(i-1),p(i),.036,"#c79c66");
      }
      for(const s of sides)m.blob(.37,.89,.48,buff,x-4.71+s*.33,y+.42,z);
      m.cyl(1.02,.7,1.26,12,pale,x-4.71,y+.85,z);
      for(let j=-3;j<=3;j++)m.beam([x-4.71+j*.216,y+.92,z+Math.cos(j*.27)*.97],[x-4.71+j*.148,y+2.07,z+Math.cos(j*.27)*.72],.052,buff);
    }
  }
  // Draws in a frame turned by `ry` about a point of the current one.
  function inset(m,x,z,ry,draw){
    const back=[m.x+m.ox,m.y,m.z+m.oz,m.ry],[u,v]=at(back[0],back[2],m.ry,x,z);
    m.at(u,m.y,v,m.ry+ry);draw();m.at(...back);
  }
  function anton(m,near){
    // The Baroque screen: a hollow centre between two canted bays, inlaid
    // with brown pebble work, under a balustrade and a row of urns.
    const honey="#e2b878",light="#efcf9b",pebble="#74593e",E=maltaStone.extrude;
    const urn=(x,y,z,k=1)=>{
      const n=near?10:6;
      m.box(.62*k,.2*k,.62*k,light,x,y,z,{trim:3});
      m.cyl(.13*k,.1*k,.24*k,n,honey,x,y+.2*k,z);
      m.cyl(.12*k,.34*k,.36*k,n,honey,x,y+.44*k,z);
      m.cyl(.36*k,.3*k,.1*k,n,light,x,y+.8*k,z);
      m.cyl(.22*k,.1*k,.22*k,n,honey,x,y+.9*k,z);
      m.blob(.1*k,.15*k,.1*k,light,x,y+1.24*k,z,{rough:0});
    };
    // A bay between two points of the plan, drawn face-on.
    const bay=(x0,z0,x1,z1,h,open,panel)=>{
      const w=Math.hypot(x1-x0,z1-z0);
      inset(m,(x0+x1)/2,(z0+z1)/2,Math.atan2(z0-z1,x1-x0),()=>{
        m.box(w+.06,.95,1.2,honey,0,-.4,-.35,{trim:1});
        m.box(w+.1,.16,1.36,light,0,.55,-.35,{trim:3});
        m.box(w+.04,h-.7,.9,honey,0,.7,-.45,{trim:1});
        for(const [y,d,t] of [[h,1.1,.16],[h+.16,1.3,.13],[h+.29,1.6,.2]])m.box(w+.12,t,d,light,0,y,-.45,{trim:3});
        const top=h+.49;
        if(open){
          m.box(w+.04,.16,.42,light,0,top,-.45,{trim:3});
          m.box(w+.06,.17,.5,light,0,top+.75,-.45,{trim:3});
          if(near)for(let k=0;k<3;k++){const u=(k-1)*w/3;m.cyl(.055,.12,.24,7,light,u,top+.16,-.45);m.cyl(.12,.055,.35,7,light,u,top+.4,-.45);}
          else m.box(w,.6,.12,honey,0,top+.16,-.45);
        }else{
          m.box(w+.04,.92,.6,honey,0,top,-.45,{trim:3});
          if(near)m.box(w*.7,.5,.06,light,0,top+.2,-.13,{trim:3});
        }
        if(panel)panel(w,h);
      });
    };
    const lozenge=(x,y,w,h,z,d,col)=>E(m,[[x-w,y],[x,y-h],[x+w,y],[x,y+h]],z,d,col);
    const H=5.5,arc=x=>-5.6-1.7*(1-(x/4.2)**2);
    for(let i=0;i<6;i++){
      const a=-4.2+i*1.4,b=a+1.4;
      bay(a,arc(a),b,arc(b),H-.5,true,w=>{
        if(i===2||i===3){                               // plain strip behind the bowl
          m.box(w*.96,3.3,.05,pebble,0,1,.02);
          m.box(w*.6,2.9,.06,honey,0,1.2,.04,{trim:3});
          return;
        }
        m.box(w*.98,3.5,.05,pebble,0,1,.02);
        lozenge(0,2.75,w*.47,1.55,.07,.05,light);
        if(near){lozenge(0,2.75,w*.3,1.02,.09,.03,honey);for(const s of sides)m.box(.07,3.5,.09,light,s*w*.48,1,.04);}
      });
    }
    for(const s of sides){
      const p=[4.35*s,arc(4.35)],q=[7.1*s,-4.5],ends=s<0?[...q,...p]:[...p,...q];
      bay(...ends,H,false,w=>{
        m.box(w*.66,3.7,.06,light,0,1.05,.02,{trim:3});
        m.box(w*.56,3.4,.06,pebble,0,1.2,.04);
        m.box(w*.34,2.8,.07,light,0,1.5,.06,{trim:3});
      });
      // Clustered piers stand at the bends, stepped buttresses at the ends.
      for(const [x,z,w,h] of [[4.4*s,-5.35,.72,H],[7.3*s,-4.4,1,H],[8.25*s,-4.75,.9,H-1.2]]){
        m.box(w+.24,1,w+.5,honey,x,-.4,z,{trim:3});
        m.box(w,h-.6,w+.24,honey,x,.6,z,{trim:1});
        for(const [y,g,t] of [[h-.35,.12,.14],[h,.26,.16],[h+.16,.44,.13],[h+.29,.7,.2]])m.box(w+g,t,w+.24+g,light,x,y,z,{trim:3});
        if(h===H){m.box(w,.95,w,honey,x,h+.49,z,{trim:3});m.box(w+.2,.15,w+.2,light,x,h+1.44,z,{trim:3});urn(x,h+1.59,z,1.12);}
      }
      maltaStone.roll(m,8.35*s,H-.35,-4.75,.62,.8,near?16:8,light,"#a87c4e",near);
      maltaStone.roll(m,8.85*s,1.2,-4.75,.5,.8,near?16:8,light,"#a87c4e",near);
      E(m,s>0?[[8.7,.6],[9.15,.7],[8.95,2.2],[8.75,H-.6],[8.6,H-.6]]:[[-8.7,.6],[-8.6,H-.6],[-8.75,H-.6],[-8.95,2.2],[-9.15,.7]],-4.4,.7,honey);
      urn(2.9*s,H+1.1,arc(2.9)-.45,.86);
    }
    // Carved arms over the centre of the cornice.
    m.blob(.42,.5,.16,light,0,H+.35,-6.55,{rough:.1});
    for(const s of sides)m.blob(.5,.2,.14,honey,.62*s,H+.3,-6.55,{rough:.2});
    // Low basin in front: a half round of moulded stone with dark water.
    const n=near?32:16,rim=(k,g)=>[(7.4+g)*Math.cos(Math.PI*k/n),-4.2+(6.2+g)*Math.sin(Math.PI*k/n)];
    for(let k=0;k<n;k++){
      const [a,b]=rim(k+1,0),[c,d]=rim(k,0),w=Math.hypot(c-a,d-b);
      inset(m,(a+c)/2,(b+d)/2,Math.atan2(b-d,c-a),()=>{
        m.box(w+.16,.42,.8,honey,0,-.36,0,{trim:3});
        m.box(w+.1,.4,.5,honey,0,.06,-.06,{trim:3});
        m.box(w+.18,.15,.74,light,0,.46,-.02,{trim:3});
      });
    }
    const pool=m.n,ink=rgbOf("#41665a");
    m.room(n+2,n*3);
    const mid=m.v(0,.36,-4.2,...ink,4);
    for(let k=0;k<=n;k++){const [a,b]=rim(k,-.2);m.v(a,.36,b,...ink,4);}
    for(let k=0;k<n;k++)m.t(mid,pool+k+2,pool+k+1);
    // Bowl on a stem, with the winged beast that spouts into it.
    const c=near?18:9,z=-3.4;
    m.cyl(.85,.62,.55,c,honey,0,.1,z);m.cyl(.4,.3,.75,c,"#b99a6d",0,.65,z);m.cyl(.3,.55,.35,c,honey,0,1.4,z);
    m.cyl(.6,1.55,.42,c,"#c9a877",0,1.75,z);m.cyl(1.62,1.62,.12,c,light,0,2.17,z);
    m.cyl(1.4,1.4,.03,c,"#4f7a6b",0,2.29,z,{water:true});
    const dark="#8b7a5c";
    m.blob(.3,.42,.34,dark,0,2.75,z,{rough:.15});m.blob(.17,.3,.18,dark,0,3.22,z+.12,{rough:.1});m.blob(.15,.14,.2,dark,0,3.5,z+.22,{rough:.1});
    for(const s of sides)E(m,s>0?[[.14,2.75],[.55,2.9],[1,3.5],[.62,3.42],[.4,3.6],[.16,3.15]]:[[-.14,2.75],[-.16,3.15],[-.4,3.6],[-.62,3.42],[-1,3.5],[-.55,2.9]],z,.12,dark);
    if(near)for(let k=0;k<5;k++){
      const a=k*TAU/5+.3,jet=t=>[Math.sin(a)*(1.55+t*.7),2.27+.25*t-2.1*t*t,z+Math.cos(a)*(1.55+t*.7)];
      for(let j=0;j<5;j++)m.beam(jet(j/5),jet((j+1)/5),.02,"#c3dcd6");
    }
    // Potted plants along the rim, curved benches and clipped hedges.
    for(let k=1;k<7;k++){
      const [a,b]=rim(k*n/7,0);
      m.cyl(.16,.26,.34,8,"#d9b27c",a,.61,b);
      if(near)for(let q=0;q<6;q++)m.leaf(a,.98,b,Math.sin(q),.5,Math.cos(q),.6,[84,112,58],k*7+q);
      else m.blob(.26,.24,.26,"#5a7a3c",a,1.08,b);
    }
    for(const s of sides){
      for(let k=0;k<4;k++){
        const a=.42+k*.17,x=s*10.6*Math.cos(a),z=-4.2+10.2*Math.sin(a);
        inset(m,x,z,s*(Math.PI/2-a),()=>{
          m.box(1.85,.14,.52,light,0,.38,0,{trim:3});
          for(const u of sides)m.box(.26,.6,.42,honey,u*.7,-.2,0,{trim:3});
        });
      }
      m.box(3.1,.62,.9,"#52733a",s*3.7,-.05,3.4);
      if(near)for(let q=0;q<16;q++)m.leaf(s*3.7+(hash2(q,s)-.5)*3,.5+.2*hash2(q,5),3.4+(q%2?.46:-.1),0,.6,.8,.62,[92,126,58],q+40);
      m.box(4.2,2.5,.5,"#cfa870",s*11.2,-.4,-5.4,{trim:1});
      m.box(4.3,.16,.62,light,s*11.2,2.1,-5.4,{trim:3});
    }
  }
  // A limestone bridge with a continuous soffit and strata that follow the
  // opening. The rear shoulders overlap the existing headland.
  // The headland of the Blue Grotto in its own frame: +z faces the lookout.
  // `a` grows towards the open sea, which lies on the left from up there,
  // so a runs against the x axis of the model.
  const C=(a,v)=>at(...cape,-a,v);
  // Its flat top falls gently towards the sea.
  const crest=(x,z)=>27.2-.19*Math.max(-17,x)+.01*Math.min(0,z)+5*smooth(0,44,z)+.7*noise(x*.09,z*.09)+.25*noise(x*.31,z*.31);
  // Plan of the outer wall, of the near cliff, and of the cave at the waterline.
  const outer=[[21,-1],[21.5,-7],[26,-11],[32,-13],[35,-18],[34,-26],[28,-34],[20,-42],[12,-49],[5,-56],[-8,-67]];
  const bay=[[-14,50],[-18,40],[-20,30],[-17.5,20],[-20,11],[-19,3]];
  // Where the plan of the near cliff runs beside v. The roof has to reach it, or there is a slot to walk in under the rock.
  const brink=v=>{
    const k=Math.max(1,bay.findIndex(p=>p[1]<=v)),[a,b]=bay[k-1],[c,d]=bay[k];
    return lerp(a,c,clamp((v-b)/(d-b),0,1));
  };
  const hollow=[[-19,2],[-13.6,1.6],[-13,-1],[-10,-11],[7,-11],[11,-1],[21,-1]];
  // Roof height. On the landward sides it runs out into the natural slope.
  const brow=(x,z)=>{
    const ground=groundH(...C(x,z)),tie=smooth(-52,-40,x)*(z<0?Math.max(smooth(-62,-46,z),smooth(-3,8,x)):1-smooth(40,52,z));
    return Math.max(ground+.02,lerp(ground,crest(x,z),tie));
  };
  function grotto(m,near){
    const N=near?72:52,F=near?14:10,B=near?11:7,pale=rgbOf("#ddd0b2"),gold=rgbOf("#cfae7d"),cave=rgbOf("#8f7657"),wet=rgbOf("#6b5b46"),green=rgbOf("#7d8058");
    const mix=(a,b,k)=>[lerp(a[0],b[0],k),lerp(a[1],b[1],k),lerp(a[2],b[2],k)];
    const paint=(x,y,z,c)=>{
      c=mix(c,wet,1-smooth(-.2,1.6,y+noise(x*.3,z*.3)*.5));
      return m.v(-x,y,z,...c,29);                      // the shader adds beds and relief
    };
    // The opening is broad and round, with its crown towards the land.
    const mouth=a=>{
      const c=Math.cos(a),q=Math.sin(a),y=-2+24.4*q**.8;
      return [14*Math.sign(c)*Math.abs(c)**.86-3.2*q-(c>0?3.4*Math.exp(-((y+1)**2)/14):-1.5*Math.exp(-((y+1)**2)/20)),y];
    };
    // Seaward edge of the leg: slender at mid height, flaring to its foot.
    const flank=y=>19.2+3.4*smooth(9,-1,y)+7*smooth(12,21,y);
    const rim=k=>{                                     // k runs 0..1 from land to sea
      if(k<.2)return [-27,lerp(-2,brow(-27,5),k/.2)];
      if(k<.72){const x=lerp(-27,26,(k-.2)/.52);return [x,brow(x,5)];}
      const y=lerp(brow(26,5),-2,(k-.72)/.28);
      return [flank(y),y];
    };
    const stand=(x,y)=>4.6+(x>2?6.5*Math.exp(-((y+2)**2)/70)*smooth(2,12,x):3*smooth(-10,-24,x))-.09*Math.max(0,y-13)**1.45;
    const rough=(x,y,z)=>1.5*noise(x*.12+3,y*.13)+.75*noise(x*.37,y*.5);
    // Front of the arch, then on over the edge of the roof and round the leg.
    const back=near?4:2,W=F+back+1,start=m.n;
    m.room((N+1)*W,N*(W-1)*6);
    for(let i=0;i<=N;i++){
      const k=i/N,[ix,iy]=mouth(Math.PI*(1-k)),[ox,oy]=rim(k);
      for(let j=0;j<W;j++){
        const t=Math.min(1,j/F),b=Math.max(0,j-F)/back;
        let x=lerp(ix,ox,t),y=lerp(iy,oy,t);
        const lip=1-t,e=rough(x,y,0);
        let z=stand(x,y)+e-1.5*lip**6;
        if(b){
          z=stand(ox,oy)+e-b*13;
          if(k>.72){x-=3.4*Math.sin(b*2.3)*smooth(20,8,y)*(.25+.75*smooth(-1,8,y));x+=e*.6;}
          else if(k>=.2)y=brow(x,z)+.08;
        }else if(j>0&&j<F){x+=.8*noise(y*.4,x*.2+9);y+=.5*noise(x*.33,y*.3+4);}
        const scrub=smooth(.12,.45,noise(x*.21+7,y*.19+z*.17))*.75*smooth(1,5,y);
        paint(x,y,z,mix(mix(pale,gold,lip**2*.8),green,b&&k<.72?.35+scrub*.4:scrub));
      }
    }
    for(let i=0;i<N;i++)for(let j=0;j<W-1;j++){
      const a=start+i*W+j,c=a+W;
      m.t(a,a+1,c+1);m.t(a,c+1,c);
    }
    // The cave is one great hollow behind the arch, closed by a round wall.
    const inner=m.n;
    m.room((N+1)*(B+1),N*B*6);
    for(let i=0;i<=N;i++){
      const [ix,iy]=mouth(Math.PI*(1-i/N));
      for(let j=0;j<=B;j++){
        const d=Math.sin(j/B*Math.PI/2),q=j===B?0:Math.cos(j/B*Math.PI/2)**.6,e=j&&j<B?rough(ix+9,iy+d*20,0)*.8:0;
        const z0=stand(ix,iy)+rough(ix,iy,0)-1.5;
        const x=(ix+1.6)*q*(1+.1*Math.sin(d*3.1))-1.6+e*.7,y=-2+(iy+2)*lerp(1,q,.4)+(iy>0?e*.4:0);
        paint(x,y,j===B?-13:z0-d*(z0+13)+e,mix(gold,cave,smooth(0,.4,d)));
      }
    }
    for(let i=0;i<N;i++)for(let j=0;j<B;j++){
      const a=inner+i*(B+1)+j,c=a+B+1;
      m.t(a,c+1,a+1);m.t(a,c,c+1);
    }
    // Roof of the headland, tied to the hillside on its landward sides.
    // A second sheet carries it round the inlet towards the lookout.
    const verge=x=>x<24.5?2.4:x<33?-12-(x-24.5)*.3:-14.6-(x-33)*3,rear=x=>x<-2?-62:-60+x;
    for(const [x0,x1,low,high] of [[-52,35,rear,verge],[-52,-17,()=>2.4,()=>52]]){
      const X=Math.round((x1-x0)/(near?2.4:3.6)),Z=near?26:17,sheet=m.n;
      m.room((X+1)*(Z+1),X*Z*6);
      for(let i=0;i<=X;i++)for(let j=0;j<=Z;j++){
        const line=lerp(x0,x1,i/X),z=lerp(low(line),high(line),j/Z),x=x1<0?lerp(x0,brink(z),i/X):line;
        const veil=smooth(-.45,.25,noise(x*.13,z*.13)+.9*noise(x*.47,z*.47));
        paint(x,brow(x,z)-.06-(brow(x,z)-groundH(...C(x,z))<.1?.5:0),z,mix([184,171,144],[92,98,64],veil*.85*(1-smooth(.5,1.1,Math.abs(brow(x,z+1)-brow(x,z-1))/2))));
      }
      for(let i=0;i<X;i++)for(let j=0;j<Z;j++){
        const a=sheet+i*(Z+1)+j,c=a+Z+1;
        m.t(a,c+1,a+1);m.t(a,c,c+1);
      }
    }
    // Outer walls of the blunt seaward block, round to the open coast.
    const wall=(path,step,bed=3.2)=>{
      // Round the corners of the plan twice, so no bay is a flat panel.
      for(let k=0;k<2;k++)path=[path[0],...path.slice(1).flatMap(([c,d],i)=>{
        const [a,b]=path[i];return [[lerp(a,c,.25),lerp(b,d,.25)],[lerp(a,c,.75),lerp(b,d,.75)]];
      }),path[path.length-1]];
      const cols=[];
      for(let k=0;k+1<path.length;k++){
        const [a,b]=path[k],[c,d]=path[k+1],n=Math.max(1,Math.round(Math.hypot(c-a,d-b)/step));
        for(let i=0;i<n+(k===path.length-2?1:0);i++)cols.push([lerp(a,c,i/n),lerp(b,d,i/n)]);
      }
      maltaStone.face(m,near,cols.map(([x,z],i)=>{
        const p=cols[Math.max(0,i-1)],q=cols[Math.min(cols.length-1,i+1)],l=Math.hypot(q[0]-p[0],q[1]-p[1]);
        return {x:-x,z,nx:(q[1]-p[1])/l,nz:(q[0]-p[0])/l,top:brow(x,z)+.1,bottom:-2};
      }).reverse(),{bed,out:1.25,lip:.5,lean:.03,cap:2.4,wet:.8,cleft:.3,tint:["#ddd0b2","#d3c4a2","#e0d4b8","#cfbf9c"]});
    };
    wall(outer,near?2.5:5);
    // The near cliff, from below the lookout to the landward pier.
    wall(bay,near?1.5:2.5,1.9);
    // One rock stands in the pool. Dark bushes grip the roof.
    maltaStone.megalith(m,near,-3,-2,17,6.2,3.6,3.8,.4,5,"#d3bf97",{laid:true,fine:1,tag:29});
    for(let i=0;i<(near?46:22);i++){
      const x=-30+hash2(i,31)*62,z=-56+hash2(i,32)*52,w=.8+hash2(i,33)*1.5;
      if(z>verge(x)-3||z<rear(x)+3)continue;
      m.blob(w,w*.5,w*.85,"#7c7d58",-x,brow(x,z)+.2,z,{rough:.4});
    }
  }

  function dingli(){
    const yaw=-.936,D=(u,v)=>at(30562,27409,yaw,u,v);
    // The columns follow the same curve as the walkable ground above.
    const column=(u,x0,y0,z0)=>{
      const k=(lip(u+.5)-lip(u-.5)),l=Math.hypot(k,1),v=lip(u);
      const [x,z]=D(u-k/l*1.1,v+1.1/l),[ax,az]=D(-k/l,1/l),nx=ax-30562,nz=az-27409;
      const [ox,oz]=D(u-k/l*6,v+6/l),top=upland(u,v,x,z)+.06,bottom=Math.min(top-.6,groundH(ox,oz)-1.4);
      return {x:x-x0,z:z-z0,nx,nz,top:top-y0,bottom:bottom-y0,wx:x,wz:z,wy:y0};
    };
    // Shortest way from a point on the cliff top to its edge.
    const inland=(u,v)=>{
      let d=99;
      for(let q=-9;q<=9;q+=.75)d=Math.min(d,Math.hypot(q,lip(u+q)-v));
      return d;
    };
    // Bare stone near the lip breaks up into patches among thin soil. The
    // uneven rim dips under the turf, so the sheet has no edge of its own.
    const crown=(m,near,i,x0,y0,z0)=>{
      const n=near?10:5,rows=near?14:8,start=m.n,bare=rgbOf("#d8c59d"),soil=rgbOf("#6d624c"),turf=rgbOf("#3c3729");
      m.room((n+1)*(rows+1),n*rows*6);
      for(let k=0;k<=n;k++)for(let j=0;j<=rows;j++){
        const u=i*8+8*k/n,v=lip(u)-14*(j/rows)**1.15,[x,z]=D(u,v),d=inland(u,v);
        const rim=7+.9*noise(x*.4,z*.4),patch=.9*noise(x*.33,z*.33)+.6*noise(x*.9+4,z*.9);
        const g=smooth(-.3,.35,patch+(3.1-d)/2.7),e=.93+.1*noise(x*.7,z*.7),q=smooth(3.6,6.3,d+1.6*patch);
        const y=(d<6?upland(u,v,x,z):groundH(x,z))+.1-.5*smooth(rim-1.1,rim+.5,d);
        m.v(x-x0,y-y0,z-z0,...bare.map((c,a)=>lerp(lerp(soil[a],c,g),turf[a],q)*e),29);
      }
      for(let k=0;k<n;k++)for(let j=0;j<rows;j++){
        const a=start+k*(rows+1)+j,b=a+rows+1;
        m.t(a,b,b+1);m.t(a,b+1,a+1);
      }
      if(near)for(let k=0;k<9;k++){
        const u=(i+hash2(i,k+60))*8,v=lip(u)-3.5-hash2(k,i+61)*5,[x,z]=D(u,v),d=inland(u,v),w=.3+.45*hash2(i,k+62);
        if(d<2.5||d>8||Math.hypot(x-30523.6,z-27392.1)<1.8)continue;
        const y=(d<6?upland(u,v,x,z):groundH(x,z))-y0;
        if(k%3)m.tuft(x-x0,y,z-z0,w,"#6f7040","#a5a060");
        else maltaStone.slab(m,false,x-x0,y-.12,z-z0,w*2.2,.16+w*.3,w*1.6,k,i*9+k,"#cdb58c",29);
      }
    };
    for(let i=-15;i<15;i++){
      const mid=(i+.5)*8,[x,z]=D(mid,lip(mid)),y=upland(mid,lip(mid),x,z);
      place(x,z,0,(m,near)=>{
        const n=near?7:5,cols=[];
        for(let k=0;k<=n;k++)cols.push(column(i*8+8*k/n,x,y,z));
        // A tall face is seen from its foot before the near model loads, so
        // the far one keeps the undercut beds and only has fewer columns.
        maltaStone.face(m,true,cols,{bed:2.1,lip:1.1,lean:.05,cap:2.2});
        crown(m,near,i,x,y,z);
        if(near)for(let k=0;k<3;k++){
          const c=cols[1+k*2],h=hash2(i,k);
          maltaStone.scrub(m,c.x-c.nx*(1.4+h),c.top,c.z-c.nz*(1.4+h),.4+.35*h,i*5+k);
          // Caper and samphire hang from the joints.
          const t=c.top-3-h*14;
          if(t>c.bottom+2)for(let q=0;q<5;q++)m.leaf(c.x+c.nx*(1.5+.1*q),t-.22*q,c.z+c.nz*(1.5+.1*q),c.nx,.4,c.nz,.9,[86,104,62],i*9+k+q);
        }
      },y);
      // The overhang carries a walker to the very edge.
      for(let k=0;k<4;k++){
        const u=i*8+1+k*2,c=column(u,0,0,0);
        // Three short lengths, each as high and as steep as the sheet above
        // it. The last lies level with the turf, where the ground takes over.
        for(const q of [.9,3.5,6.1])slope(c.x-c.nx*q,c.z-c.nz*q,5,2.9,Math.atan2(c.nx,c.nz),(x,z)=>{
          const a=x-30562,b=z-27409;
          return upland(.593*a+.805*b,.593*b-.805*a,x,z)+(q<5?.1:.05);
        });
      }
    }
    // Fallen blocks and dark scrub lie thick below the face, then thin out.
    for(let i=0;i<150;i++){
      const u=186*hash2(i,194)-93,r=hash2(i,196),v=lip(u)+6+r*r*58,[x,z]=D(u,v),w=(1-r)*2.6+.7+hash2(i,198)*1.5;
      if(i%5<3)W3D.mass(x,z,w*1.15,w*.9,i,groundH(x,z)-1,groundH(x,z)+.2+w*.62);
      place(x,z,0,(m,near)=>{
        if(i%5<3)maltaStone.megalith(m,near,0,-.5,0,w*1.25,.7+w*.62,w,i,i,i%2?"#c0ab84":"#ad9a78",{laid:i%4>1,fine:1,tag:29});
        else{
          m.blob(w*.8,w*.52,w*.74,"#5f6b45",0,w*.3,0,{rough:.4});
          if(near)m.tuft(w*.6,0,.5,.8,"#7c7a45","#a3a262");
        }
      });
    }
    // Rubble walls hold the narrow fields that step down towards the sea.
    for(let k=1;k<5;k++)for(let i=-11;i<=11;i++){
      if(hash2(i,k*7)<.1)continue;
      const u=i*7.6,v=lip(u)+terrace*k+1.2,[x,z]=D(u,v);
      const y=groundH(...D(u,v-2.6)),ry=yaw-Math.atan((lip(u+3)-lip(u-3))/6);
      W3D.mass(x,z,8.2,.7,ry,y-3.15,y+.6);
      place(x,z,ry,(m,near)=>{
        m.box(8.2,3.6,.8,"#d9bf91",0,-3.15,0,{trim:1,tz:.72});
        if(near)for(let j=0;j<9;j++)
          m.box(.78+.2*hash2(j,i),.3+.16*hash2(i,j),.72,["#e6cfa4","#cfb385","#f0dcb6"][j%3],-3.7+j*.92,.42,0,{ry:hash2(j,k)*.3-.15,tx:.84,glow:7});
        if(near)for(let j=0;j<4;j++)m.tuft(-3+j*2+hash2(i,j),-.2,-1-hash2(j,i),.55,"#6d7440","#a2a65c");
      },y);
    }
    // Carob and olive trees shelter behind the lower walls.
    for(let i=0;i<13;i++){
      const u=-80+i*13.4+5*hash2(i,51),v=lip(u)+20+hash2(i,52)*44,[x,z]=D(u,v);
      W3D.kit(i%3?"tree_small":"tree_oak",x,z,{s:.8+.5*hash2(i,53),ry:i*1.7,solid:false});
    }
  }

  function rubble(x,z,ry,count){
    for(let j=0;j<count;j++){
      const [u,v]=at(x,z,ry,j*2.53,0);
      W3D.mass(u,v,2.55,.7,ry,groundH(u,v)-1,groundH(u,v)+.82);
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
  // Norfolk Island pine: level whorls of feathered boughs on a straight stem.
  function conifer(m,near,h){
    m.cyl(.26,.04,h,7,"#6b5d4b",0,-.3,0);
    const tiers=near?Math.round(h*.9):9;
    for(let i=0;i<tiers;i++){
      const t=i/tiers,y=h*(.26+.73*t),l=(1-t)**.8*h*.27+.35,n=near?6:5;
      for(let j=0;j<n;j++){
        const a=j*TAU/n+i*.9,c=Math.cos(a),s=Math.sin(a);
        if(near)m.beam([0,y,0],[c*l*.9,y+.12*l,s*l*.9],.022,"#4c4436");
        // Flat sprays of needles: a few leaf cards on every bough.
        m.room(16,48);
        for(let k=0;k<(near?3:1);k++){
          const e=l*(near?.3+.33*k:.62);
          m.leaf(c*e,y+.14*e-.1,s*e,c*.35,.9,s*.35,l*(near?.62:1.1),[52+9*k,76+9*k,42],i*31+j*7+k);
        }
      }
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
  // Small open boat, bow towards +z, its keel at y 0. With a cabin it is a day cruiser.
  const dinghyDepth=cabin=>cabin?1.1:.72;
  function dinghy(m,near,paint,inside,band,cabin){
    const L=cabin?6.3:4.1,B=cabin?2.2:1.6,H=dinghyDepth(cabin);
    harbourSights.parts.hull(m,near,L,B,H,[paint,cabin?paint:inside,paint,band],!cabin);
    if(cabin){
      m.box(1.46,.6,1.8,"#f2f2ee",0,H*.95,.75,{tx:.86,tz:.9});
      m.box(1.34,.5,1.55,"#3b4c55",0,H*.95+.56,.3,{tx:.86,tz:.86});
      m.box(1.42,.09,1.7,"#f7f7f3",0,H*.95+1.06,.24);
      m.box(.36,.74,.42,"#30363a",0,H*.55,-L*.44);
      return;
    }
    for(const v of [-.27,0,.24])m.box(B*.88,.05,.25,band,0,H*.7,v*L);
    if(near)for(const s of sides)m.beam([s*.26,H*.93,-1.2],[s*.36,H*.98,1.1],.022,"#c9a46d");
  }
  function harbour(){
    // +v points out to sea, square to the mapped shoreline.
    const ry=1.125,Q=(u,v)=>at(45586,28874,ry,u,v);
    maltaStone.groundCover(45582,28868,20,40,"#cab9a4",24);
    // Stone paving, iron bollards and tyre fenders follow the water's edge.
    for(let j=-11;j<=8;j++){
      const [x,z]=Q(j*3.16,-.5);
      place(x,z,ry,(m,near)=>{
        // The paving runs back over the hollow behind the quay wall, to where the land is as high as the quay.
        m.box(3.17,3.5,4.9,buff,0,-3.5,-1.1,{trim:1});
        m.box(3.15,.16,5,pale,0,0,-1.06,{trim:3});
        if(j%2===0){
          m.cyl(.131,.12,.36,8,iron,0,.15,.9);
          m.cyl(.18,.18,.09,8,iron,0,.51,.9);
        }
        if(near&&j%3===0)for(let i=0;i<12;i++){
          const p=k=>[.95+.3*Math.sin(k*TAU/12),-.55+.3*Math.cos(k*TAU/12),1.46];
          m.beam(p(i),p(i+1),.085,"#25292a");
        }
        if(near&&j%4===0)for(let i=0;i<5;i++)m.box(.46,.05,.07,iron,-.8,-.5-i*.34,1.42);   // ladder
      },2.02);
      W3D.mass(...at(x,z,ry,0,-1.06),3.17,5,ry,-4,2.18);
    }
    for(const [u,v,cloth] of [[9,-8,"#c14738"],[13.4,-8,"#2e7786"],[-11,-8.5,"#c68434"]]){
      const [x,z]=Q(u,v);
      place(x,z,ry,(m,near)=>fishStall(m,near,cloth));
      W3D.block(x,z,3.3,1.2,ry,groundH(x,z)-1,groundH(x,z)+.9,false);
    }
    for(const u of [5.4,-5.2]){
      const [x,z]=Q(u,-1.15), [a,b]=turn(2.02,0,ry);
      place(x,z,ry,quay,2.16);
      W3D.mass(x+a,z+b,2.72,.65,ry,1.9,2.51);            // the row of crates
    }
    lanterns([-26,-12.6,9.5,24].map(u=>Q(u,-3.3)),ry,2.18);
    // The net loft: dark posts under a pitched roof of red corrugated sheet.
    const [lx,lz]=Q(22.5,-8.2);
    place(lx,lz,ry,(m,near)=>{
      for(const u of [-4,0,4])for(const s of sides)m.box(.2,3.1,.2,"#3f3a36",u,-.3,s*2.1);
      for(const s of sides)m.box(8.4,.2,.16,"#3f3a36",0,2.7,s*2.1);
      m.roof(9.2,1.15,5.2,"#a8493a",0,2.86,0,{trim:0});
      if(near)for(let k=0;k<30;k++)for(const s of sides){
        const x=-4.5+k*.31;
        m.beam([x,4.03,s*.05],[x,2.92,s*2.6],.022,"#c05c49");
      }
      for(let k=0;k<4;k++)m.box(.9,.4,.62,["#2f6f8c","#c98f2e","#a53d30","#4a7f52"][k],-3+k*1.1,-.02+(k%2)*.02,-1.3);
    });
    for(const u of [-4,0,4])for(const s of sides)W3D.round(...at(lx,lz,ry,u,s*2.1),.16,3);
    // Nets lie in heaps along the quay, corks and all.
    for(let i=0;i<9;i++){
      const u=-30+i*6.3+hash2(i,3)*2,[x,z]=Q(u,-3.6-hash2(i,4)*1.6);
      if(Math.hypot(x-45583,z-28870)<4.5)continue;       // keep the arrival clear
      place(x,z,i*1.3,(m,near)=>{
        const c=["#75654d","#4b6660","#7b604c"][i%3];
        m.blob(.95,.17,.62,c,0,.1,0,{rough:.1});
        m.blob(.52,.24,.44,c,.36,.17,.14,{rough:.1});
        if(near)for(let k=0;k<9;k++)m.blob(.07,.06,.07,"#efd9a0",Math.cos(k)*.62,.27,Math.sin(k*1.7)*.36,{rough:0});
      });
    }
    // Parasols of the cafes, then palms along the road.
    for(let i=0;i<7;i++){
      const [x,z]=Q(-8+i*3.3,-11.4-(i%2)*1.6);
      place(x,z,ry,(m,near)=>{
        const c=["#2a9fae","#2b62a8","#f0eadb"][i%3];
        m.cyl(.035,.035,2.5,6,"#d8d2c4",0,-.1,0);
        m.cyl(1.55,.06,.62,near?8:6,c,0,2.2,0);
        m.cyl(1.55,1.55,.13,near?8:6,c,0,2.08,0,{cap:false});
        m.cyl(.42,.42,.05,near?12:6,"#e9e2d2",0,.7,0);m.cyl(.04,.04,.75,6,iron,0,-.05,0);
        for(const s of sides){m.box(.42,.05,.42,"#3f6f86",s*.85,.42,0);m.box(.05,.48,.42,"#3f6f86",s*1.05,.44,0);if(near)for(const q of sides)m.box(.04,.5,.04,"#3f6f86",s*.7,-.06,q*.17);}
      });
      W3D.round(x,z,.42,.8);
      W3D.seats(x,z,groundH(x,z)+.47,ry,[[-.88,0,Math.PI/2],[.88,0,-Math.PI/2]]);
    }
    for(const [u,v] of [[-24,-11.6],[-15,-11.6],[-3,-8.6],[16,-11.8]])W3D.kit("palm_a",...Q(u,v),{s:1,ry:u});
    // Boats lie bow-on to the quay, then thick across the bay, all swung to
    // the same breeze. Luzzijiet first, then dinghies and day boats.
    const paints=[["#2369a8","#e9d9a6","#e7b730"],["#efece2","#e9e4d2","#e5b92f"],["#7e9a90","#cfc9b2","#d8dcd0"],["#b23a30","#efe3c4","#f0ead9"],["#d9a92c","#e8dfc4","#2369a8"],["#2f8f8a","#e8e0c8","#f1ecdd"]];
    for(let i=0;i<68;i++){
      const row=i<12?0:1+(i%4),u=row?-46+hash2(i,21)*84:-31+i*4.9+hash2(i,22),v=row?4+row*8+hash2(i,23)*6:4.4+hash2(i,23)*.8;
      const [x,z]=Q(u,v);
      if(malta.distance(x,z)>(row?-6:-2.4))continue;
      const a=row?.5+.5*hash2(i,24):ry+Math.PI/2+(hash2(i,24)-.5)*.3;
      if(row?i%5<2:i%2===0){W3D.kit("luzzu",x,z,{ry:a,s:1.25+hash2(i,25)*.4,solid:false,afloat:"x"});continue;}
      const cabin=row>1&&i%3===0,draught=.3*dinghyDepth(cabin);
      place(x,z,a+Math.PI/2,(m,near)=>{
        dinghy(m,near,...(cabin?["#f3f3ef","#dfe3e2","#2c5f94"]:paints[i%6]),cabin);
        if(row&&near)m.wire([0,cabin?1.1:.75,cabin?3.4:2.2],[-.3,draught,cabin?5.4:4.2],.2,"#d9cda8",.018,5);
        if(row)m.blob(.2,.2,.2,i%2?"#e2662e":"#f0eee6",-.3,draught+.04,cabin?5.5:4.3,{rough:0});
      },SEA_Y-draught,"z");
    }
    for(const [u,v,a] of [[1.6,6.4,.18],[-14.6,6.6,-.14],[14.2,6.2,.1]]){
      const [x,z]=Q(u,v);
      W3D.kit("luzzu",x,z,{ry:ry+Math.PI/2+a,s:1.64,solid:false,afloat:"x"});
      // The local fishing model runs along X. Its awning and mast are drawn half a metre above the keel.
      place(x,z,ry+Math.PI/2+a,(m,near)=>{
        const paint=a<0?"#c98a2c":"#21718c";
        for(const s of sides)for(const t of sides)
          m.cyl(.031,.031,1.98,6,iron,s*.98,.41,t*.67);
        for(let j=-3;j<=3;j++)
          m.box(.331,.078,1.67,j%2?"#f0dec0":paint,.33*j,2.34,0);
        m.cyl(.046,.033,3.06,7,wood,-1.48,.44,0);
        m.flag(-1.48,3.02,0,.8,.46,["#f3eee1","#c0312d"]);
        if(near)for(const s of sides){
          m.wire([-1.48,3.46,0],[-2.12,1.05,s*.36],.08,pale,.016,4);
          m.wire([s*2.2,.83,0],[s*5.4,s<0?-.1:2.5,.4],.3,"#aa8c59",.022,7);
          m.cyl(.146,.12,.36,8,paint,s*.69,.27,1.04);
        }
      },SEA_Y-DRAUGHT.luzzu*1.64+.5,"x");
    }
  }
  function planting(){
    maltaStone.groundCover(36906,22626,20,20,"#728647",24);
    for(let j=1;j<=8;j++){
      const [x,z]=at(36905,22618,.56,0,2.74*j+1.4);
      let lift=0;
      // Lay each length on the highest corner, so no lawn shows through.
      for(const a of [-2.2,0,2.2])for(const b of [-1.4,0,1.4])lift=Math.max(lift,groundH(...at(x,z,.56,a,b))-groundH(x,z));
      place(x,z,.56,m=>{
        m.box(4.41,.5,2.8,"#c1aa89",0,-.42+lift,0,{trim:3});
        for(const s of sides)m.box(.2,.5,2.8,pale,s*2.19,-.36+lift,0);
        if(j===8)for(let k=0;k<2;k++)m.box(4.8,.5,.5,pale,0,-.57-k*.16+lift,1.62+k*.42,{trim:3});   // front steps
      });
      W3D.plat(x,z,4.4,2.8,.56,groundH(x,z)+lift+.08);
    }
    // Keep a clear central vista to the fountain and tree cover behind the screen.
    for(const side of sides){
      for(let j=-2;j<=3;j++){
        const [x,z]=at(36905,22618,.56,side*(j<0?8.2:j===0?12.6:9.6),j<0?6.4*j-2:6.4*j);
        W3D.kit(j===1||j===3?"palm_a":"tree_oak",x,z,{s:1.21+.26*hash2(j,side),ry:j,solid:false});
      }
      for(let j=0;j<5;j++){
        const [x,z]=at(36905,22618,.56,side*5.47,6.1+j*2.88);
        place(x,z,.56,(m,near)=>{
          m.box(1.62,.5,2.91,buff,0,-.21,0,{trim:1});
          m.blob(.84,.71,1.57,"#436539",0,.67,0,{rough:.17});
          if(near)for(let k=-2;k<=2;k++)
            m.blossom(-.53*side,1.12,k*.46,.34+.1*hash2(k,j),j%2?"#d16580":"#f1b9a6");
        });
        W3D.block(x,z,1.62,2.91,.56,groundH(x,z)-.5,groundH(x,z)+1.1,false);
      }
      // A lower boundary frames the sheltered descent at Rabat.
      const [u,v]=at(32330,24347,.32,side<0?-6.9:4.9,side<0?-.2:1.13);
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
      const [x,z]=at(...lookout,cape[2],(j<6?-1:1)*(5.4+j%6*1.12),-2.6+hash2(43,j));
      if(malta.distance(x,z)<2)continue;
      W3D.put(x,z,m=>{
        m.blob(.93,.52,.78,j%2?"#c3ae86":"#cfbd97",0,.047,0,{rough:.22,glow:29});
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
    // Guns and boxed trees stand along the foot of the cathedral front.
    const front=Math.atan2(-32.5,6);
    for(const {w,d,z,top} of duomoSteps)W3D.plat(...at(32893.1,23711.65,front,0,z),w,d,front,groundH(32893,23712)+top);
    for(const s of sides){
      const [x,z]=at(32893.1,23711.65,front,s*8.9,4.2);
      place(x,z,front-Math.PI/2,cannon);
      W3D.block(x,z,1.2,2.6,front,groundH(x,z)-1,groundH(x,z)+1.1,false);
      for(const u of [7.2,14.7]){
        const [x,z]=at(32893.1,23711.65,front,s*u,2.6);
        place(x,z,front,m=>{
          m.box(1.1,.8,1.1,"#6a4d39",0,-.05,0,{trim:2});
          m.cyl(.06,.05,.9,6,"#5a4a38",0,.7,0);
          m.blob(.72,.78,.72,"#48663a",0,1.95,0,{rough:.2});
        });
        W3D.round(x,z,.62,1.8);
      }
    }
    lanterns([[-11.4,3.4],[11.4,3.4],[-13,17],[13,17]].map(p=>at(32893.1,23711.65,front,...p)),front);
    // Lettering belongs to a sign batch. The regional building mesh holds
    // only opaque geometry, so register these two decal quads separately.
    place(42181.05,25575,Math.atan2(-16.6,-2.7),m=>{
      m.sign(inscription,6.03,1.58,-1.35,5.22,.259);
      m.sign(heritage,2.73,.79,-1.35,1.71,.259);
    },groundH(42181,25575));
    planting();
    // The dedication across the frieze at Mosta, and the raised terrace with
    // stone balls, two saints and ornate lamps in front of the steps.
    const mosta=Math.atan2(9.5,33.9),words=paintSign(620,28,(g,w)=>{
      g.fillStyle="#6b4a28";g.textAlign="center";g.font="21px Georgia,serif";
      g.fillText("VIRGINI · SYDERIBVS · RESTITVTAE · T · H · MVSTENSES · FF · A · S · M · CCM · LVII",w/2,21,w-6);
    },-1);
    const mostaFloor=groundH(34889,21119);
    place(34878,21087.5,mosta,m=>m.sign(words,24,1.06,1.8,13.5,33.49),mostaFloor);
    lanterns([[-17,42],[-7.6,42],[11.2,42],[20.6,42],[-14,56],[18,56]].map(p=>at(34878,21087.5,mosta,...p)),mosta);
    // The steps of the porch carry him, its two rows of columns stop him.
    for(const {w,d,z,top} of mostaSteps)W3D.mass(...at(34878,21087.5,mosta,1.8,z),w,d,mosta,mostaFloor-2,mostaFloor+top);
    for(let i=0;i<6;i++)for(const [v,r] of [[32.55,.87],[28.6,.78]])
      W3D.round(...at(34878,21087.5,mosta,1.8+(i-2.5)*3.75,v),r,11,mostaFloor+.9);
    for(const s of sides)for(let i=0;i<5;i++){
      const [x,z]=at(34878,21087.5,mosta,1.8+s*(8.2+i*2.9),40.4);
      place(x,z,mosta,(m,near)=>{
        m.box(2.9,.55,.7,buff,0,-.25,0,{trim:1});
        m.box(2.9,.2,.62,pale,0,.98,0,{trim:3});
        if(near)for(let k=-3;k<=3;k++)m.cyl(.13,.1,.7,6,pale,k*.38,.3,0);
        else m.box(2.8,.7,.2,buff,0,.3,0);
        const u=s*-1.45;
        m.box(.72,1.5,.78,stone,u,-.25,0,{trim:3});
        m.box(.86,.16,.92,pale,u,1.25,0,{trim:3});
        m.cyl(.12,.2,.14,8,pale,u,1.4,0);
        m.blob(.34,.34,.34,pale,u,1.84,0,{rough:0});
        if(i===4){
          m.box(1.15,2,1.15,stone,s*1.8,-.25,0,{trim:3});
          m.box(1.35,.2,1.35,pale,s*1.8,1.75,0,{trim:3});
          m.cyl(.46,.3,1.5,9,"#3d423c",s*1.8,1.95,0);
          m.blob(.4,.5,.3,"#474c45",s*1.8,3.55,0);
          m.blob(.17,.22,.18,"#3d423c",s*1.8,4.22,0,{rough:0});
          m.beam([s*1.8-.3,3.75,0],[s*1.8-.5,3.3,.42],.09,"#474c45");
        }
      });
      W3D.block(x,z,2.9,.7,mosta,groundH(x,z)-1,groundH(x,z)+1.18,false);
    }
    // Flank the walks at Dingli, Delimara, the Grotto and the covered sites.
    for(const args of [[30562,27409,-.936,3.3,40,18],[47181,29633,1.63,3.75,18,9],
      [...lookout,cape[2],4.4,10,5],[36376,30257,-2.29,4.6,24,10],
      [35859,30368,-2.29,4.9,24,10],[42621,25649,2.31,5.5,16,6],
      [44062,29307,2.55,3.36,44,13]])maltaStone.verge(...args);
    maltaStone.groundCover(44080,29280,20,40,"#cdb58c",29);
    // Every standing stone stops the player. The passages stay open.
    const temples=[["qim",36343,30229,-.33,42,44],["mnajdra",35825,30338,-.61,53,66],["tarxien",42652,25621,.49,78,45]];
    for(const [name,x,z,ry,w,d] of temples){
      // The floor under the shelter, the worn slabs in the doorways and the timber walk at Tarxien.
      const pave=(u,v,w,d,rise)=>W3D.skin([[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>at(x,z,ry,u+a*w*.5,v+b*d*.5)),rise);
      pave(0,0,w-1.2,d-1.2,.042);
      for(const [u,v] of doors(name))pave(u,v,1.7,1.5,.1);
      if(name==="tarxien")pave(-7,17.1,2.54,11.8,.13);
      for(const q of layout(name)){
        if(q.top!==undefined||q.loose||q.small&&!q.rubble)continue;
        const [u,v]=at(x,z,ry,q.u,q.v);
        W3D.block(u,v,q.w*.88,q.d*.8,ry+q.a,groundH(u,v)-1,groundH(u,v)+q.h,false);
      }
    }
    const gateRy=Math.atan2(-11.5,29),y0=(x,z)=>groundH(x,z);
    place(32865.5,23886,gateRy,gate);
    const G=(u,v)=>at(32865.5,23886,gateRy,u,v);
    for(const s of sides){
      W3D.block(...G(4.25*s,-.6),5.3,6,gateRy,190,208);
      for(let k=0;k<4;k++)W3D.block(...G((9.4+k*7.23)*s,1.4+k*.87),7.43,4.4,gateRy-.12*s,190,groundH(32865.5,23886)+7.1);
      // Low parapets of worn blocks follow the deck and splay at the end.
      for(let j=0;j<9;j++){
        const [x,z]=G(4.2*s,3.9+2.6*j);
        place(x,z,gateRy,(m,near)=>{
          m.box(.7,1.5,2.62,stone,0,-.5,0,{trim:1});
          m.box(.82,.2,2.62,pale,0,.98+.03*hash2(j,s),0,{trim:3});
          if(near)m.box(.76,.13,.05,shade,0,1,1.3);
        },groundH(...G(0,3.9+2.6*j)));
        W3D.block(x,z,.8,2.62,gateRy,groundH(...G(0,3.9+2.6*j))-1,groundH(...G(0,3.9+2.6*j))+1.15,false);
      }
      const [lx,lz]=G(5*s,27);
      place(lx,lz,gateRy-.3*s,lion);
      W3D.block(lx,lz,1.3,2.2,gateRy,groundH(lx,lz)-1,groundH(lx,lz)+3.2,false);
    }
    for(let j=0;j<9;j++){
      const v=3.9+2.6*j,[x,z]=G(0,v),y=groundH(x,z);
      // One continuous paved slope.
      const a=groundH(...G(0,v-1.3))-y+.05,b=groundH(...G(0,v+1.3))-y+.05;
      place(x,z,gateRy,m=>{
        const k=m.n;
        m.room(8,12);
        for(const [w,h,q] of [[-1.3,a,1],[1.3,b,1]])for(const e of [-3.9,-2.1,2.1,3.9])
          m.v(e,h-(Math.abs(e)>3?.05:0),w,188*q,177*q,157*q,24);
        for(let i=0;i<3;i++){m.t(k+i,k+4+i,k+5+i);m.t(k+i,k+5+i,k+1+i);}
        m.box(8.6,.4,2.62,"#c2ac86",0,-.44,0);
      },y);
      W3D.ramp(x,z,8.4,2.62,gateRy,y+(a+b)/2,0,(b-a)/2.6);
      // The land falls away beside the outer end: no way in below the deck there. Under the arches the way stays open,
      // because it is the only one out of the western moat.
      if(j===8)W3D.block(x,z,8.2,2.62,gateRy,y-2,y+Math.min(a,b)-.3,false);
    }
    // Three arches a side carry the bridge over the lawn of the ditch.
    for(let j=0;j<3;j++){
      const [x,z]=G(0,6.5+7.2*j);
      for(const s of sides)W3D.plat(...G(3.45*s,6.5+7.2*j),.9,7.2,gateRy,y0(x,z)+.2);   // the kerb over the arches
      place(x,z,gateRy,(m,near)=>{
        const h=ditch+.6;
        m.box(7.4,h-.4,7.2,"#96794f",0,-ditch-.4,0,{trim:1});
        for(const s of sides){
          maltaStone.archway(m,s*3.75,-ditch-.4,0,7.2,h,1.5,2.65,3.1,{n:near?12:6,col:stone,under:buff,trim:1,ry:s*Math.PI/2});
          maltaStone.archway(m,s*4.5,-ditch-.4,0,7.2,h,.14,2.65,3.1,{n:near?12:6,col:pale,ring:.42,ry:s*Math.PI/2});
          m.box(.5,.26,7.2,pale,s*4.4,-.5,0,{trim:3});
        }
      },y0(x,z));
    }
    // The outer wall of the ditch, with a paved walk behind its parapet.
    for(const s of sides)for(let i=0;i<8;i++){
      const u=s*(6.4+i*3.9),[x,z]=G(u,23.1),y=groundH(...G(u,26.4));
      // The walk slopes with the ground behind it. Neighbouring lengths share the height at their joint.
      const a=groundH(...G(u-1.95,26.4))-y+.14,b=groundH(...G(u+1.95,26.4))-y+.14;
      W3D.ramp(...G(u,25.2),3.9,3,gateRy,y+(a+b)/2,(b-a)/3.9,0);
      W3D.block(...G(u,25.2),3.9,3,gateRy,y-ditch-1,y+Math.min(a,b)-.02,false);
      place(x,z,gateRy,(m,near)=>{
        m.box(3.94,ditch+2.2,1.7,"#d3aa74",0,-ditch-1.2,-.35,{trim:1,tz:.72});
        m.box(3.94,.24,1.4,pale,0,.98,-.3,{trim:3});
        incline(m,3.9,3,a,b,2.1,"#c4b08c");
        if(near)m.box(3.94,.2,.5,buff,0,-.3,-.98,{trim:3});
      },y);
      W3D.block(x,z,3.94,1.5,gateRy,y-ditch-1,y+1.2,false);
    }
    // Citrus, clipped hedges and dark conifers on the lawn below.
    for(const s of sides){
      for(let i=0;i<4;i++)for(const v of [9.5,17]){
        const [x,z]=G(s*(9.5+i*4.6),v+hash2(i,v)*1.4);
        W3D.kit("tree_small",x,z,{s:.9+.3*hash2(i,v+s),ry:i*2,solid:false});
      }
      for(const [u,v,h] of [[15.5,13.4,15],[24,8.6,11.5]]){
        const [x,z]=G(s*u+(s>0?1.6:0),v);
        place(x,z,0,(m,near)=>conifer(m,near,s>0?h:h-3));
        W3D.round(x,z,.35,8);
      }
      for(let i=0;i<5;i++){
        const [x,z]=G(s*(8+i*3.7),20.6);
        place(x,z,gateRy,m=>m.box(3.4,.75,.8,"#4f6b36",0,-.05,0));
        W3D.block(x,z,3.4,.7,gateRy,groundH(x,z)-1,groundH(x,z)+.7,false);
      }
    }
    place(32330,24347,.32,catacombs);
    const porch=paintSign(190,32,(g,w)=>{
      g.fillStyle="#4a3524";g.textAlign="center";g.font="19px Georgia,serif";g.fillText("AD CATACVMBAS D · PAVLI",w/2,23,w-6);
    },-1),centre=paintSign(124,46,(g,w)=>{
      g.fillStyle="#f4eee6";g.textAlign="center";g.font="18px Georgia,serif";g.fillText("ST PAUL'S",w/2,18);g.fillText("CATACOMBS",w/2,39,w-4);
    },-1);
    place(32330,24347,.32,m=>{m.sign(porch,1.86,.34,1.5,4.06,1.79);m.sign(centre,1.5,.55,-4.1,2.6,1.43);});
    for(const [u,v,w,d,h] of [[1.5,-.6,3.1,4.5,5],[-2.95,-.9,4.6,4.6,4],[-2.9,2.6,5,1.2,1.7]]){
      const [x,z]=at(32330,24347,.32,u,v);
      W3D.block(x,z,w,d,.32,groundH(x,z)-1,groundH(32330,24347)+h,false);
    }
    place(36905,22618,.56,anton);
    // Stagger the crowns across the walk and keep the sightline to the jets.
    for(const s of sides)for(let i=0;i<3;i++){
      const [x,z]=at(36905,22618,.56,s*(6.8+hash2(s,i)*1.9),8.7+i*6.6+s*1.21);
      maltaCanopy.plant("ficus",x,z,8.4+hash2(i,s)*1.89);
    }
    // The screen, the wings of its garden wall and the round of the basin.
    for(const [u,v,w,d,h] of [[0,-6.6,8.6,2.4,6.4],[-6.6,-5.1,4.6,1.7,6.8],[6.6,-5.1,4.6,1.7,6.8],[-11.2,-5.4,4.4,.6,2.2],[11.2,-5.4,4.4,.6,2.2]]){
      const [x,z]=at(36905,22618,.56,u,v);
      W3D.block(x,z,w,d,.56,groundH(x,z)-1,groundH(36905,22618)+h,false);
    }
    for(const [u,v,q] of [[0,-2.4,4.5],[-4.4,-3,3.1],[4.4,-3,3.1]])W3D.round(...at(36905,22618,.56,u,v),q,.62);
    // Two broken walls frame the lookout and leave the central footpath free.
    for(const side of sides){
      const [x,z]=at(30562,27409,-.936,4.82*side,4.51);
      rubble(x,z,-.936+(side<0?Math.PI:0),5);
    }
    rubble(30560,27417,-.936,6);
    rubble(30546,27397,-.936,6);
    maltaStone.verge(30537,27378,-.936,6.2,19,11);
    dingli();
    place(...cape,grotto,0);
    // Nobody walks or swims through the rock into the empty inside.
    for(const path of [outer,bay,hollow])for(let k=1;k<path.length;k++){
      // The beds of the two outer faces are drawn 1.25 m in front of the plan, and their bodies go with them.
      // The seaward one is thicker, because the square slabs of the roof leave notches along its slanted line.
      const thick=path===outer?3.4:1.6,shift=path===hollow?0:1.7-thick/2;
      const [i,j]=path[k-1],[p,q]=path[k],l=Math.hypot(p-i,q-j),s=-(q-j)*shift/l,t=(p-i)*shift/l;
      // Short pieces reach up to just below the roof, so Emma cannot step in behind them from its edge either.
      for(let n=Math.ceil(l/(q>25?1.1:3.3)),e=0;e<n;e++){
        const u=lerp(i,p,(e+.5)/n),v=lerp(j,q,(e+.5)/n),[x,z]=C(u+s,v+t),[x0,z0]=C(i,j),[x1,z1]=C(p,q);
        const roof=Math.min(...[0,.5,1].map(o=>brow(lerp(i,p,(e+o)/n),lerp(j,q,(e+o)/n))))-.3;
        W3D.block(x,z,l/n+.6,thick,Math.atan2(z0-z1,x1-x0),-8,roof);
      }
    }
    W3D.block(...C(16.4,3.5),7,9,cape[2],-8,16);         // the broad foot of the leg, on the seaward side of the cave
    // On the landward side a sloping shoulder of rock stands out below the roof.
    W3D.block(...C(-15.4,3.5),4.2,3.2,cape[2],-8,16);
    W3D.ramp(...C(-15,3.8),5,3.4,cape[2],20.06,.73,-1.3);
    // The roof carries walkers. Boulders have piled up under the near cliff.
    // A steep bank beside the rock must not tilt the slabs: there the soil itself is the floor. They are half as
    // large where the roof runs out into that bank.
    const lid=(a,v)=>Math.min(brow(a,v),crest(a,v));
    for(const [size,from,to,end] of [[3.3,-66.9,35.4,36],[1.65,35.4,53,-13]])
      for(let v=from+size/2;v<to;v+=size)for(let left=-52;left<end;left+=size){
        // The last slab of a row ends at the edge of the near cliff.
        const edge=v>2.4?brink(v)+1:36,right=Math.min(left+size,edge),a=(left+right)/2,w=right-left,h=size/2;
        if(w<.4||v<=2.4&&a>23&&v>-11||v<a-62.6)continue;
        const [x,z]=C(a,v),steep=(da,dv)=>(lid(a+da,v+dv)-lid(a-da,v-dv))/size;
        if(![[a,v],[left,v-h],[right,v-h]].some(p=>brow(...p)>groundH(...C(...p))+.2))continue;
        const p=steep(h,0),q=steep(0,h),g=groundH(x,z),low=lid(a,v)-.06-Math.abs(p)*w/2-Math.abs(q)*h;
        W3D.ramp(x,z,w+.1,size+.1,cape[2],lid(a,v)-.06,-p,q);
        // Along the rim a body fills the gap down to the soil, or Emma slips in below the slab.
        if(low>g+.1&&low<g+5)W3D.block(x,z,w,size,cape[2],g-2,low,false);
      }
    for(let i=0;i<90;i++){
      const a=-17+hash2(i,81)**1.6*24,[x,z]=C(a,9+hash2(i,82)*22),w=.6+hash2(i,83)**3*2.6;
      if(groundH(x,z)>1.5)continue;
      if(.15+w*.5>groundH(x,z)+.15)W3D.mass(x,z,w*1.1,w*.85,i,-3,.15+w*.5);
      place(x,z,i,(m,near)=>maltaStone.megalith(m,near,0,-1.2-w*.2,0,w*1.3,1.5+w*.7,w,0,i,["#c2ad86","#ad9a78","#d2bf98"][i%3],{laid:i%3>0,fine:1,tag:29}),0);
    }
    // Low rubble walls flank the lookout and leave its edge open.
    for(const s of sides){
      const [x,z]=at(...lookout,cape[2],5.2*s,1.6);
      rubble(x,z,cape[2]+(s<0?Math.PI:0),3);
    }
    maltaStone.groundCover(47180,29622,40,20,"#d6c5a0",29);
    // Bedrock follows the two sides of the horseshoe. Keep the channel clear.
    // The two opposing edges are sampled from the coastline and joined into
    // one face of thin pale beds, undercut and dark where the sea works.
    for(const side of sides){
      const edge=[];
      for(let i=0;i<63;i++){
        const x=47161+i*1.2,mid=29639+Math.sin(i*.115)*1.9;
        let z=mid;
        while(malta.distance(x,z)<.85&&Math.abs(z-mid)<36)z+=.25*side;
        if(Math.abs(z-mid)<35.5)edge.push([x,z]);
      }
      // The line of the lip: where it is, which way it looks and how high it stands.
      const rim=edge.map(([a,b],k)=>{
        const p=edge[Math.max(0,k-2)],q=edge[Math.min(edge.length-1,k+2)],l=Math.hypot(q[0]-p[0],q[1]-p[1])||1;
        const nx=side*(q[1]-p[1])/l,nz=-side*(q[0]-p[0])/l;
        return {a,b,nx,nz,top:Math.max(.9,groundH(a-nx*3.4,b-nz*3.4)+.1)};
      });
      // The flat rock behind the lip, nine metres deep, rises 20 cm away from the water. Below it the rock is solid back to
      // where the ground is as high. Every eighteen lengths two stay open, for swimmers to come ashore.
      for(let k=1;k<rim.length;k++){
        const p=rim[k-1],q=rim[k],nx=(p.nx+q.nx)/2,nz=(p.nz+q.nz)/2,x=(p.a+q.a)/2,z=(p.b+q.b)/2,top=(p.top+q.top)/2;
        const w=Math.hypot(q.a-p.a,q.b-p.b)+.2,ry=Math.atan2(nx,nz);
        W3D.ramp(x-nx*3.5,z-nz*3.5,w,9.8,ry,top-.055,0,-.02);
        if(k%18>1)W3D.block(x-nx*1.5,z-nz*1.5,w,5.4,ry,-5,top-.12,false);
      }
      for(let i=0;i+1<edge.length;i+=6){
        const part=rim.slice(i,i+7),{a:x,b:z}=part[part.length>>1];
        place(x,z,0,(m,near)=>{
          // A wide low cave opens in the south shelf, as at the pool.
          const cols=part.map(({a,b,nx,nz,top})=>({x:a-x+nx*1.1,z:b-z+nz*1.1,nx,nz,top,bottom:-1.6,wx:a,wz:b,wy:0}));
          maltaStone.face(m,near,side<0?cols:cols.reverse(),{bed:.55,out:.42,lip:2.2,lean:-.22,cap:9,wet:.35,
            tint:["#e0cea8","#d3bd93","#e6d6b2","#ccb48a"]});
        },0);
      }
    }
    // Rain and spray have worn shallow basins into the flat shelf.
    for(let i=0;i<34;i++){
      const x=47160+hash2(i,61)*36,z=29617+hash2(i,62)*36;
      if(malta.distance(x,z)<3.4)continue;
      const w=.7+hash2(i,63)*1.5;
      place(x,z,i,(m,near)=>{
        disc(m,0,.06,0,w,i%3?"#a9a383":"#d2bf95",near?12:7);
        if(near)for(let k=0;k<9;k++){
          const a=k*.7,h=hash2(i,k+9);
          maltaStone.megalith(m,false,Math.cos(a)*w*1.08,-.2,Math.sin(a)*w*1.08,w*.62,.3+.12*h,.42+.2*h,-a+Math.PI/2,i*9+k,"#ddc9a2",{laid:true,fine:0,tag:29});
        }
      });
    }
    // Twin runs of guardrail follow the valley path in short level sections.
    const ry=Math.atan2(-37,55);
    for(let i=0;i<11;i++){
      const [x,z]=at(44062,29307,ry,0,-4-i*4.51);
      const [u,v]=at(x,z,ry,0,-4.51);
      const y=groundH(x,z),rise=groundH(u,v)-y;
      for(let j=0;j<6;j++)W3D.plat(...at(x,z,ry,0,-(j+.5)*.751),2.98,.754,ry,y+rise*(j+1)/6+.067);
      for(const s of sides){
        const [a,b]=at(x,z,ry,s*2.5,-2.25);
        W3D.block(a,b,.5,4.5,ry,groundH(a,b)-1,groundH(a,b)+.85,false);
        W3D.block(...at(x,z,ry,s*1.48,-2.25),.06,4.5,ry,y+Math.min(rise,0)-.3,y+Math.max(rise,0)+1.01,false);
      }
      place(x,z,ry,(m,near)=>{
        for(const s of sides){
          m.cyl(.028,.028,1.33,6,rail,s*1.48,-.31,0);
          for(const h of [.54,1.01])m.beam([s*1.48,h,0],[s*1.48,h+rise,-4.51],.024,rail);
          // Rubble walls hold back the red earth on both sides of the stair.
          const [a,b]=at(x,z,ry,s*2.5,-2.2),low=groundH(a,b)-y;
          m.box(.5,1.5,4.5,"#d3ac74",s*2.5,low-.75,-2.25,{trim:1,tz:.8});
          if(near)for(let k=0;k<7;k++)m.box(.5,.2+.12*hash2(i,k),.6,["#e6c893","#cba56c","#efd6a8"][k%3],s*2.5,low+.72,-.35-k*.63,{ry:hash2(k,i)*.4-.2,tx:.84,glow:7});
          if(near)for(let k=0;k<14;k++){
            const h=hash2(k,i+s);
            m.leaf(s*(2.9+h),low+.85+.6*hash2(i,k+3),-.2-k*.31,-s*.6,.6,.3,1.05,k%4?[78,104,54]:[122,128,66],i*20+k);
          }
          else m.box(.9,.8,4.2,"#5b7040",s*3.2,low+.4,-2.25);
        }
        if(near)for(let j=0;j<6;j++){
          m.box(2.98,.38,.754,j%2?"#d9c29a":"#e6d2ac",0,rise*(j+1)/6-.313,-(j+.5)*.751,{trim:3});
          m.box(3,.05,.08,"#b89f78",0,rise*(j+1)/6-.02,-j*.751-.03);   // worn, stained edge
        }
        if(i%3===1) m.blob(1.28,1.14,1.41,"#658043",2.97,.8,-1.54);
      },y);
    }
    for(const [start,run] of landings){
      const n=Math.ceil(run/tread);
      for(let j=0;j<n;j++){
        const [x,z]=at(44062,29307,ry,0,-start-run*(j+.5)/n);
        W3D.plat(x,z,2.98,run/n,ry,groundH(x,z)+.084);
      }
    }
    harbour();
  }
  return {build,prepare,roof,draw,level};
})();
