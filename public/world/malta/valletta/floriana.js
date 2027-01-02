// Floriana between Pjazza Tritoni and the church of St Publius. One straight line runs through all of it: the palm
// promenade, the Independence Monument, two old stone arches, and the long garden called the Mall (il-Maglio). South of
// the garden lies the paved field of the granaries, and south of that Pjazza Papa Ġwanni XXIII and Triq Sant'Anna.
//
// Places were read from the aerial photograph of 2018 and OpenStreetMap, the way things look from open photographs of
// 2017 to 2026 (see docs/MALTA-VALLETTA.md). Most of it is written in the measures of the line itself: s runs from
// the arches towards the church, t across, to the side of the granaries.
"use strict";
const floriana=(()=>{
  const start=[42146.2,22831.75], S=[-.7685,.6398], T=[.6398,.7685];
  const at=(s,t)=>[start[0]+s*S[0]+t*T[0],start[1]+s*S[1]+t*T[1]];
  const where=(x,z)=>{ const a=x-start[0],b=z-start[1]; return [a*S[0]+b*S[1],a*T[0]+b*T[1]]; };
  // How a thing is turned so that its front (+z) looks along the line or across it.
  const TO_VALLETTA=Math.atan2(-S[0],-S[1]), TO_CHURCH=TO_VALLETTA+Math.PI, TO_SQUARE=Math.atan2(T[0],T[1]), FROM_SQUARE=TO_SQUARE+Math.PI;
  const both=[-1,1];
  const near=(x,z,reach)=>Math.abs(x-42130)<reach && Math.abs(z-22900)<reach;
  const stone="#d3bd97", pale="#e3d3b2", worn="#b9a581", lava="#55565a", iron="#23282a", green="#2c4238";
  const inside=(pts,x,z)=>{
    let odd=false;
    for(let i=0,j=pts.length-1;i<pts.length;j=i++) {
      const [a,b]=pts[i],[c,d]=pts[j];
      if(b>z!==d>z && x<(c-a)*(z-b)/(d-b)+a) odd=!odd;
    }
    return odd;
  };
  const strip=(s0,s1,t0,t1)=>[at(s0,t0),at(s1,t0),at(s1,t1),at(s0,t1)];

  // ---------- the plan ----------
  const MALL=[-.5,319.5,-15.4,15.6];
  // The two long walks of the garden, with a row of beds between them, and the walks that cross it.
  const WALKS=[[-8.2,-2.9],[1.1,6.6]], CROSSINGS=[[0,28],[58.5,68],[95.5,110],[146,154],[192,207],[244.5,247.5],[281,290]];
  const BEDS=[[28,58.5],[68,95.5],[110,146],[154,192],[207,244.5],[247.5,281]];
  const MIDDLE=[-2.9,1.1];
  // Walks that lead out to the streets on either side.
  const EXITS=[[62.5,66.5,-15.6,-8],[145.5,150.5,6,15.8],[196,205,-15.8,15.8],[245.5,250,6,15.8],[-.5,9,-8.2,6.6]];
  // The promenade: paved, with four rows of narrow beds along it.
  const PROMENADE=[[42185,22781.2],[42276.4,22704.6],[42284.8,22714.4],[42293.6,22721.9],[42296.3,22728.2],[42202,22798.3],[42193,22799.6],[42184.4,22791.1]];
  const ROWS=[-12.3,-6.6,2.9,8.2], ROW_ENDS=[-171,-62], CHRIST=[-141.7,-2.4];
  const SQUARE=[[42143.7,22867.4],[42102.2,22901.4],[42006.3,22978.4],[42044.7,23022.9],[42166.8,22920.9],[42161.4,22887.9],[42154.8,22879.9]];
  const POPE=[[42116,22974],[42143.1,22951.3],[42166.4,22978.9],[42184.4,23000.2],[42151.8,23027.5],[42135,23008]];
  const GARDEN=[[42298.1,22731.7],[42307,22731.9],[42313.6,22736.7],[42315,22742.2],[42312.6,22796.4],[42312.9,22812.1],[42292,22811.5],[42290.7,22811.8],[42273.6,22815.1],[42246.2,22776.2]];
  const FLOWERS=[[[42277,22766.4],[42268.2,22776.4],[42271.4,22780.4]],[[42302.5,22767],[42296.1,22790.7],[42302.3,22791]]];
  const OVAL=[[42310.8,22891.5],[42321.6,22892.2],[42327.3,22899.3],[42327.8,22908.6],[42322.8,22917.7],[42308,22932.4],[42295.6,22939.4],[42286.8,22939.8],[42279.9,22934.7],[42277.8,22925.6],[42281.3,22916.7],[42296.8,22901.2]];
  const VERGES=[[[42288,22914.5],[42307,22897.6],[42309,22899.8],[42290,22917]],[[42302.8,22931],[42321.5,22914],[42323,22916],[42304.4,22933]],
    [[42280,22924],[42285.6,22918.6],[42287.6,22925.4],[42281.6,22931.6]],[[42286,22936.6],[42294,22929.6],[42300,22934],[42293.6,22938.6]]];
  // The strip between the two lanes of Triq Sant'Anna, as wide as the map leaves it.
  const PALMS=[[42088.3,23103.4],[42163.7,23036.9],[42201.4,23003.9],[42217.6,22989.7],[42240.4,22970],[42252,22959.6]];

  function area(g,pts,color) {
    g.fillStyle=color;g.beginPath();
    for(const [x,z] of pts) g.lineTo(x,z);
    g.closePath();g.fill();
  }
  const PAVED="#ff0080", SOIL="#ff0000", LAWN="rgb(0,100,0)";
  function paving(g,x,z) {
    if(!near(x,z,560)) return;
    area(g,[[-17.4,-2],[19.5,-2],[19.5,15.2],[-17.4,15.2]].map(p=>stPublius.world(...p)),PAVED);area(g,SQUARE,PAVED);area(g,POPE,PAVED);
    const [s0,s1,t0,t1]=MALL;
    area(g,strip(s0,s1,t0,t1),SOIL);
    for(const [a,b] of WALKS) area(g,strip(s0,290,a,b),PAVED);
    for(const [a,b] of CROSSINGS) area(g,strip(a,b,-8.2,6.6),PAVED);
    for(const e of EXITS) area(g,strip(...e),PAVED);
    // Around the Independence Monument, up to the promenade.
    area(g,strip(-26,s0,-13,14.5),PAVED);
    area(g,PROMENADE,PAVED);
    for(const t of ROWS) area(g,strip(...ROW_ENDS,t-.8,t+.8),SOIL);
    area(g,circle(...at(...CHRIST),3.9,14),SOIL);
    area(g,GARDEN,LAWN);
    g.strokeStyle=PAVED;g.lineWidth=2.6;g.lineJoin="round";
    for(const path of [[[42300.2,22743.5],[42278.2,22796.1],[42282.6,22799.6],[42283.7,22803.5],[42316.9,22802.9]],[[42278.2,22796.1],[42269.8,22797.7],[42250.9,22775.7],[42246.2,22778.6]]]) {
      g.beginPath();for(const [a,b] of path) g.lineTo(a,b);g.stroke();
    }
    area(g,circle(42275.2,22804,5.2,16),PAVED);
    for(const bed of FLOWERS) area(g,bed,SOIL);
    area(g,OVAL,PAVED);for(const v of VERGES) area(g,v,LAWN);
  }
  const circle=(x,z,r,n)=>Array.from({length:n},(_,i)=>[x+r*Math.cos(i*TAU/n),z+r*Math.sin(i*TAU/n)]);
  // Where nothing may grow or be put up at random (malta/streets/canopy.js). Trees of the survey stay in the beds.
  function holds(x,z) {
    if(!near(x,z,300)) return false;
    const [s,t]=where(x,z);
    if(s>-26 && s<MALL[1] && t>MALL[2] && t<MALL[3]) {
      if(s<1) return true;
      if(EXITS.some(([a,b,c,d])=>s>a-.6 && s<b+.6 && t>c-.6 && t<d+.6)) return true;
      if(t<-8.9 || t>7.3) return false;
      return s<290;
    }
    if(inside(PROMENADE,x,z) || inside(SQUARE,x,z) || FLOWERS.some(f=>inside(f,x,z)) || VERGES.some(f=>inside(f,x,z))) return true;
    if(Math.hypot(x-42275.2,z-22804)<6.5 || Math.hypot(x-42308.6,z-22910.8)<8) return true;
    if(inside(POPE,x,z)) return Math.hypot(x-42150,z-22968)>17;
    // The palms on the central strip of Triq Sant'Anna take the place of its trees.
    return beside(PALMS,x,z)<3.6;
  }
  const beside=(line,x,z)=>line.reduce((best,[c,d],i)=>{
    if(!i) return best;
    const [a,b]=line[i-1],p=c-a,q=d-b,t=clamp(((x-a)*p+(z-b)*q)/(p*p+q*q),0,1);
    return Math.min(best,Math.hypot(x-a-t*p,z-b-t*q));
  },1e9);
  // Ground without the garden walls, hedges and barriers that streets elsewhere get: the open front of the church, the
  // sides of the squares and the palm row.
  const FRONT=[[42006.3,22978.4],[42044.7,23022.9],[42036,23037],[42016,23046],[41990,23015],[41994,22988]];
  function clear(x,z) {
    if(!near(x,z,300)) return false;
    const [s,t]=where(x,z);
    return s>-26 && s<MALL[1] && t>-19 && t<21 || inside(FRONT,x,z) || inside(SQUARE,x,z) || inside(POPE,x,z) || inside(GARDEN,x,z) || inside(OVAL,x,z) || beside(PALMS,x,z)<5;
  }

  // ---------- small parts ----------
  const put=(x,z,draw,o)=>W3D.put(x,z,m=>draw(m,true),m=>draw(m,false),o);
  // A band that follows the ground between two points: a kerb, a stripe in the paving, a low wall.
  function band([ax,az],[bx,bz],{w=.24,h=.14,col=lava,tag=24,foot=.12,far=true,joint=0}={}) {
    const whole=Math.hypot(bx-ax,bz-az), parts=Math.ceil(whole/20);
    for(let k=0;k<parts;k++) {
      const p=t=>[lerp(ax,bx,(k+t)/parts),lerp(az,bz,(k+t)/parts)], [x,z]=p(.5), base=groundH(x,z);
      const nx=-(bz-az)/whole*w/2,nz=(bx-ax)/whole*w/2, l=whole/parts;
      const draw=close=>m=>{
        const n=Math.max(1,Math.round(l/(close && !LOW && joint||2.6))),[r,g,b]=rgbOf(col);
        for(let i=0;i<n;i++) {
          const gap=joint && close?.012/l:0,tone=joint?.9+.2*hash2(i+k*31,Math.round(ax)):1;
          m.room(8,24);
          const f=m.n;
          for(const t of [i/n+gap,(i+1)/n-gap]) {
            const [u,v]=p(t);
            for(const e of both) for(const top of [0,1]) {
              const X=u+e*nx,Z=v+e*nz,q=tone*(top?1:.8);
              m.v(X-x,groundH(X,Z)-base+(top?h:-foot),Z-z,r*q,g*q,b*q,tag);
            }
          }
          // 0 1: left foot and top at the near end, 2 3: right, 4-7: the far end.
          for(const [a,c,d,e] of [[1,3,7,5],[0,1,5,4],[3,2,6,7],[0,2,3,1],[5,7,6,4]]) { m.t(f+a,f+c,f+d);m.t(f+a,f+d,f+e); }
        }
      };
      W3D.put(x,z,draw(true),far?draw(false):null,{ry:0,y:base});
    }
  }
  // Railings of upright bars between two points, on the ground or on a wall.
  function railing(a,b,{lift=0,h=1,col=iron,step=.15,spikes=true}={}) {
    const l=Math.hypot(b[0]-a[0],b[1]-a[1]),x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,ry=Math.atan2(-(b[1]-a[1]),b[0]-a[0]);
    put(x,z,(m,close)=>{
      for(const y of [.12,h-.14]) m.box(l,.035,.035,col,0,lift+y,0);
      const n=Math.max(1,Math.round(l/(close?step:step*4)));
      for(let i=0;i<=n;i++) m.box(close?.018:.03,h,.018,col,-l/2+i*l/n,lift,0,spikes?{tx:.4}:{});
    },{ry,hug:lift?undefined:0});
    W3D.block(x,z,l,.12,ry,groundH(x,z)-.3,groundH(x,z)+lift+h,false);
  }
  // Low hoops of iron that overlap, around a round bed or basin.
  const hoops=(r,n,h,col)=>(m,close)=>{
    const p=(i,y)=>[r*Math.cos(i*TAU/n),y,r*Math.sin(i*TAU/n)], arc=close?5:2;
    for(let i=0;i<n;i+=close?1:2) {
      for(let k=0;k<arc;k++) { const q=t=>p(i+1.9*(.5-.5*Math.cos(Math.PI*t)),h*(.62+.38*Math.sin(Math.PI*t))); m.beam(q(k/arc),q((k+1)/arc),.011,col); }
      for(const e of [0,1.9]) m.beam(p(i+e,0),p(i+e,h*.62),.011,col);
    }
    for(let i=0;i<n;i++) m.beam(p(i,.1),p(i+1,.1),.012,col);
  };
  // Slatted bench on cast legs. It looks along +z.
  const bench=(wood,leg)=>(m,close)=>{
    for(const e of [-.72,0,.72]) {
      m.box(.05,.42,.46,leg,e,0,.02,{tz:.86});m.beam([e,.4,-.2],[e,.9,-.32],.024,leg);
      if(close && e) m.beam([e,.62,-.24],[e,.62,.2],.02,leg);
    }
    if(!close) { m.box(1.8,.05,.46,wood,0,.42,.02);m.box(1.8,.4,.05,wood,0,.52,-.27);return; }
    for(let i=0;i<5;i++) m.box(1.8,.034,.075,wood,0,.42,-.17+.095*i);
    for(let i=0;i<4;i++) m.box(1.8,.07,.03,wood,0,.52+.105*i,-.235-.026*i);
  };
  function sit(x,z,ry,make) {
    put(x,z,LOW?m=>make(m,false):make,{ry,hug:.1});
    W3D.block(x,z,1.84,.56,ry,groundH(x,z)-.3,groundH(x,z)+.5,false);
    W3D.seats(x,z,groundH(x,z)+.46,ry,[[-.5,.06,0],[.42,.06,0]]);
  }
  const bin=m=>{ m.cyl(.27,.29,.98,14,iron,0,0,0,{glow:30});m.cyl(.32,.32,.05,14,"#343a3c",0,.94,0,{glow:30});m.cyl(.3,.12,.16,14,iron,0,.99,0,{glow:30}); };
  function lump(m,x,z,r,h,col,close) {
    if(close) m.blob(r,h,r,col,x,h*.72,z);
    else m.blob(r*.95,h*.95,r*.95,"#4c5c30",x,h*.7,z,{glow:24,rough:.3});
  }

  // ---------- the granaries ----------
  // Every pit is closed by a round stone on a ring. The ring numbers follow the rows on the aerial photograph.
  const LIDS=[[42144.6,22872.6],[42145.9,22884.1],[42147.9,22896.1],[42159.3,22900.1],[42161.3,22912.1]].flatMap(([x,z])=>
    Array.from({length:14},(_,i)=>[x-9.55*i,z+7.95*i])).filter(([x,z])=>inside(SQUARE,x,z) && inside(SQUARE,x-2.2,z+1.6) && inside(SQUARE,x+1.4,z+1.6));
  const POPE_LIDS=[[42153,22999.5],[42161.6,23007.4],[42147.6,23005.6],[42156.4,23015.4],[42168.6,22999.6]];
  function lid(seed) {
    const r0=1.36+.18*hash2(seed,3),r1=.78+.12*hash2(seed,4),h=.3+.16*hash2(seed,5),tone=.92+.16*hash2(seed,6);
    return (m,close)=>{
      const n=!close?8:LOW?14:26,[r,g,b]=rgbOf("#c8b793");
      const wave=(i,k)=>close?1+.045*Math.sin(i*2.1+seed)+.03*Math.sin(i*5.3+k):1;
      const rows=[[r0,-.12,.8],[r0,.07,.92],[r0*.93,.15,1],[r1*1.09,.2,.94],[r1*1.02,.24,.7],[r1,.3,.86],[r1*1.02,.2+h*.7,.94],[r1*.97,.2+h,1.04],[0,.215+h,1.02]];
      m.room(n*rows.length,n*rows.length*6);
      const f=m.n;
      for(const [j,[q,y,k]] of rows.entries()) for(let i=0;i<n;i++) {
        const w=wave(i,j),moss=close && j===4?.75:1, a=k*tone*(.95+.1*hash2(i+j*17,seed));
        m.v(q*w*Math.sin(i*TAU/n),y+(j>1&&close?.012*Math.sin(i*3+j):0),q*w*Math.cos(i*TAU/n),r*a*moss,g*a*(moss<1?.86:1),b*a*moss,24);
      }
      for(let j=1;j<rows.length;j++) for(let i=0;i<n;i++) { const p=f+(j-1)*n+i,q=f+(j-1)*n+(i+1)%n; m.t(p,q,p+n);m.t(q,q+n,p+n); }
    };
  }
  // A tall post of green cast iron with a crown of five lanterns.
  function lantern5(m,close) {
    const n=close?12:6, base="#31564a";
    m.cyl(.36,.3,.16,8,base,0,0,0,{glow:30});m.cyl(.24,.2,.85,8,base,0,.16,0,{glow:30});m.cyl(.26,.26,.07,8,base,0,1.01,0,{glow:30});
    m.cyl(.085,.062,3.9,n,green,0,1.08,0,{glow:30});
    for(const y of [1.5,3.1,4.6]) m.cyl(.12,.12,.08,n,green,0,y,0,{glow:30});
    const light=(x,y,z)=>{
      m.cyl(.1,.2,.42,6,"#e9e3cf",x,y,z,{glow:NIGHT});
      if(!close) return m.cyl(.23,.03,.24,6,green,x,y+.42,z,{glow:30});
      for(let i=0;i<6;i++) { const a=i*TAU/6; m.beam([x+.105*Math.cos(a),y,z+.105*Math.sin(a)],[x+.21*Math.cos(a),y+.42,z+.21*Math.sin(a)],.011,green,{glow:30}); }
      m.cyl(.24,.09,.16,6,green,x,y+.42,z,{glow:30});m.cyl(.09,.02,.17,6,green,x,y+.58,z,{glow:30});m.cyl(.06,.1,.05,6,green,x,y-.05,z,{glow:30});
    };
    light(0,5.45,0);m.cyl(.05,.04,.5,6,green,0,4.98,0,{glow:30});
    for(let i=0;i<4;i++) {
      const a=i*TAU/4+.4,p=(r,y)=>[r*Math.cos(a),y,r*Math.sin(a)];
      for(const [q,w] of [[p(.05,4.5),p(.36,4.38)],[p(.36,4.38),p(.6,4.52)],[p(.6,4.52),p(.62,4.78)]]) m.beam(q,w,.02,green,{glow:30});
      light(...p(.62,4.82));
    }
  }
  const globes=(m,close)=>{
    m.cyl(.2,.13,.5,8,"#3a2f2c",0,0,0,{glow:30});m.cyl(.055,.045,3.1,8,"#3a2f2c",0,.5,0,{glow:30});
    for(let i=0;i<4;i++) {
      const a=i*TAU/3,x=i<3?.42*Math.cos(a):0,z=i<3?.42*Math.sin(a):0,y=i<3?3.62:3.95;
      if(i<3) m.beam([0,3.2,0],[x,y-.2,z],.018,"#3a2f2c",{glow:30});
      m.blob(.2,.2,.2,"#f3efe4",x,y,z,{glow:NIGHT,rough:0});
    }
  };
  function square() {
    for(const [i,[x,z]] of [...LIDS,...POPE_LIDS].entries()) {
      put(x,z,lid(i+1),{hug:0});
      W3D.mass(x,z,1.3,1.3,i,groundH(x,z)-.3,groundH(x,z)+.47);
    }
    for(const [x,z] of [[42123.2,22922.7],[42084.6,22954.6],[42046.6,22986.4]]) {
      put(x,z,lantern5);W3D.round(x,z,.3,5);W3D.streetLamp(x,groundH(x,z)+5.1,z,{r:21,k:1.25});
    }
    // Round oleanders along the road of the garden, with black benches and bins between them.
    const [ax,az]=[42138.2,22875.2],[bx,bz]=[42013.4,22977.2],l=Math.hypot(bx-ax,bz-az),n=21;
    for(let i=0;i<=n;i++) {
      const p=t=>[lerp(ax,bx,(i+t)/n),lerp(az,bz,(i+t)/n)],[x,z]=p(0),r=.85+.3*hash2(i,81);
      put(x,z,(m,close)=>lump(m,0,0,r,r*.88,i%3?"#6f8743":"#7f9650",close),{hug:0});W3D.round(x,z,r*.6,1);
      if(i===n) break;
      const [u,v]=p(.5);
      if(i%4===3) { put(u,v,bin,{hug:.1});W3D.round(u,v,.3,1); }
      else sit(u,v,i%2?TO_SQUARE:FROM_SQUARE,bench("#2d3232",iron));
    }
    for(let i=0;i<11;i++) {
      const x=lerp(42157,42052,i/10),z=lerp(22926.5,23014.5,i/10);
      sit(x,z,FROM_SQUARE,bench("#2d3232",iron));
    }
    // Pjazza Papa Ġwanni XXIII: Grand Master de Vilhena before a curved wall, under the ficus trees.
    const [vx,vz]=[42139.6,22977],y=groundH(vx,vz);
    put(vx,vz,vilhena,{ry:TO_SQUARE,y});
    for(const [w,h] of [[5,.17],[4.3,.34],[3.6,.51]]) W3D.mass(vx,vz,w,w*.86,TO_SQUARE,y-.4,y+h);
    W3D.block(vx,vz,1.7,1.7,TO_SQUARE,y,y+6);
    for(const u of [-6,-3,0,3,6]) { const [a,b]=turn(u,-3-.045*(36-u*u)/6,TO_SQUARE);W3D.block(vx+a,vz+b,3.2,.5,TO_SQUARE,y-.5,y+1.8,false); }
    for(const [u,v] of [[-6.5,4],[6.5,4],[-8,12],[8,12]]) { const [a,b]=turn(u,v,TO_SQUARE),x=vx+a,z=vz+b; put(x,z,globes);W3D.round(x,z,.2,4);W3D.streetLamp(x,groundH(x,z)+3.8,z,{r:13}); }
    for(const [u,v,q] of [[-4.5,7,.4],[4.5,7,-.4],[-3,13,Math.PI],[3,13,Math.PI]]) { const [a,b]=turn(u,v,TO_SQUARE);sit(vx+a,vz+b,TO_SQUARE+q,bench("#5a4030",iron)); }
  }
  function vilhena(m,close) {
    for(const [w,h] of [[5,.17],[4.3,.34],[3.6,.51]]) m.box(w,.6,w*.86,h>.4?pale:stone,0,h-.6,0,{trim:3});
    m.box(2.3,.5,2.3,stone,0,.5,0,{trim:3,tx:.86,tz:.86});m.box(1.7,1.9,1.7,pale,0,1,0,{trim:3,tx:.8,tz:.8});
    m.box(1.9,.18,1.9,stone,0,2.9,0,{trim:3});m.box(1.5,.24,1.5,pale,0,3.08,0,{trim:3});
    if(close) { m.box(.9,.9,.06,"#cfc3a4",0,1.5,.83,{trim:3});for(const e of both) m.blob(.26,.5,.26,stone,e*.84,1.4,.74,{glow:24}); }
    statues.standing(m,[0,3.32,0],0,1.36,close,{col:"#4b5149",robe:false,left:"hip",right:"out",cloak:true,hair:"long"});
    // The wall behind, in five straight pieces.
    for(const u of [-6,-3,0,3,6]) {
      const v=-3-.045*(36-u*u)/6;
      m.box(3.1,1.75,.42,worn,u,-.4,v,{trim:1,ry:-u*.012});m.box(3.16,.14,.56,pale,u,1.35,v,{trim:3,ry:-u*.012});
    }
  }

  // ---------- the garden ----------
  // The two arches of the old garden gate. Behind the Independence Monument they open onto the two walks.
  function gate(m,close) {
    const W=4.1,D=1.05,r=.98,spring=3.05,top=4.45;
    for(const e of both) {
      const x=e*(W/2-.52);
      m.box(1.16,.75,D+.18,pale,x,-.25,0,{trim:3});m.box(1.04,top-.3,D,stone,x,.45,0,{trim:1});
      for(const s of both) { m.box(.7,3.2,.12,pale,x+e*.08,.5,s*(D/2+.03),{trim:3});m.box(.86,.24,.22,pale,x+e*.08,3.7,s*(D/2+.03),{trim:3}); }
      m.box(.3,.2,D+.1,pale,e*(r+.06),spring-.14,0,{trim:3});
    }
    // Stones of the arch, fan by fan.
    const n=close?14:7,[R,G,B]=rgbOf(stone);
    for(const s of both) {
      m.room((n+1)*2,n*6);
      const f=m.n;
      for(let i=0;i<=n;i++) { const t=Math.PI*i/n; m.v(Math.cos(t)*r,spring+Math.sin(t)*r,s*D/2,R,G,B,24);m.v(i===0?r+.1:i===n?-r-.1:Math.cos(t)*r,top,s*D/2,R,G,B,24); }
      for(let i=0;i<n;i++) { const a=f+2*i; if(s>0) { m.t(a,a+1,a+2);m.t(a+2,a+1,a+3); } else { m.t(a,a+2,a+1);m.t(a+2,a+3,a+1); } }
    }
    m.room((n+1)*2,n*6);
    const f=m.n;
    for(let i=0;i<=n;i++) { const t=Math.PI*i/n; for(const s of both) m.v(Math.cos(t)*r,spring+Math.sin(t)*r,s*D/2,R*.7,G*.7,B*.7,24); }
    for(let i=0;i<n;i++) { const a=f+2*i; m.t(a,a+2,a+1);m.t(a+1,a+2,a+3); }
    m.box(W+.1,.55,D+.1,stone,0,top,0,{trim:3});m.box(W+.5,.16,D+.5,pale,0,top+.55,0,{trim:3});m.box(W+.95,.2,D+.9,worn,0,top+.71,0,{trim:3});
    // A coat of arms among trophies under a crown.
    const y=top+.9;
    m.box(2.9,.22,.62,pale,0,y,0,{trim:3});
    m.blob(.56,.68,.3,pale,0,y+.82,0,{glow:24});m.blob(.4,.5,.36,stone,0,y+.84,.03,{glow:24});
    m.box(.42,.24,.36,pale,0,y+1.42,0,{trim:3,tx:1.3});
    if(!close) { m.box(2.6,.7,.4,stone,0,y+.1,0,{trim:3,tx:.3});return; }
    for(const e of both) for(let i=0;i<6;i++) m.blob(.36-.035*i,.42-.055*i,.24,i%2?pale:stone,e*(.55+.22*i),y+.5-.075*i,.02,{glow:24});
    for(let i=0;i<5;i++) m.blob(.07,.12,.07,pale,(i-2)*.12,y+1.74,0,{glow:24});
  }
  // INDIPENDENZA: a woman with the flag steps free of a ribbon of bronze.
  function independence(m,close) {
    const travertine="#cdb79c",n=close?48:18;
    for(const [r,y,h] of [[4.9,0,.62],[3.3,.62,.54],[2.15,1.16,.46]]) {
      m.cyl(r,r,h+(y?0:.4),n,travertine,0,y-(y?0:.4),0,{glow:24});
      if(close) for(let i=0;i<Math.round(r*7);i++) { const a=i*TAU/Math.round(r*7); m.beam([r*Math.sin(a)*1.001,y+.02,r*Math.cos(a)*1.001],[r*Math.sin(a)*1.001,y+h-.02,r*Math.cos(a)*1.001],.007,"#8f7c66",{glow:24}); }
    }
    m.box(2.2,1.45,1.5,"#dccaa9",0,1.62,0,{trim:3});
    if(close) { vallettaSights.letters(m,"INDIPENDENZA",0,2.62,.765,.17,"#3f382e");vallettaSights.letters(m,"21 IX 1964",0,2.32,.765,.13,"#3f382e"); }
    const Y=3.07, bronze="#4c4f4a", F=statues.sculptor(m,[0,Y,0],0,1,close,true);
    // The ribbon: an upright band with three loops around it.
    F.sheet([-.3,.3].map(u=>[[u-.1,0,.12],[u,.6,.2],[u+.04,1.3,.16],[u+.02,1.9,.02],[u,2.12,-.02]]),bronze);
    const loop=(points,w)=>F.sheet([-w,w].map(e=>points.map(([u,h,v,q=0])=>[u+e*Math.sin(q),h+e*Math.cos(q),v])),bronze);
    const turns=(a0,a1,h0,h1,r0,r1,k)=>Array.from({length:close?20:9},(_,i,N=close?19:8)=>{ const t=i/N,a=lerp(a0,a1,t),r=lerp(r0,r1,t); return [r*Math.sin(a),lerp(h0,h1,t)+.16*Math.sin(3*a+k),r*Math.cos(a)*.7,.5*Math.sin(a+k)]; });
    loop(turns(-1,3.6,.2,1.2,.98,.72,0),.2);loop(turns(2.2,7.2,.55,1.95,.86,.4,1.4),.17);loop(turns(.4,4.4,.12,.5,1.05,.8,2.6),.15);
    const G=statues.standing(m,[.05,Y+1.94,0],-.12,1.3,close,{col:bronze,left:"high",right:"out",hair:"short"});
    // The flag blows back over the shoulder.
    G.sheet(Array.from({length:close?7:3},(_,j,N=close?6:2)=>Array.from({length:close?9:4},(_,i,M=close?8:3)=>{ const a=i/M,b=j/N; return [.27+.86*a,2.56-.56*b-.2*a+.05*Math.sin(7*a+2*b),.1-.5*a+.12*Math.sin(5.4*a+b)]; })),bronze);
    G.limb([[.27,1.3,.1,.018],[.27,2.62,.1,.018]],bronze);
  }
  const flagpole=m=>{ m.cyl(.09,.045,9.6,10,"#c9cccb",0,-.2,0,{glow:30});m.cyl(.16,.16,.12,10,"#9b9e9d",0,0,0,{glow:30});m.blob(.09,.09,.09,"#d8c37a",0,9.45,0,{glow:30}); };

  // Round basins: a ring of lava stone with hoops of iron, gravel, and pale stone around green water.
  function basin(jet) {
    return (m,close)=>{
      const n=close?44:16;
      const ring=(r0,r1,y0,y1,col)=>{
        const [r,g,b]=rgbOf(col),rows=[[r1,y0,.85],[r1,y1,1],[r0,y1,1],[r0,y0,.72]];
        m.room((n+1)*4,n*18);
        const f=m.n;
        for(const [q,y,k] of rows) for(let i=0;i<=n;i++) m.v(q*Math.sin(i*TAU/n),y,q*Math.cos(i*TAU/n),r*k,g*k,b*k,24);
        for(let j=1;j<4;j++) for(let i=0;i<n;i++) { const a=f+(j-1)*(n+1)+i,c=a+n+1; m.t(a,a+1,c);m.t(a+1,c+1,c); }
      };
      ring(3,3.36,-.1,.24,lava);m.cyl(3,3,.12,n,"#b09a76",0,-.06,0,{glow:24});ring(1.86,2.32,0,.36,"#d9c8a2");
      m.cyl(1.88,1.88,.03,n,"#5f8f7f",0,.2,0,{water:true});
      hoops(3.18,close?44:22,.72,iron)(m,close);
      if(!jet) return;
      m.cyl(.07,.05,.16,8,"#4c4f4d",0,.2,0,{glow:30});
      for(let i=0;i<(close?9:3);i++) { const a=i*2.4,r=.05+.012*i; m.cyl(.018,.007,1.25-.09*i,5,"#e8f3f2",r*Math.cos(a),.3,r*Math.sin(a),{glow:4}); }
    };
  }
  // A plot with lava kerbs, corner piers and iron railings, and a marble head on a column.
  function pisani(m,close) {
    for(const e of both) { m.box(5.3,.3,.3,lava,0,-.12,e*2.5,{trim:3});m.box(.3,.3,5.3,lava,e*2.5,-.12,0,{trim:3}); }
    m.box(4.7,.1,4.7,"#a98f68",0,-.04,0,{trim:3});
    for(const a of both) for(const b of both) { m.box(.62,1.05,.62,stone,a*1.75,0,b*1.75,{trim:3});m.box(.76,.16,.76,pale,a*1.75,1.05,b*1.75,{trim:3});m.box(.6,.12,.6,pale,a*1.75,1.21,b*1.75,{trim:3,tx:.7,tz:.7}); }
    const fence=(x,z,ry)=>{
      m.box(2.9,.32,.34,stone,x,0,z,{ry,trim:3});
      const c=Math.cos(ry),s=Math.sin(ry),k=close?17:5;
      for(let i=0;i<=k;i++) { const u=-1.4+2.8*i/k; m.box(.018,.85,.018,iron,x+c*u,.32,z-s*u,{tx:.4}); }
      for(const y of [.45,1]) m.box(2.86,.03,.03,iron,x,y,z,{ry});
    };
    for(const e of both) { fence(0,e*1.75,0);fence(e*1.75,0,Math.PI/2); }
    for(const [w,y,h] of [[2.1,0,.26],[1.75,.26,.26],[1.4,.52,.26]]) m.box(w,h,w,stone,0,y,0,{trim:3});
    m.box(1,1.1,1,pale,0,.78,0,{trim:3,tx:.86,tz:.86});m.box(1.12,.14,1.12,stone,0,1.88,0,{trim:3});
    if(close) m.blob(.28,.34,.08,stone,0,1.36,.46,{glow:24});
    m.cyl(.36,.3,.2,16,pale,0,2.02,0,{glow:24});m.cyl(.27,.23,1.15,close?16:8,"#e4ddcd",0,2.2,0,{glow:24});m.cyl(.24,.34,.18,16,pale,0,3.35,0,{glow:24});
    statues.bust(m,[0,3.52,0],0,1.35,close,{col:"#efeae0"});
  }
  // A tapering shaft of rose stone with a bronze half figure on top.
  const shaft=(high,hair)=>(m,close)=>{
    const rose="#cfae92";
    m.box(1.9,.22,1.9,rose,0,-.05,0,{trim:3});m.box(1.25,.95,1.25,rose,0,.17,0,{trim:3});
    m.box(.86,high,.8,rose,0,1.12,0,{trim:3,tx:.74,tz:.74});
    if(close) {
      m.box(.46,.62,.04,"#e4dfd2",0,1.4,.385,{trim:3});for(let i=0;i<5;i++) m.box(.34,.018,.045,"#77706a",0,1.5+.09*i,.386);
      const n=14; for(let i=0;i<n;i++) { const p=j=>[.24*Math.cos(j*TAU/n),.62+.24*Math.sin(j*TAU/n),.66]; m.beam(p(i),p(i+1),.045,"#4d574a",{glow:30}); }
    }
    statues.bust(m,[0,1.1+high,0],0,1.5,close,{col:"#424a44",metal:true,half:true,hair});
  };
  const marble=(m,close)=>{
    m.box(2.3,.35,2.3,pale,0,-.1,0,{trim:3});m.box(1.6,.5,1.5,"#dcd3bf",0,.25,0,{trim:3});m.box(1.15,.75,1.05,"#e6dfce",0,.75,0,{trim:3,tx:.9});
    statues.standing(m,[0,1.5,0],0,1.24,close,{col:"#e6e1d4",metal:false,robe:false,cloak:true,left:"hip",right:"chest",hair:"short"});
    if(close) m.cyl(.3,.24,.9,9,"#dcd6c6",-.34,1.5,-.2,{glow:24});
  };
  // Low plants in a bed: clipped mounds, rosemary and bare soil between them.
  function planting(s0,s1,t0,t1,seed) {
    const step=LOW?4.2:2.36;
    for(let s=s0+1.2;s<s1-.8;s+=step) {
      const i=Math.round(s*3)+seed, t=lerp(t0+.7,t1-.7,hash2(i,11)), kind=hash2(i,12);
      if(kind<.16) continue;
      const [x,z]=at(s+1.1*hash2(i,13),t), r=.42+.5*hash2(i,14);
      put(x,z,(m,close)=>{
        if(kind<.62) { lump(m,0,0,r,r*.72,["#8a9a3c","#71874a","#9aa84a","#5f7a3f"][i&3],close);if(close && kind<.34) lump(m,r*1.2,.4,r*.7,r*.5,"#7d9142",true); }
        else for(let k=0;k<(close?7:2);k++) m.tuft((hash2(i,k+20)-.5)*1.6,0,(hash2(i,k+30)-.5)*1.4,.36+.36*hash2(i,k+40),"#5f6f48",k%3?"#93a06c":"#a99bc4");
        if(close && !LOW && kind>.43) for(let j=0;j<4;j++) {
          const u=j*.26-.4, h=.32+.27*hash2(i,j), v=.36*hash2(j,i);
          m.beam([u,0,v],[u+.035,h,v],.012,"#556b38");
          m.blob(.061,.13,.061,j===3?"#efc55c":"#8277bc",u+.035,h,v);
        }
      },{hug:0});
    }
  }
  function garden() {
    const [gx,gz]=at(-8.6,-1.1),gy=groundH(gx,gz);
    put(gx,gz,independence,{ry:TO_VALLETTA,y:gy});
    for(const [r,h] of [[4.9,.62],[3.3,1.16],[2.15,1.62]]) { W3D.round(gx,gz,r,h,gy);for(let i=0;i<6;i++) W3D.plat(gx,gz,r*1.93,r*.52,i*Math.PI/6,gy+h); }
    W3D.block(gx,gz,2.2,1.5,TO_VALLETTA,gy,gy+8);
    for(const e of both) { const [x,z]=at(-7,-1.1+e*7); put(x,z,flagpole);W3D.round(x,z,.12,9); }
    // The arches stand on the two walks, with a low wall and railings to either side.
    const ends=[-15.4,-7.6,-3.5,1.75,5.85,15.6];
    for(const t of [-5.55,3.8]) {
      const [x,z]=at(.4,t),y=groundH(x,z);
      put(x,z,gate,{ry:TO_VALLETTA,y});
      for(const e of both) { const [a,b]=turn(e*1.53,0,TO_VALLETTA);W3D.block(x+a,z+b,1.1,1.1,TO_VALLETTA,y-.4,y+6); }
      W3D.block(x,z,4.1,1.1,TO_VALLETTA,y+4,y+6);
      W3D.lamp(...at(-2,t).toSpliced(1,0,y+1.1),7,"#ffc983",.85);
    }
    for(const [a,b] of [[ends[0],ends[1]],[ends[2],ends[3]],[ends[4],ends[5]]]) wall(at(.4,a),at(.4,b),true);
    // The low wall along both streets, open where a walk goes out.
    for(const side of [-1,1]) {
      const t=side<0?MALL[2]:MALL[3], gaps=EXITS.filter(e=>side<0?e[2]<-14:e[3]>15).map(e=>[e[0],e[1]]).sort((a,b)=>a[0]-b[0]);
      let from=.4;
      for(const [a,b] of [...gaps,[299,299]]) { for(let s=from;s<a-.5;s+=18) wall(at(s,t),at(Math.min(a,s+18),t),false);from=b; }
    }
    put(...at(13.9,-1.3),basin(true),{hug:0});W3D.round(...at(13.9,-1.3),3.3,.9);
    put(...at(21.8,-1.3),pisani,{ry:TO_VALLETTA});W3D.block(...at(21.8,-1.3),5.2,5.2,TO_VALLETTA,groundH(...at(21.8,-1.3))-.5,groundH(...at(21.8,-1.3))+1.5);
    put(...at(99.4,-.9),basin(false),{hug:0});W3D.round(...at(99.4,-.9),3.3,.9);
    for(const [s,t,make,ry,w] of [[104.9,-.9,shaft(1.25,"short"),TO_VALLETTA,1.9],[44.9,-.9,shaft(1.7,"short"),TO_SQUARE,1.9],[119,-.9,shaft(1.35,"short"),FROM_SQUARE,1.9],[134,-.9,shaft(2.1,"short"),TO_VALLETTA,1.9],[249.6,-.9,marble,TO_VALLETTA,2.3],[284.5,-.9,shaft(1.5,"long"),TO_VALLETTA,1.9]]) {
      const [x,z]=at(s,t);
      put(x,z,make,{ry});W3D.block(x,z,w,w,ry,groundH(x,z)-.4,groundH(x,z)+3.4);
    }
    // Kerbs of black lava around the beds, and a dark stripe down the middle of each walk.
    for(const [i,[a,b]] of BEDS.entries()) {
      const [t0,t1]=MIDDLE;
      for(const [p,q] of [[at(a,t0),at(b,t0)],[at(b,t1),at(a,t1)],[at(a,t1),at(a,t0)],[at(b,t0),at(b,t1)]]) band(p,q,{joint:1});
      planting(a,b,t0,t1,i*50);
    }
    for(const [a,b] of WALKS) band(at(10,(a+b)/2),at(290,(a+b)/2),{w:.36,h:.012,foot:.02,col:"#4b4c50",joint:.6,far:false});
    for(const [t,sides] of [[-8.2,EXITS.filter(e=>e[2]<-10)],[6.6,EXITS.filter(e=>e[3]>10)]]) {
      let from=9;
      for(const [a,b] of [...sides.map(e=>[e[0],e[1]]).sort((x,y)=>x[0]-y[0]),[290,290]]) {
        if(a>from) { band(at(from,t),at(a,t),{joint:1});planting(from,a,t<0?-14.6:7,t<0?-8.6:14.8,Math.round(t)*7); }
        from=Math.max(from,b);
      }
    }
    // Rails with scrolls around the plots of the two bronzes and of the marble figure.
    for(const s of [131,246.8]) {
      const e=s+6.2,[t0,t1]=[-2.7,.9];
      for(const [p,q] of [[at(s+.3,t0),at(e,t0)],[at(e,t1),at(s+.3,t1)],[at(s+.3,t1),at(s+.3,t0)]]) railing(p,q,{h:.95});
    }
    const slats=bench("#8a5a34","#2b2f30");
    for(const s of [30.3,43.6,57.8,72.4,87.1,107.6,119.9,134.3,151,167,186.6,210.3,223,237.5,255.8,268,279])
      for(const side of both) {
        if(EXITS.some(([a,b,c,d])=>s>a-1.2 && s<b+1.2 && (side<0?c<-10:d>10))) continue;
        const [x,z]=at(s,side<0?-7.7:6.1);
        sit(x,z,side<0?TO_SQUARE:FROM_SQUARE,slats);
      }
    for(const s of [36,79,126,176,229,262]) for(const side of both) {
      const [x,z]=at(s,side<0?-7.8:6.2);
      put(x,z,globes);W3D.round(x,z,.18,4);W3D.streetLamp(x,groundH(x,z)+3.8,z,{r:14});
      const [u,v]=at(s+2.2,side<0?-7.8:6.2);
      put(u,v,bin,{hug:.1});W3D.round(u,v,.3,1);
    }
    // A staggered canopy over the two long walks. Keep cross paths and gates clear.
    for(let i=0;i<18;i++) for(const side of both) {
      const s=17+i*15.2+hash2(i,side+9)*4, t=side<0?-10.8:9.6;
      if(EXITS.some(([a,b,c,d])=>s>a-2 && s<b+2 && t>=c-1 && t<=d+1)) continue;
      if(side<0 && [38,61,111].some(v=>Math.abs(s-v)<5) || side>0 && Math.abs(s-66.5)<5) continue;
      maltaCanopy.plant(i%3?"holm":"ficus",...at(s,t),7.8+hash2(i,12)*2.6);
    }
    // Trees the survey could not tell apart: cypresses and a few palms at the ends of the middle beds.
    for(const [s,t,kind,h] of [[61,-10.5,"spire",7],[92.5,-1,"holm",4.4],[66.5,9.4,"date",5.2],[113,-1,"holm",3.8],[143,-1,"ficus",6],[158,-1,"olive",4],[188,-1,"date",5.4],[211,-1,"holm",4.6],[241,-1,"olive",4.2],[276,-1,"date",5.6],[38,-11.5,"spire",6.4],[111,-11.6,"spire",7.4],[53.5,-1,"olive",3.4],[83,-1,"olive",3.6]])
      maltaCanopy.plant(kind,...at(s,t),h);
  }
  // A garden wall of old stone; with the railings of the entrance on top if `tall`.
  function wall(a,b,tall) {
    const l=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if(l<.6) return;
    band(a,b,{w:.42,h:tall?.78:.55,col:worn,tag:8,foot:.4});band(a,b,{w:.54,h:tall?.88:.64,col:pale,foot:-(tall?.78:.55)});
    const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,ry=Math.atan2(-(b[1]-a[1]),b[0]-a[0]);
    W3D.block(x,z,l,.44,ry,Math.min(groundH(...a),groundH(...b))-.5,groundH(x,z)+(tall?2:.7),tall);
    if(tall) railing(a,b,{lift:.86,h:1.15,col:"#3b4044"});
  }

  // ---------- the promenade ----------
  function christ(m,close) {
    const granite="#b9ab97",light="#c9bda9";
    m.box(5.6,.34,4.6,light,0,-.1,0,{trim:3});m.box(4.6,1.1,3.6,granite,0,.24,0,{trim:3,tx:.97,tz:.97});m.box(3.1,.62,2.7,light,0,1.34,0,{trim:3});
    m.box(1.8,.3,1.8,granite,0,1.96,0,{trim:3,tx:.86,tz:.86});m.box(1.55,2,1.55,light,0,2.2,0,{trim:3,tx:.86,tz:.86});m.box(1.35,.18,1.35,granite,0,4.2,0,{trim:3});
    if(close) {
      vallettaSights.letters(m,"19",-.42,3.62,.71,.24,"#2c2c29");vallettaSights.letters(m,"13",.42,3.62,.71,.24,"#2c2c29");
      m.cyl(.17,.17,.02,14,"#2f322e",0,3.7,.7,{glow:30});m.blob(.17,.17,.05,"#2f322e",0,3.72,.72,{glow:30,rough:.05});
    }
    statues.standing(m,[0,4.38,0],0,1.62,close,{col:"#3f4642",left:"chest",right:"chest",hair:"long",cloak:true});
    // A woman kneels at his feet and holds up the crown of the island.
    const F=statues.sculptor(m,[.95,1.34,1.3],-.95,1.42,close,true),col="#41463f";
    F.body([[0,.4,.62,.14,0,-.35],[.12,.36,.52,.13,0,-.3],[.34,.24,.32,.1,0,-.14],[.55,.2,.2,.06,0,.02],[.8,.18,.15,.04,0,.12],[.98,.2,.14,.02,0,.17],[1.07,.14,.1,0,0,.18],[1.12,.07,.07,0,0,.18]],col);
    for(const e of both) F.limb([[e*.18,1.02,.17,.065],[e*.2,.9,.42,.055],[e*.06,1.02,.64,.04]],col);
    F.ball(0,1.06,.7,.12,.09,.12,col);
    statues.head(F,1.2,.2,col,{hair:"long",close});
  }
  function promenade() {
    const [x,z]=at(...CHRIST),y=groundH(x,z);
    put(x,z,christ,{ry:TO_CHURCH,y:y+.06});W3D.block(x,z,5,4,TO_CHURCH,y-.4,y+6);
    put(x,z,(m,close)=>{ m.cyl(4.05,4,.2,close?40:16,"#d8cfbd",0,-.1,0,{glow:24,cap:false});m.cyl(3.9,3.9,.1,close?40:16,"#7d6146",0,-.05,0,{glow:24});hoops(3.95,close?46:24,.7,"#e2e2dc")(m,close); },{hug:0});
    W3D.round(x,z,3.95,.85);
    if(!LOW) for(let i=0;i<16;i++) { const a=i*TAU/16; put(x+3.5*Math.cos(a),z+3.5*Math.sin(a),m=>lump(m,0,0,.3,.26,i%2?"#7d9142":"#6f8743",true),{hug:0}); }
    // Narrow beds with kerbs of pale stone, low hedges, young trees and palms.
    for(const [r,t] of ROWS.entries()) {
      for(let s=ROW_ENDS[0];s<ROW_ENDS[1];s+=9.6) {
        const e=Math.min(s+8.2,ROW_ENDS[1]);
        if(!inside(PROMENADE,...at(s,t)) || !inside(PROMENADE,...at(e,t))) continue;
        if(Math.abs((s+e)/2-CHRIST[0])<7 && Math.abs(t-CHRIST[1])<5.6) continue;
        for(const [p,q] of [[at(s,t-.8),at(e,t-.8)],[at(e,t+.8),at(s,t+.8)],[at(s,t+.8),at(s,t-.8)],[at(e,t-.8),at(e,t+.8)]]) band(p,q,{w:.2,h:.18,col:"#cdbb9b",joint:.9});
        for(let k=0;k<4;k+=LOW?2:1) {
          const i=Math.round(s*2)+r*40+k,[u,v]=at(s+1+k*2.05,t+.5*(hash2(i,61)-.5)),q=.36+.26*hash2(i,62);
          put(u,v,(m,close)=>lump(m,0,0,q,q*.8,["#8a9a3c","#6f8743","#94a052","#7d9142"][i&3],close),{hug:0});
        }
        const i=Math.round(s)+r*7, tall=(r===1 || r===2) && i%2===0;
        const [u,v]=at((s+e)/2,t);
        maltaCanopy.plant(tall?i%4?"date":"fan":i%3?"olive":"holm",u,v,tall?5.4+1.6*hash2(i,63):2.7+.9*hash2(i,64));
      }
    }
    for(const [s,t] of [[-153,-1.8],[-150.5,1.6],[-132.5,-1.2],[-130,-3.4]]) maltaCanopy.plant("date",...at(s,t),7.4+hash2(s,65));
    for(let s=-163;s<-64;s+=16) for(const t of [-4.6,1]) {
      if(Math.abs(s-CHRIST[0])<8) continue;
      sit(...at(s,t),t<0?TO_SQUARE:FROM_SQUARE,bench("#8a5a34","#2b2f30"));
      const [u,v]=at(s+8,t);
      put(u,v,globes);W3D.round(u,v,.18,4);W3D.streetLamp(u,groundH(u,v)+3.8,v,{r:14});
    }
  }

  // ---------- the lawns and the memorials ----------
  // The column of the Malta Memorial with its gilded eagle.
  function eagle(m,close) {
    const travertine="#d5c3a2",n=close?28:12,gold="#c39a3e";
    for(const [r,y] of [[4.4,0],[4,.17],[3.6,.34]]) m.cyl(r,r,.4,n*1.5|0,travertine,0,y-.23,0,{glow:24});
    m.cyl(2.2,2.2,1.5,n,pale,0,.5,0,{glow:24});m.cyl(2.3,2.3,.14,n,travertine,0,2,0,{glow:24});m.cyl(1.25,1.05,.5,n,travertine,0,2.14,0,{glow:24});
    if(close) for(let i=0;i<10;i++) { const a=(i+.5)*TAU/10; m.box(.95,1.05,.05,"#5a5442",2.2*Math.sin(a),.72,2.2*Math.cos(a),{ry:a,trim:30/8}); }
    m.cyl(.82,.68,10.2,n,travertine,0,2.6,0,{glow:24});
    if(close) for(let i=0;i<26;i++) { const p=(j,e)=>{ const a=e*j*.52,r=.83-.14*j/26; return [r*Math.sin(a),2.7+j*.385,r*Math.cos(a)]; }; for(const e of both) m.beam(p(i,e),p(i+1,e),.024,"#b5a27d",{glow:24}); }
    m.cyl(.74,1.05,.5,n,pale,0,12.8,0,{glow:24});m.cyl(.62,.62,.4,n,travertine,0,13.3,0,{glow:24});
    const F=statues.sculptor(m,[0,13.7,0],0,1,close,true);
    F.body([[0,.24,.3,.05,0,-.05],[.5,.36,.4,.06],[1,.3,.32,.05,0,.06],[1.35,.15,.18,0,0,.12],[1.55,.13,.16,0,0,.18],[1.7,.06,.08,0,0,.18]],gold,{n:close?14:7});
    F.limb([[0,1.55,.3,.06],[0,1.5,.46,.02]],gold);
    for(const s of both) F.sheet([[[s*.2,1.15,0],[s*.7,1.75,-.1],[s*1.15,2.35,-.2]],[[s*.25,.7,-.05],[s*.85,1.05,-.2],[s*1.4,1.75,-.3]],[[s*.24,.3,-.15],[s*.8,.3,-.3],[s*1.35,.95,-.42]]],gold);
  }
  function obelisk(m,close) {
    const hard="#c9ba9d";
    for(const [w,y] of [[11.4,0],[9.8,.18],[8.2,.36],[6.6,.54]]) m.box(w,.5,w,y>.4?pale:hard,0,y-.32,0,{trim:3});
    m.box(4.2,1.1,4.2,hard,0,.72,0,{trim:3,tx:.94,tz:.94});m.box(3,.7,3,pale,0,1.82,0,{trim:3});
    // A tall shaft with a cross-shaped plan.
    m.box(2.2,11.6,1.05,hard,0,2.5,0,{trim:3,tx:.72,tz:.8});m.box(1.05,11.6,2.2,hard,0,2.5,0,{trim:3,tx:.8,tz:.72});
    m.box(1.7,.4,1.7,pale,0,14.1,0,{trim:3,tx:.8,tz:.8});m.box(1.1,.9,1.1,hard,0,14.5,0,{trim:3,tx:.2,tz:.2});
    for(const s of both) {
      m.box(.2,3.6,.05,"#6f6a5a",0,6.4,s*1.02,{trim:30/8});m.box(1,.2,.05,"#6f6a5a",0,8.9,s*1.02,{trim:30/8});
      m.cyl(.3,.55,.34,close?14:8,"#4b4a44",s*3,.72,3,{glow:30});m.blob(.16,.34,.16,"#ffb04e",s*3,1.24,3,{glow:NIGHT});
      if(close) m.box(1.5,.7,.05,"#8d8570",0,1.86,s*1.53,{trim:3});
    }
  }
  function lions(m,close) {
    const gold="#cda878",n=close?48:16,[r,g,b]=rgbOf(gold);
    // A basin of four round lobes.
    const edge=a=>2.5+.5*Math.abs(Math.cos(2*a))**.6;
    m.cyl(3.7,3.6,.24,n,"#b3966b",0,-.12,0,{glow:24});
    const rows=[[.92,.1,.8],[1,.34,.9],[.9,.52,.85],[.96,.95,1],[1.05,1.1,1.04],[1,1.18,1],[.86,1.16,.95],[.84,.8,.7]];
    m.room((n+1)*rows.length,n*rows.length*6);
    const f=m.n;
    for(const [k,y,q] of rows) for(let i=0;i<=n;i++) { const a=i*TAU/n,e=edge(a)*k; m.v(e*Math.sin(a),y,e*Math.cos(a),r*q,g*q,b*q,24); }
    for(let j=1;j<rows.length;j++) for(let i=0;i<n;i++) { const p=f+(j-1)*(n+1)+i,c=p+n+1; m.t(p,p+1,c);m.t(p+1,c+1,c); }
    m.cyl(2.2,2.2,.03,n,"#6b9488",0,1,0,{water:true});
    m.box(1.7,2.3,1.7,gold,0,.8,0,{trim:3,tx:.9,tz:.9});m.box(1.95,.2,1.95,pale,0,3.1,0,{trim:3});m.box(1.5,.35,1.5,gold,0,3.3,0,{trim:3});
    const F=statues.sculptor(m,[0,3.65,-.1],0,1,close,false);
    F.body([[0,.44,.55,.03,0,-.1],[.4,.4,.46,.05,0,-.06],[.9,.33,.32,.06,0,.06],[1.2,.36,.34,.14,0,.12],[1.55,.36,.34,.16,0,.14],[1.82,.2,.22,.1,0,.14]],gold,{folds:9});
    // Muzzle, ears and mane of the lion; it holds the shield of the city with one paw.
    F.ball(0,1.52,.44,.15,.12,.14,pale);F.ball(0,1.66,.36,.17,.17,.17,gold);
    for(let i=0;i<9;i++) { const a=(i/8-.5)*4.4; F.ball(.27*Math.sin(a),1.62+.27*Math.cos(a),.17,.13,.14,.14,i%2?gold:"#b98f5c"); }
    for(const s of both) {
      F.ball(s*.15,1.82,.36,.045,.05,.03,pale,6);F.ball(s*.08,1.7,.5,.03,.03,.02,"#6b4c2c",6);
      F.limb([[s*.24,.95,.22,.14],[s*.29,.5,.42,.11],[s*.29,.04,.5,.13]],gold);F.ball(s*.29,.05,.58,.15,.08,.17,gold);
    }
    F.sheet([-1,-.33,.33,1].map(e=>[[e*.27,.86,.6],[e*.29,.6,.64-.05*e*e],[e*.24,.3,.65-.05*e*e],[e*.05,.08,.64]]),pale);
    if(close) {
      m.box(.95,1,.05,"#dcc9a5",0,1.7,.8,{trim:3});
      for(let q=0;q<4;q++) { const a=q*TAU/4+.78,d=[Math.sin(a),Math.cos(a)]; m.blob(.24,.42,.24,gold,d[0]*1.15,1.6,d[1]*1.15,{glow:24});for(let i=0;i<7;i++) { const p=t=>[d[0]*(1.2+t*.85),1.7+1.1*t-1.75*t*t,d[1]*(1.2+t*.85)]; m.beam(p(i/7),p((i+1)/7),.018,"#dfeceb",{glow:4}); } }
    }
  }
  function lawns() {
    const flower=(pts,i)=>{
      const x=pts.reduce((a,p)=>a+p[0]/3,0),z=pts.reduce((a,p)=>a+p[1]/3,0);
      const [x0,z0]=[Math.min(...pts.map(p=>p[0])),Math.min(...pts.map(p=>p[1]))],[x1,z1]=[Math.max(...pts.map(p=>p[0])),Math.max(...pts.map(p=>p[1]))],spots=[];
      for(let u=x0;u<x1;u+=.62) for(let v=z0;v<z1;v+=.62) { const p=[u+.4*hash2(u*9,v),v+.4*hash2(u,v*9)]; if(inside(pts,...p)) spots.push([p[0]-x,p[1]-z]); }
      put(x,z,(m,close)=>{ for(const [k,[a,b]] of spots.entries()) if(close || k%3===0) { const s=close?.42:.75; m.tuft(a,0,b,s,"#54602f",["#c23b2c","#a92f2a","#d2553a","#8b2b30"][k&3]); } },{hug:0});
      for(let k=0;k<3;k++) band(pts[k],pts[(k+1)%3],{w:.2,h:.1,col:"#b8a888"});
    };
    FLOWERS.forEach(flower);
    // Low hedges of dark red leaves along the walks.
    for(const [a,b] of [[[42254.4,22775.6],[42269.4,22793.6]],[[42286.4,22800.6],[42310.8,22800.2]]]) {
      const l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.round(l/.8);
      for(let i=0;i<n;i++) { const x=lerp(a[0],b[0],(i+.5)/n),z=lerp(a[1],b[1],(i+.5)/n); put(x,z,(m,close)=>{ for(let k=0;k<(close?9:3);k++) m.tuft((hash2(i,k)-.5)*.95,0,(hash2(k,i)-.5)*.62,(close?.36:.5)+.16*hash2(i+k,7),"#4a2a22",["#8d3f31","#7a352b","#a04c38"][k%3]); },{hug:0}); }
    }
    for(const [x,z,h] of [[42293.3,22745],[42299.6,22749],[42286.8,22763.5],[42288.6,22779.3],[42291.4,22757],[42275,22796.8]].map(([x,z],i)=>[x+1.6,z,5.2+2*hash2(i,71)])) maltaCanopy.plant("date",x,z,h);
    const y=groundH(42275.2,22804);
    put(42275.2,22804,eagle,{ry:TO_CHURCH,y});
    for(const [r,h] of [[4.4,.17],[4,.34],[3.6,.51]]) for(let i=0;i<6;i++) W3D.plat(42275.2,22804,r*1.93,r*.52,i*Math.PI/6,y+h);
    W3D.round(42275.2,22804,2.25,13,y);
    const w=groundH(42308.6,22910.8),ry=TO_CHURCH;
    put(42308.6,22910.8,obelisk,{ry,y:w});
    for(const [d,h] of [[11.4,.18],[9.8,.36],[8.2,.54],[6.6,.72]]) W3D.mass(42308.6,22910.8,d,d,ry,w-.4,w+h);
    W3D.block(42308.6,22910.8,4.2,4.2,ry,w,w+14);
    const l=groundH(41991.8,23185);
    put(41991.8,23185,lions,{ry:.7,y:l});W3D.round(41991.8,23185,3.1,1.2,l);W3D.block(41991.8,23185,1.7,1.7,.7,l,l+5);
  }
  // The half-round light shaft of the car park under the square, with a wall around it and a grille across.
  const SHAFT=[[42294.2,22822.7],[42296.4,22820.2],[42299.5,22818.9],[42303,22819.4],[42305.9,22821.7],[42307.2,22825],[42307,22828.6],[42305.4,22831.4],[42302.9,22833.3]];
  function lightShaft() {
    const [x,z]=[42300.8,22826], y=Math.max(...SHAFT.map(p=>groundH(...p)));
    put(x,z,(m,close)=>{
      const [r,g,b]=rgbOf("#14161a"),n=SHAFT.length;
      m.room(n+1,n*3);
      const f=m.n;
      m.v(0,.06,0,r,g,b,24);for(const [u,v] of SHAFT) m.v(u-x,.06,v-z,r,g,b,24);
      for(let i=0;i<n;i++) m.t(f,f+1+(i+1)%n,f+1+i);
      SHAFT.forEach(([a,c],i)=>{
        const [d,e]=SHAFT[(i+1)%n],l=Math.hypot(d-a,e-c),ry=Math.atan2(-(e-c),d-a),u=(a+d)/2-x,v=(c+e)/2-z;
        m.box(l+.12,1.5,.3,worn,u,-.6,v,{ry,trim:1});m.box(l+.26,.13,.44,pale,u,.9,v,{ry,trim:3});
      });
      // Bars from wall to wall, across the short way.
      const bar=close?.32:.9;
      for(let v=-6.6;v<7.2;v+=bar) {
        const cuts=[];
        SHAFT.forEach(([a,c],i)=>{ const [d,e]=SHAFT[(i+1)%n],p=c-z,q=e-z; if(p>v!==q>v) cuts.push(a-x+(d-a)*(v-p)/(q-p)); });
        if(cuts.length===2) m.box(Math.abs(cuts[1]-cuts[0]),.05,close?.05:.12,"#3a3f42",(cuts[0]+cuts[1])/2,.72,v,{trim:30/8});
      }
      for(const u of [-2.5,.5,3.5]) m.box(.09,.1,u<0?6.5:10,"#33383b",u,.66,u<0?-1.6:-.4,{trim:30/8});
    },{ry:0,y});
    SHAFT.forEach(([a,c],i)=>{
      const [d,e]=SHAFT[(i+1)%SHAFT.length],l=Math.hypot(d-a,e-c);
      W3D.block((a+d)/2,(c+e)/2,l+.2,.36,Math.atan2(-(e-c),d-a),y-1,y+1.02,false);
    });
    W3D.plat(x,z,8,9,0,y+.76);
  }
  // Date palms stand close together on the central strip of Triq Sant'Anna, over a low bed of flowers.
  function palms() {
    const lane=(x,z)=>malta.features(x,z,14).some(f=>f.type===100 && !f.walk && beside(f.pts,x,z)<f.val/2+.35);
    const spots=[];
    for(let i=1,left=0;i<PALMS.length;i++) {
      const [a,b]=PALMS[i-1],[c,d]=PALMS[i],l=Math.hypot(c-a,d-b);
      for(;left<l;left+=1.35) spots.push([lerp(a,c,left/l),lerp(b,d,left/l)]);
      left-=l;
    }
    let run=[];
    const close=()=>{
      if(run.length>3) for(let k=0;k<run.length-1;k+=8) {
        const p=run[k],q=run[Math.min(k+8,run.length-1)],l=Math.hypot(q[0]-p[0],q[1]-p[1]);
        if(l<.5) continue;
        const u=-(q[1]-p[1])/l*.75,v=(q[0]-p[0])/l*.75;
        band(p,q,{w:1.4,h:.13,col:"#6d543d",foot:.02});
        for(const s of both) band([p[0]+s*u,p[1]+s*v],[q[0]+s*u,q[1]+s*v],{w:.18,h:.2,col:"#c4b69c",joint:1});
      }
      run=[];
    };
    for(const [i,[x,z]] of spots.entries()) {
      if(lane(x,z)) { close();continue; }
      run.push([x,z]);
      if(i%4===0) maltaCanopy.plant("date",x,z,4.6+1.5*hash2(i,72));
      else if(!LOW || i%2) put(x,z,(m,near)=>{ for(let q=0;q<(near?4:1);q++) m.tuft((hash2(i,q)-.5)*.9,.12,(hash2(q,i)-.5)*.9,.36,"#5c6f3c",["#d8a13a","#c9553c","#93a452"][(i+q)%3]); },{hug:0});
    }
    close();
  }
  function build() { square();garden();promenade();lawns();lightShaft();palms(); }
  const prepare=f=>!(f.x0===42010.7 && f.z0===22967.1);   // an outline in the square where nothing stands
  return {paving,holds,clear,build,prepare,at,where};
})();
