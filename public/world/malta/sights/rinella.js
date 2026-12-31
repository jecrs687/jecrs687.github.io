// Fort Rinella at Kalkara (1884): a sunken battery for one Armstrong gun of 100 tons.
// Ground plan and heights come from OpenStreetMap and the laser survey of 2018. Local +x runs along the front to the
// east, local +z out of the gate, and the middle of the front lies near the origin. y is the height above the sea.
const rinellaFort=(()=>{
  const O={x:44499,z:22843.5,ry:-.411},sides=[-1,1];
  const inner=[[-55,1.8],[17.5,1.8],[17.5,-54.5],[-18,-62.8],[-53,-56]];
  const outer=[[-60.3,7],[24.3,7],[24.3,-59.5],[-18,-70],[-60.3,-62]];
  const yard=[[-38,-19.7],[3.4,-19.7],[3.4,-25],[-12.5,-25],[-12.5,-43],[-14.5,-48],[-21.5,-48],[-23.5,-43],[-23.5,-25],[-38,-25]];
  const door=.6,sill=18.35;
  const world=(u,v)=>{const [a,b]=turn(u,v,O.ry);return [O.x+a,O.z+b];};
  const local=(x,z)=>turn(x-O.x,z-O.z,-O.ry);
  // The drive from the gate on Triq il-Kanun tal-Mija, sinking between banks of rock towards the bridge.
  const drive=[[44404,22888.5,26.7],[44425,22875,24.6],[44448.6,22859.8,22.3],[44466.5,22860.9,21.1],[44485,22860,19.7],[44493.6,22855,18.9],[44497,22848.8,18.4]]
    .map(([x,z,y])=>[...local(x,z),y]);
  const stone="#d0ac7b",pale="#e0c496",earth="#b9aa80",rock="#d9ccb0",iron="#2d3436",timber="#7d6a58",brown="#6d4238";
  function off(poly,u,v){                               // distance to an outline, negative inside
    let d=1e9;
    for(let i=0;i<poly.length;i++)d=Math.min(d,segDist(u,v,poly[i],poly[(i+1)%poly.length]));
    return inPoly(poly,u,v)?-d:d;
  }
  const crest=v=>lerp(23.2,20.4,smooth(-40,-58,v));     // the earth on top of the fort falls towards the sea
  const ditch=v=>lerp(15.4,13,smooth(0,-60,v));
  const yardY=v=>lerp(17,19,smooth(-24,-31,v));
  function around(u,v){
    let y=lerp(22.6,18.2,smooth(0,-66,v))-1.2*smooth(0,24,u)*smooth(0,-20,v);
    for(let i=1;i<drive.length;i++){
      const [a,b,g]=drive[i-1],[c,d,h]=drive[i],t=clamp(((u-a)*(c-a)+(v-b)*(d-b))/((c-a)**2+(d-b)**2),0,1);
      const far=Math.hypot(u-a-t*(c-a),v-b-t*(d-b));
      if(far<6)y=Math.min(y,lerp(lerp(g,h,t),y,smooth(1.9,5.6,far)));
    }
    return y;
  }
  // The ground falls to the lower level three metres before each wall, whose top covers the slope.
  function level(x,z,h){
    if(x<44385||x>44562||z<22735||z>22900)return h;
    const [u,v]=local(x,z),out=off(outer,u,v);
    if(out>2.9){
      let y=lerp(around(u,v),h,smooth(3,16,out));
      for(let i=1;i<drive.length;i++){
        const [a,b,g]=drive[i-1],[c,d,k]=drive[i],t=clamp(((u-a)*(c-a)+(v-b)*(d-b))/((c-a)**2+(d-b)**2),0,1);
        const far=Math.hypot(u-a-t*(c-a),v-b-t*(d-b));
        if(far<6)y=lerp(lerp(g,k,t),y,smooth(1.9,5.6,far));
      }
      return y;
    }
    if(Math.abs(u-door)<3.6&&v>-21&&v<1.8)return lerp(17,18.2,smooth(-19,-3,v));
    if(off(inner,u,v)>-2.9)return ditch(v);
    return off(yard,u,v)<2.9?yardY(v):crest(v);
  }
  const put=(u,v,ry,near,far=near)=>W3D.put(...world(u,v),near,far,{y:0,ry:O.ry+ry});
  const plat=(u,v,w,d,ry,top)=>W3D.plat(...world(u,v),w,d,O.ry+ry,top);
  const block=(u,v,w,d,ry,y0,y1)=>W3D.block(...world(u,v),w,d,O.ry+ry,y0,y1);
  // One stretch of wall from a to b. `body` is the side of the earth it holds, +1 or -1 of its local z.
  function wall(a,b,body,foot,top,{lid=6,rough=false,coping=true,parapet=0,bedrock=2.3}={}){
    const len=Math.hypot(b[0]-a[0],b[1]-a[1]),ry=-Math.atan2(b[1]-a[1],b[0]-a[0]),n=Math.ceil(len/19);
    for(let k=0;k<n;k++){
      const t=(k+.5)/n,u=lerp(a[0],b[0],t),v=lerp(a[1],b[1],t),w=len/n,lo=foot(u,v),hi=top(u,v),lift=.012*((k*3+Math.round(Math.abs(a[0]+a[1])))%7);
      const [cu,cv]=turn(0,body*.45,ry),[lu,lv]=turn(0,body*lid/2,ry);
      block(u+cu,v+cv,w,.9,ry,lo-1,hi-.05);
      plat(u+lu,v+lv,w+.3,lid,ry,hi+.03);
      if(parapet)block(u+cu,v+cv,w,.9,ry,hi-.1,hi+parapet);
      put(u,v,ry,(m)=>draw(m,true),(m)=>draw(m,false));
      function draw(m,near){
        const split=rough?hi-.2:Math.min(hi-.4,lo+bedrock);
        // Solid rock below, squared stone above.
        m.box(w+.3,split-lo+1.2,1.1,rock,0,lo-1.2,body*.5,{glow:29,tz:.96});
        if(!rough)m.box(w+.1,hi-split,1,stone,0,split,body*.56,{trim:1});
        m.box(w+.3,.5,lid,earth,0,hi-.47+lift,body*(lid/2+.1),{glow:7});
        if(coping)m.box(w+.16,.3+parapet,parapet?.95:.7,pale,0,hi-.2,body*.42,{trim:1});
        if(!near||!rough)return;
        for(let i=0;i<w/2.6;i++){                       // the cut is not smooth: ledges and lumps along the face
          const h=hash2(i+Math.round(u),Math.round(v)),y=lerp(lo,hi-.9,hash2(i,Math.round(u*3)));
          maltaStone.slab(m,false,(i+.5)*2.6-w/2,y,-body*.02,1.7+h,.35+.5*h,.5,0,i+Math.round(u),rock,29);
        }
      }
    }
  }
  const ring=(poly,fn)=>poly.forEach((a,i)=>fn(a,poly[(i+1)%poly.length],i));
  // Which side of a stretch lies inside its outline
  const inwards=(poly,a,b)=>{
    const l=Math.hypot(b[0]-a[0],b[1]-a[1]),u=(a[0]+b[0])/2-(b[1]-a[1])/l*.3,v=(a[1]+b[1])/2+(b[0]-a[0])/l*.3;
    return inPoly(poly,u,v)?1:-1;
  };
  let words,year,board;
  function lettering(){
    const text=(w,h,paper,ink,lines)=>paintSign(w,h,g=>{
      if(paper){g.fillStyle=paper;g.fillRect(0,0,w,h);}
      g.fillStyle=ink;g.textAlign="center";g.textBaseline="middle";
      for(const [s,x,y,size,a=0] of lines){g.save();g.translate(x,y);g.rotate(a);g.font=`bold ${size}px Arial, sans-serif`;g.fillText(s,0,0);g.restore();}
    },paper?0:-1);
    // The name follows the arch over the door: 90 pixels to the metre, about the middle of the arch.
    const letters=[..."FORT RINELLA"].map((s,i)=>{const a=(i-5.5)*.148;return [s,170+140*Math.sin(a),152-140*Math.cos(a),25,a];});
    words=text(340,124,null,"#1d1d1f",letters);
    year=text(96,62,null,"#54422e",[["V R",48,16,22],["A.D.1884",48,45,18]]);
    board=text(256,84,"#f4efe2","#1c1c1e",[["FORT RINELLA",128,44,31]]);
  }
  function front(m,near){
    // y is measured from the sea. The face of the wall stands at z=0.
    const {archway}=maltaStone,top=23.8;
    archway(m,0,sill,-.5,3.4,top-sill,1,1.2,1.95,{n:near?12:6,col:stone,trim:1});
    // The white arch that carries the name.
    const n=near?14:7,P=(q,t)=>[q*Math.sin(t),sill+1.95+q*Math.cos(t)];
    m.room(4*n,6*n);
    for(let i=0;i<n;i++){
      const a=(i/n-.5)*1.86,b=((i+1)/n-.5)*1.86,k=m.n;
      for(const [q,t] of [[1.26,a],[1.26,b],[1.86,b],[1.86,a]]){const [x,y]=P(q,t);m.v(x,y,.07,238,234,222,0);}
      m.t(k,k+1,k+2);m.t(k,k+2,k+3);
    }
    m.sign(words,340/90,124/90,0,sill+1.95+(152-124)/90,.1);
    m.sign(year,1,.64,0,sill+3.92,.06);
    // Both leaves of the brown door stand open against the passage.
    for(const s of sides){
      m.box(.1,2.9,1.1,brown,s*1.15,sill,-1.7,{trim:2});
      if(near)for(const y of [.5,1.5,2.4])m.box(.13,.09,1,"#3b2a26",s*1.13,sill+y,-1.7);
    }
    if(!near)return;
    m.box(3.1,.12,.5,pale,0,sill-.1,.2,{trim:3});
  }
  // Squared blocks on the upper wall, with barred windows and a row of loopholes near the foot.
  function masonry(m,near,u0,w){
    const tones=["#d8b485","#c89f6f","#e0c095","#caa27c","#d3a985","#bd9468"],z=.07,openings=[];
    for(const u of [-51,-47,-40.5,-36,-29,-24.5,-17,-12.5,-4.1,5.3,10.6,14.6])if(Math.abs(u-u0)<w/2-.7)openings.push(u-u0);
    if(near)for(let j=0;j<14;j++)for(let i=0;i<w/.95;i++){
      const x=(i+.5+(j%2)*.5)*.95-w/2,y=18+j*.41,h=hash2(i+Math.round(u0),j);
      if(x>w/2-.3||openings.some(o=>Math.abs(o-x)<1.1&&y>18.9&&y<21.2))continue;
      m.box(.92,.385,.07+.07*h,tones[Math.floor(h*6)],x,y,.01,{trim:3,tx:.95});
    }
    for(const o of openings){
      m.box(1.7,.36,.24,pale,o,20.75,.05,{trim:3});m.box(1.5,.2,.26,pale,o,19.1,.05,{trim:3});
      for(const s of sides)m.box(.3,1.5,.2,pale,o+s*.68,19.28,.05,{trim:3});
      m.pane(1.06,1.48,"#231d1a",o,19.28,z+.02);
      if(near)for(let k=-2;k<=2;k++)m.beam([o+k*.2,19.3,.14],[o+k*.2,20.74,.14],.022,iron);
    }
    if(near)for(let i=0;i<w/1.9;i++){
      const x=(i+.5)*1.9-w/2;
      if(Math.abs(x+u0-door)<3)continue;
      m.box(.36,.6,.09,pale,x,17.25,.02,{trim:3});m.pane(.13,.42,"#231d1a",x,17.34,.09);
    }
  }
  function bridge(m,near){                              // x across, z along, from the door to the drive
    const n=near?22:5;
    for(let i=0;i<n;i++)m.box(2.7,.14,6.3/n-.02,i%3?"#8d7d6b":"#7c6d5d",0,sill-.14,(i+.5)*6.3/n-.3,{trim:2});
    for(const s of sides){
      m.box(.16,.34,6.4,"#59626a",s*1.2,sill-.5,2.9);
      for(let i=0;i<=5;i++)m.beam([s*1.34,sill-.1,.2+i*1.2],[s*1.34,sill+1.05,.2+i*1.2],.03,"#56656f");
      for(const h of [.55,1.05])m.beam([s*1.34,sill+h,0],[s*1.34,sill+h,6.4],.028,"#56656f");
    }
    for(const z of [2,4.4])for(const s of sides)m.box(.3,3.3,.3,"#6a737a",s*1,sill-3.7,z);
  }
  // The solid barrel, given as [z, radius] from breech to muzzle.
  function turned(m,rings,n,y,tilt,col){
    const p=([v,q],j)=>{const a=j*TAU/n;return [q*Math.cos(a),y-v*tilt+q*Math.sin(a),v];};
    for(let i=1;i<rings.length;i++){
      const A=rings[i-1],B=rings[i],c=rgbOf(A[1]<.23&&B[1]<.23?"#141414":col);
      m.room(4*n,6*n);
      for(let j=0;j<n;j++){
        const k=m.n;
        for(const q of [p(A,j),p(A,j+1),p(B,j+1),p(B,j)])m.v(...q,...c,0);
        m.t(k,k+1,k+2);m.t(k,k+2,k+3);
      }
    }
  }
  function gun(m,near){
    // The Armstrong gun in the plain ochre it wears today, on a black riveted slide that turns about its front.
    const black="#24292c",rivet="#3b4144",ochre="#dcbb69",roll=maltaStone.roll;
    m.cyl(2,2,.14,20,rivet,0,.02,-1.2);m.cyl(1.35,1.35,.95,near?22:12,black,0,.05,-1.2);
    for(let i=-7;i<=7;i++){const a=i*.155;m.box(1.02,.14,.3,black,6.35*Math.sin(a),.02,-1.2+6.35*Math.cos(a),{ry:a});}
    for(const s of sides){
      m.box(.36,1,9.3,black,s*1.16,.98,1,{tz:.985});
      for(const y of [.98,1.88])m.box(.56,.1,9.36,black,s*1.16,y,1);
      m.box(.34,.74,3.8,"#1d2123",s*1.06,1.98,.35,{tz:.94});
      m.box(.2,1.02,3.3,black,s*1.04,2.66,.35,{tz:.24});
      roll(m,s*1.16,3.42,.35,.19,.24,near?10:6,ochre,black,false);
      m.box(.5,.5,1.5,black,s*.98,.5,5.1,{tz:.7});
      for(const v of [4.6,5.6])roll(m,s*.98,.46,v,.32,.28,near?14:8,black,rivet,false);
      if(!near)continue;
      for(let i=0;i<17;i++)for(const y of [1.14,1.8])m.box(.05,.06,.06,rivet,s*1.36,y,-3.3+i*.54);
      m.beam([s*1.3,2.1,5.3],[s*1.3,3.05,5.3],.03,black);
    }
    m.box(2.2,.12,8.8,"#191c1e",0,1.06,1);
    m.box(3.2,1.16,1.4,black,0,1,6);
    for(const y of [.98,2.14])m.box(3.3,.1,1.5,rivet,0,y,6);
    turned(m,[[5.02,.02],[5.02,.5],[4.9,.55],[4.86,.6],[4.72,.78],[4.45,.92],[4.1,.99],[3.2,.99],[3.17,.955],[3.08,.955],[3.05,.99],
      [2.2,.99],[2.17,.95],[2.08,.95],[2.05,.975],[1.1,.965],[1,.87],[.2,.835],[.1,.77],[-1.2,.7],[-1.3,.635],[-2.6,.555],[-3.9,.475],[-4.9,.42],[-4.93,.225],[-4.2,.22],[-4.2,.01]],
      near?32:12,3.42,.085,ochre);
  }
  // A black gun on a grey carriage, one on each side of the drive. The barrel looks along -z.
  function fieldGun(m,near){
    for(const s of sides){
      m.box(.16,.62,2.3,"#8a9298",s*.42,.42,.1,{tz:.7});
      for(const z of [-.75,.95])maltaStone.roll(m,s*.6,.36,z,.36,.14,near?14:8,"#8a9298","#2c3033",false);
    }
    turned(m,[[1.5,.02],[1.5,.3],[1.3,.36],[.2,.34],[.1,.29],[-1.4,.2],[-1.5,.24],[-1.62,.24],[-1.62,.1],[-1.2,.09],[-1.2,.01]],near?16:8,1.32,.05,"#232729");
    m.box(1.4,.1,2.9,"#a99f8b",0,.0,.1,{trim:3});
  }
  function gate(m,near){                                // x across the drive, z out to the road
    for(const s of sides){
      m.box(.86,2.7,.86,stone,s*2.75,-.3,0,{trim:1});
      m.box(1.06,.18,1.06,pale,s*2.75,2.4,0,{trim:3});m.box(.8,.3,.8,pale,s*2.75,2.58,0,{trim:3,tx:.3,tz:.3});
      // The leaves stand open towards the fort.
      for(let i=0;i<(near?15:6);i++)m.beam([s*2.3,.12,-.4-i*2.1/(near?14:5)],[s*2.3,2.3,-.4-i*2.1/(near?14:5)],.022,iron);
      for(const y of [.2,1.2,2.1])m.beam([s*2.3,y,-.4],[s*2.3,y,-2.5],.03,iron);
      // Railing on a low wall along the road.
      m.box(7,1.1,.4,stone,s*6.7,-.4,0,{trim:1});
      for(let i=0;i<(near?28:9);i++)m.beam([s*(3.4+i*6.6/(near?27:8)),.7,0],[s*(3.4+i*6.6/(near?27:8)),2.2,0],.018,iron);
      for(const y of [.85,2])m.beam([s*3.2,y,0],[s*10.1,y,0],.024,iron);
    }
    m.sign(board,2.6,.86,5.8,1.1,.08);
  }
  function kiosk(m,near){                               // the pale green ticket hut inside the gate
    const green="#a9c4b0",edge="#8aa896";
    m.box(3,.2,2.6,"#b9a27c",0,-.1,0,{trim:3});
    m.box(2.6,2.3,2.2,green,0,.1,0);
    if(near)for(let j=1;j<11;j++)m.box(2.64,.02,2.24,edge,0,.1+j*.21,0);
    m.roof(3.3,.7,2.9,"#7f9d8c",0,2.4,0);
    m.pane(.9,1,"#3d4d55",-.5,1.05,1.13,{trim:5});m.box(1.3,.08,.4,"#e6e2d2",-.5,.98,1.25);
    m.pane(.7,1.9,"#8aa896",.75,.12,1.13);
  }
  function sentry(m){
    const grey="#8b9096";
    m.box(1.05,2.3,1.05,grey,0,.1,0,{tx:.9,tz:.9});m.box(1.4,.12,1.4,"#7b8086",0,-.02,0);
    m.box(1.2,.12,1.2,"#7b8086",0,2.4,0);m.box(1.1,.34,1.1,grey,0,2.52,0,{tx:.55,tz:.55});
    m.pane(.62,1.9,"#2a2c2f",0,.14,.535);
  }
  const doorway=(m,x,y,z,ry,near)=>{                    // brown doors of the rooms along the yard
    m.box(1.9,2.75,.16,pale,x,y,z,{ry,trim:3});
    const [a,b]=turn(0,.1,ry);
    m.box(1.36,2.35,.1,brown,x+a,y,z+b,{ry,trim:2});
    if(near){const [c,d]=turn(0,.17,ry);m.box(.04,2.3,.04,"#3b2a26",x+c,y,z+d,{ry});}
  };
  function build(){
    lettering();
    const low=(u,v)=>ditch(v);
    ring(inner,(a,b,i)=>{
      if(i)return wall(a,b,inwards(inner,a,b),low,(u,v)=>crest(v));
      // The front leaves its doorway open.
      const high=()=>23.2,more={parapet:.6};
      for(const [p,q] of [[-55,door-1.7],[door+1.7,17.5]]){
        wall([p,1.8],[q,1.8],-1,low,high,more);
        const n=Math.ceil((q-p)/15),w=(q-p)/n;
        for(let k=0;k<n;k++){const u=p+(k+.5)*w;put(u,1.86,0,m=>masonry(m,true,u,w),m=>masonry(m,false,u,w));}
      }
    });
    put(door,1.8,0,m=>front(m,true),m=>front(m,false));
    // The passage under the earth, from the door to the yard, with the ground of the fort on its roof.
    for(const s of sides)block(door+s*2,-8.9,.8,21.4,0,14,23.2);
    block(door,1.3,3.4,1,0,sill+3.15,23.8);
    plat(door,-9.2,11,21.8,0,23.23);plat(door,-.2,2.6,4,0,sill);
    const passage=(m,near)=>{
      for(const s of sides)m.box(.6,6.6,21,"#c4a273",s*1.9,16.6,0,{trim:1});
      m.box(11,.5,21.8,earth,0,22.75,0,{glow:7});
      const n=near?10:5;
      m.room(n*4,n*6);
      for(let i=0;i<n;i++){
        const k=m.n,p=t=>[-1.62*Math.cos(t*Math.PI/n),19.6+1.55*Math.sin(t*Math.PI/n)];
        for(const [t,z] of [[i,-10.5],[i+1,-10.5],[i+1,10.5],[i,10.5]])m.v(...p(t),z,150,122,86,7);
        m.t(k,k+2,k+1);m.t(k,k+3,k+2);
      }
      m.box(3.2,1.6,.5,stone,0,21.15,-10.3,{trim:1});
      if(near)for(const z of [-6,2])m.blob(.13,.16,.13,"#ffd9a0",0,20.9,z,{rough:0,glow:NIGHT});
    };
    put(door,-9.2,0,m=>passage(m,true),m=>passage(m,false));
    ring(outer,(a,b,i)=>{
      const top=(u,v)=>around(u,v),more={rough:true,coping:false},side=-inwards(outer,a,b);
      if(i)return wall(a,b,side,low,top,more);
      wall(a,[-9,7],side,low,top,more);wall([-9,7],[door-3.4,7],side,low,()=>20.6,more);
      wall([door-3.4,7],[door+3.4,7],side,low,()=>sill-.05,more);wall([door+3.4,7],b,side,low,top,more);
    });
    ring(yard,(a,b)=>{
      const side=-inwards(yard,a,b),top=(u,v)=>v<-42?22:crest(v),foot=(u,v)=>yardY(v)-.2;
      if(a[1]===-19.7&&b[1]===-19.7){
        wall(a,[door-1.62,-19.7],side,foot,top,{bedrock:.2});wall([door+1.62,-19.7],b,side,foot,top,{bedrock:.2});
      }else wall(a,b,side,foot,top,{lid:v0(a,b)?5:6,bedrock:.2});
    });
    // Three small forts at the corners guard the ditch.
    for(const [u,v,w,d,y] of [[-18,-65.4,4.6,5.4,15.8],[-56,-55,5.6,5,16.3],[20,-51.8,5,5.4,16.8]]){
      const foot=ditch(v);
      block(u,v,w,d,0,foot-1,y);plat(u,v,w,d,0,y);
      put(u,v,0,m=>{m.box(w,y-foot+.6,d,stone,0,foot-.6,0,{trim:1});m.box(w+.2,.2,d+.2,pale,0,y-.1,0,{trim:1});
        for(const s of sides)for(const e of [-1.2,1.2])m.box(.16,.5,.1,"#231d1a",e,foot+1.4,s*(d/2+.01));});
    }
    // The bridge, and the steps beside it down into the ditch.
    plat(door,4.7,2.7,6.8,0,sill);
    for(const s of sides)block(door+s*1.36,4.6,.08,5.4,0,sill-.2,sill+1.1);
    put(door,1.9,0,m=>bridge(m,true),m=>bridge(m,false));
    const steps=(u,v,n,run,rise,from,w,dir)=>{
      for(let k=0;k<n;k++)W3D.mass(...world(u+dir*(k+.5)*run,v),run+.02,w,O.ry,from-1.4,from+(k+1)*rise);
      put(u+dir*n*run/2,v,0,m=>{
        for(let k=0;k<n;k++)m.box(run+.02,(k+1)*rise+.8,w,k%2?stone:"#d9b98a",dir*(k+.5-n/2)*run,from-.8,0,{trim:3});
        for(const h of [.55,1])m.beam([-dir*n*run/2,from+h,w/2-.06],[dir*n*run/2,from+n*rise+h,w/2-.06],.028,iron);
        for(let k=0;k<=n;k+=4)m.beam([dir*(k-n/2)*run,from+k*rise-.1,w/2-.06],[dir*(k-n/2)*run,from+k*rise+1,w/2-.06],.028,iron);
      });
    };
    steps(-8.2,6.1,10,.6,.3,15.4,1.5,1);
    plat(-1.5,6.1,1.5,1.6,0,18.4);
    put(-1.5,6.1,0,m=>m.box(1.5,.2,1.6,stone,0,18.2,0,{trim:3}));
    steps(-26.2,-24.1,20,.56,.312,17,1.7,-1);
    // The gun looks north over its parapet, with a loading room under each side.
    put(-18,-42.6,0,m=>{m.y+=19;gun(m,true);m.y-=19;},m=>{m.y+=19;gun(m,false);m.y-=19;});
    block(-18,-41.6,2.9,9.6,0,19,21.8);block(-18,-36.6,3.4,1.5,0,19,21.3);
    put(-18,-49,0,m=>{
      m.box(8,.5,3,"#cbbfa5",0,21.62,-.4,{trim:3});
      for(const s of sides){m.box(1.6,1.9,.2,"#23272a",s*3.9,19.2,3.2,{ry:-s*.42});m.box(1.9,.3,.36,"#23272a",s*3.9,19,3.2,{ry:-s*.42});}
    });
    // Worn concrete on the floor of the yard, up the slope and round the gun.
    put(-17.5,-30,0,m=>{
      const c=rgbOf("#c9bda2"),n=9;
      m.box(41.4,.2,4.6,"#c9bda2",.2,16.84,8,{trim:3});m.box(11,.2,16.5,"#c9bda2",-.5,18.84,-9.6,{trim:3});
      m.room(2*(n+1),6*n);
      for(let i=0;i<=n;i++){const v=-24.3-i*.8;for(const s of sides){const k=m.v(-.5+s*5.5,yardY(v)+.05,v+30,...c,24);if(i&&s>0){m.t(k-3,k-2,k);m.t(k-3,k,k-1);}}}
    });
    // Rooms along both sides of the yard.
    for(const [u,v,ry] of [[-34,-19.9,Math.PI],[-29,-19.9,Math.PI],[-24,-19.9,Math.PI],[-19,-19.9,Math.PI],[-14,-19.9,Math.PI],[-9,-19.9,Math.PI],[-4,-19.9,Math.PI],
      [-9,-24.8,0],[-4,-24.8,0],[1,-24.8,0],[-23.3,-33,Math.PI/2],[-12.7,-33,-Math.PI/2],[-12.7,-28.5,-Math.PI/2]]){
      const y=yardY(v);
      put(u,v,ry,m=>doorway(m,0,y-.05,0,0,true),m=>doorway(m,0,y-.05,0,0,false));
    }
    // Rails round the pit of the gun and over the yard.
    for(const [a,b] of [[[-24.4,-42],[-24.4,-26]],[[-11.6,-42],[-11.6,-26]],[[-37,-18.7],[2.5,-18.7]],[[-11,-26],[3,-26]]]){
      const l=Math.hypot(b[0]-a[0],b[1]-a[1]),ry=-Math.atan2(b[1]-a[1],b[0]-a[0]),u=(a[0]+b[0])/2,v=(a[1]+b[1])/2,y=crest(v)+.03;
      block(u,v,l,.08,ry,y-.3,y+1.05);
      put(u,v,ry,m=>{
        for(let i=0;i<=l/2;i++)m.beam([i*2-l/2,y-.1,0],[i*2-l/2,y+1.05,0],.03,iron);
        for(const h of [.55,1.05])m.beam([-l/2,y+h,0],[l/2,y+h,0],.026,iron);
      });
    }
    put(9,-3.4,0,m=>{m.cyl(.07,.05,8,8,"#e8e4da",0,23,0);m.malteseFlag(0,29.3,0,2.4,1.6);});
    // Rock and boulders on both banks of the drive, the sentry box, and low plants on the earth.
    for(let i=0;i<24;i++){
      // Boulders keep to the edge of the drive, and leave the view of the door open.
      const s=i%2?1:-1,h=hash2(i,5),d=2+Math.floor(i/2)*1.5;
      let a=drive.length-1,left=d;
      while(a>1&&left>Math.hypot(drive[a][0]-drive[a-1][0],drive[a][1]-drive[a-1][1]))left-=Math.hypot(drive[a][0]-drive[a-1][0],drive[a][1]-drive[--a][1]);
      const [p,q]=drive[a],[e,f]=drive[a-1],l=Math.hypot(e-p,f-q),t=left/l,w=s*(3.5+h*.8);
      const u=lerp(p,e,t)-(f-q)/l*w,v=lerp(q,f,t)+(e-p)/l*w;
      if(v<8.4||Math.abs(u-door)<2.7)continue;
      const [x,z]=world(u,v),y=groundH(x,z);
      W3D.put(x,z,m=>maltaStone.megalith(m,true,0,-.5,0,1.7+h,1.5+1.2*hash2(i,8),1.2,h*3,i,rock,{laid:true,fine:0}),m=>maltaStone.megalith(m,false,0,-.5,0,1.7+h,1.5+1.2*hash2(i,8),1.2,h*3,i,rock,{laid:true,fine:0}),{y});
      W3D.round(x,z,.75,1.4,y);
    }
    {const [x,z]=world(door+2,12.4);W3D.put(x,z,sentry,null,{y:groundH(x,z),ry:O.ry+.1});W3D.round(x,z,.62,2.6);}
    for(let i=0;i<(LOW?40:110);i++){
      const u=lerp(-50,14,hash2(i,31)),v=lerp(-58,-3,hash2(i,32));
      if(off(yard,u,v)<6.4||off(inner,u,v)>-6.4)continue;
      const [x,z]=world(u,v);
      W3D.put(x,z,m=>{m.tuft(0,0,0,.36+.25*hash2(i,33),"#7b8450","#b9b277");},null,{y:groundH(x,z)-.03});
    }
    // At the road: gate, ticket hut and the two old guns that greet a visitor.
    const [a,b]=[drive[0],drive[1]].map(([u,v])=>world(u,v)),dir=Math.atan2(a[0]-b[0],a[1]-b[1]);
    const by=(t,s)=>{const [p,q]=turn(s,-t,dir);return [a[0]+p,a[1]+q];};
    {const [x,z]=by(0,0),y=groundH(x,z);W3D.put(x,z,m=>gate(m,true),m=>gate(m,false),{y,ry:dir});
      for(const s of sides){W3D.block(...by(0,s*2.75),.9,.9,dir,y-1,y+2.8);W3D.block(...by(0,s*6.7),7,.4,dir,y-1,y+2.2);}}
    {const [x,z]=by(5.4,-5.6),y=groundH(x,z);W3D.put(x,z,m=>kiosk(m,true),m=>kiosk(m,false),{y,ry:dir+Math.PI/2});W3D.block(x,z,2.8,2.5,dir,y-1,y+3);}
    for(const s of sides){
      const [x,z]=by(17,s*5.4),y=groundH(x,z);
      W3D.put(x,z,m=>fieldGun(m,true),m=>fieldGun(m,false),{y,ry:dir+Math.PI+s*.12});W3D.block(x,z,1.3,3,dir,y-1,y+1.5);
    }
  }
  const v0=(a,b)=>Math.min(a[1],b[1])<-42;
  const covers=(x,z)=>x>44430&&x<44550&&z>22755&&z<22865&&inPoly(outer,...local(x,z));
  return {level,build,covers};
})();
