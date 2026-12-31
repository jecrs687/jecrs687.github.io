// Open car parks, drawn from the outlines of OpenStreetMap (ODbL): bays, parked cars, lamps, walls and huts. Rows of the
// large ones are read off the 2018 aerial photo, the others follow their outline. And the mouths of the underground car
// parks. Coordinates are game metres. docs/MALTA.md says what is measured.
"use strict";
const maltaCarParks=(()=>{
  const WIDE=2.5, DEEP=4.9, LANE=5.4;
  // A row runs from the middle of its first bay to the middle of its last one: [x, z, x, z, turn, full, "blue"].
  // turn: degrees between a bay and the square across the row, 90 for cars parked end to end. full: share of bays with a car.
  const KNOWN=[
    { at:[40880,19545], name:"westin", dusty:true, full:.8, rows:[
      [40867.8,19511.1,40882.2,19500.6,0,.55],[40893.9,19497.8,40897.8,19494.2,0,1],[40907.6,19493.5,40910.6,19516.1,0,.85],
      [40845.6,19528,40854.6,19549.8,0,.6],[40857,19553.6,40876.4,19570,0,.95],[40879.9,19574,40881.7,19576.2,0,1],
      [40857.2,19526.1,40865.6,19521.9,0,1],[40876.3,19518.2,40879.6,19516.2,0,.5],[40885.8,19515.8,40893.3,19510.9,0,1],
      [40897.6,19513.9,40900.2,19512,0,1],[40887.2,19534.7,40891.7,19531.7,0,1],[40894.4,19545.8,40900,19543.3,0,1],
      [40879.7,19554,40889.4,19548.7,0,.85],[40880,19560,40901.7,19548,0,1],[40889.4,19569.2,40895.8,19565,0,.8]] },
    { at:[40612,20165], name:"tigullio", sign:[40611.4,20133.4,1.1], rows:[
      [40618.2,20144.2,40598,20188.2,0,.95],[40628.7,20140.7,40623.9,20150.3,0,1],[40622,20154.8,40619.8,20159.2,0,1],
      [40618.5,20163.3,40607.8,20186.5,0,.95]] },
    { at:[39613,19496], name:"pembroke", sign:[39667,19507,-1.57], rows:[
      [39499.3,19487.1,39499.3,19542.3,-22,.75],[39505.9,19499.2,39505.9,19550.6,0,.8],[39507.5,19468.1,39592.6,19468.1,0,.1],
      [39520,19489.5,39520,19520,0,.2],[39525,19489.5,39525,19520,0,.15],[39540,19490.7,39540,19522.4,0,.1],
      [39545,19490.7,39545,19522.4,0,.1],[39556.9,19490.7,39556.9,19522.4,0,.05],[39561.9,19490.7,39561.9,19522.4,0,.05],
      [39669.5,19530.2,39669.5,19549.2,0,.1,"blue"]],
      masts:[[39521.6,19476.6],[39599.9,19476.6],[39655.2,19479.7],[39522,19527.7],[39596.3,19529.5],[39654.7,19527]],
      buses:[[39620.6,19546.2,-.12],[39637.9,19546.5,0]] },
    { at:[42130,20956], name:"bisazza", dusty:true, booth:[42147.3,20943.7,0], sign:[42154.6,20946.4,1.57], rows:[
      [42116.8,20936.3,42153.1,20938.5,0,.95],[42106.6,20942.1,42116.9,20967,0,.95],[42116.8,20945.2,42127,20968.2,0,.9],
      [42121.9,20943.8,42132.1,20969.6,0,.9],[42135.3,20945.4,42139.7,20967.6,0,.95],[42140.3,20949.6,42144.1,20966.3,0,.9],
      [42154,20951.3,42153,20967.6,0,.95],[42130.6,20979.4,42151.2,20972.2,0,.95]] },
    { at:[42040,21205], name:"ferries", rows:[
      [41993.1,21187.9,42026.7,21189.4,0,.95],[41990.7,21193,41991.3,21200.6,0,.95],[41996.8,21201.5,42032.3,21204.4,0,1],
      [42034.8,21205,42051,21207.9,0,1],[42001.7,21195.2,42022.4,21196.7,90,.8],[42054.5,21194.4,42071.4,21209,0,.95],
      [42059.6,21214.8,42084.7,21232.7,0,.95],[42082.6,21220,42093.6,21224.3,0,.9]] },
    { at:[42205,20666], name:"qui-si-sana", rows:[
      [42194.4,20656.3,42215,20657.5,0,.95],[42199.3,20675.3,42221.6,20663,0,.95],[42189.8,20667,42192.4,20680,0,.95],
      [42240.7,20632.5,42239,20641.5,0,1],[42232,20609.5,42237.7,20616,0,.9]] },
    { at:[42100,22825], name:"floriana", rows:[
      [42100.8,22802,42127.9,22787.8,0,.85],[42081.5,22831.1,42124.6,22799.8,0,.85],[42078.3,22834.9,42125.9,22803.7,0,.8],
      [42070.5,22855.4,42133.9,22807.7,0,.8],[42029.6,22855.4,42076,22822.3,0,.1],[42025.2,22875.3,42067.2,22844.4,0,.15],
      [42129.5,22789.2,42138.3,22800.6,0,.15,"blue"]],
      field:[[41986.6,22796.9],[42055,22740.1],[42090.4,22793.6],[42078.2,22812.3],[42013.1,22866.5],[41978.8,22804.6]] },
    { at:[42480,22745], name:"lascaris", rows:[
      [42448.3,22743.6,42481.1,22730.5,18,.15],[42451.6,22754.7,42472.6,22745.6,0,.45],[42458.5,22761.5,42472.2,22751.5,0,.95],
      [42474.8,22758.6,42492.9,22757.3,-18,.95],[42481.3,22750.2,42495.5,22743.6,0,.9],[42499.6,22724.9,42502.5,22736.7,0,1],
      [42500.8,22746.5,42512.6,22742.9,0,.95],[42501.4,22752.4,42513.9,22748.5,0,.95]] },
    { at:[42129,22749], name:"independence", masts:[[42112,22723.9]], rows:[
      [42142.5,22734.4,42149.4,22782.9,0,1],[42119,22754.9,42131.4,22772.1,0,.6],[42111.6,22740.6,42129.6,22728.7,0,.95],
      [42114.5,22745.3,42132.5,22733.1,0,.95],[42123.2,22752.3,42134.1,22745.1,0,1],[42125.4,22756.9,42136.5,22749.1,0,1],
      [42130.9,22766.5,42138.3,22761.2,0,1],[42133.4,22770.7,42140,22766.2,0,1],[42133.8,22783.3,42140.4,22777.4,0,1],
      [42141.4,22793.2,42147,22787.9,0,1]] },
    { at:[42173,22879], name:"granaries", rows:[
      [42147.3,22866.7,42156.8,22861.9,0,1],[42169.2,22872.1,42183.9,22858.8,0,.95],[42173.8,22875.2,42187.3,22862.2,0,.85],
      [42159.8,22879,42166.6,22874.9,0,.95],[42162.3,22883.3,42170.7,22877.9,0,.7],[42186.4,22875.7,42193.1,22870.1,0,1],
      [42189.9,22879.5,42196,22874.3,0,.9],[42164.9,22893.4,42183,22878.7,0,.95],[42167.9,22897.1,42185.9,22882.3,0,.95],
      [42169.2,22909.6,42183.3,22896.6,0,1],[42189.2,22890.4,42203.5,22878.5,0,.95]] },
    { at:[39978,19215], name:"swieqi north", rows:[
      [40001.5,19210.3,39965.7,19249.6,0,.85],[39989.3,19197.5,39963.5,19230.2,0,.85],[39993.2,19200.6,39968.2,19232.5,0,.85],
      [39972.9,19189.4,39967.6,19205,0,.5],[39975.1,19185.2,39978.4,19186.8,0,0,"blue"]] },
    { at:[39225,19505], name:"swieqi school", rows:[
      [39203.5,19491.5,39217.7,19491.9,0,.9],[39208.6,19503.7,39216.4,19503.5,0,.95],[39220.6,19510.4,39220.6,19515.3,0,1],
      [39207.2,19509.5,39218,19522.6,0,.95],[39203.7,19520.4,39221.5,19542.4,0,.95],[39229.1,19495.7,39227.8,19535.9,90,.95]] },
    { at:[38768,21073], name:"pjazza borg", masts:[[38750.4,21050.6]], sign:[38741.5,21039.2,.6], rows:[
      [38732.3,21049.8,38766.4,21105.4,20,.95],[38752.6,21054,38775.9,21092,-32,.75],[38748,21056.6,38771.3,21094.7,-32,.6],
      [38752.4,21034.9,38762,21048.1,0,.8],[38771.6,21064.7,38782.8,21082.7,0,.6]] },
    { at:[39118,19330], name:"swieqi yard", rows:[] },   // empty on the photo, no bays
    { at:[42220,22685], name:"floriana court", rows:[] },   // the house beside it reaches into the outline
  ];
  const known=f=>f.lot===undefined ? f.lot=KNOWN.find(k=>malta.inside(f,...k.at)) || null : f.lot;
  const isLot=f=>f.type===105;
  const area=p=>p.reduce((s,[x,z],i)=>{ const [a,b]=p[(i+1)%p.length]; return s+x*b-a*z; },0)/2;

  // ---------- the ground ----------
  // The car park of the Westin is a level yard at the foot of the old entrenchment, up to 8 m below the street. The streets
  // of the game stand higher here than the real ones, so the floor falls a little towards the sea and the wall keeps its height.
  const YARD=[[40852,19554.3],[40908,19600],[40924,19585],[40917,19576],[40915,19496],[40903.5,19483.5],[40889.5,19491.5],[40870,19506.8],[40840,19520.6]];
  const GATE=[40917,19591];
  function level(x,z,h) {
    if(x<40838 || x>40926 || z<19481 || z>19602) return h;
    // The floor reaches under the walls, so that no slope shows on the inside.
    if(!inPoly(YARD,x,z) && !YARD.some((p,i)=>segDist(x,z,p,YARD[(i+1)%YARD.length])<2.3)) return h;
    const floor=2.6+Math.max(0,40913-x)/74*5.9;
    return lerp(h,floor,smooth(2,15,Math.hypot(x-GATE[0],z-GATE[1])));
  }

  // The lanes between the bays are streets on the map. Here they are part of the lot: no kerbs, no pavement, no traffic.
  function prepare(list) {
    const lots=list.filter(isLot);
    for(const f of list) {
      if(f.type!==100 || f.aisle || f.street || f.walk || f.val>6) continue;
      const round=lots.filter(l=>f.x1>l.x0 && f.x0<l.x1 && f.z1>l.z0 && f.z0<l.z1);
      if(!round.length) continue;
      let within=0, total=0, lot=round[0];
      for(let i=1;i<f.pts.length;i++) {
        const [a,b]=f.pts[i-1],[c,d]=f.pts[i],len=Math.hypot(c-a,d-b);
        for(let t=1;t<len;t+=2) {
          const x=lerp(a,c,t/len), z=lerp(b,d,t/len);
          total++;
          const at=round.find(l=>malta.inside(l,x,z));
          if(at) { within++; lot=at; }
        }
      }
      if(within>total*.55) { f.aisle=finish(lot); f.shoulder=true; }   // the colour of its ground
    }
  }
  const finish=f=>known(f)?.dusty ? "#ff005a" : "#ff00ff"   // gravel on worn concrete;
  // Open earth inside an outline of the map, and the yard where it is larger than its outline.
  function paint(g,list) {
    const fill=(pts,color)=>{ g.fillStyle=color; g.beginPath(); for(const [x,z] of pts) g.lineTo(x,z); g.fill(); };
    for(const f of list) if(isLot(f) && known(f)) {
      if(f.lot.field) fill(f.lot.field,"#ff0000");
      if(f.lot.name==="westin") fill(YARD,finish(f));
    }
  }

  // ---------- where the bays are ----------
  // A bay: its middle, the way the nose points, half its width and depth.
  const bay=(x,z,dx,dz,w=WIDE,d=DEEP)=>({x,z,dx,dz,w:w/2,d:d/2});
  const corners=({x,z,dx,dz,w,d},k=1)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[x+k*(i*w*-dz+j*d*dx),z+k*(i*w*dx+j*d*dz)]);
  // The bay together with the lane that a car needs to get out of it.
  const swept=b=>({...b,x:b.x-b.dx*LANE/2,z:b.z-b.dz*LANE/2,d:b.d+LANE/2});
  function overlap(a,b) {
    const X=b.x-a.x, Z=b.z-a.z;
    if(Math.hypot(X,Z)>a.w+a.d+b.w+b.d) return false;
    for(const [u,v] of [[a.dx,a.dz],[-a.dz,a.dx],[b.dx,b.dz],[-b.dz,b.dx]]) {
      const reach=o=>o.d*Math.abs(o.dx*u+o.dz*v)+o.w*Math.abs(-o.dz*u+o.dx*v);
      if(Math.abs(X*u+Z*v)>reach(a)+reach(b)-.12) return false;
    }
    return true;
  }
  function given(k) {
    const bays=[];
    for(const [x0,z0,x1,z1,turned,full,blue] of k.rows) {
      const len=Math.hypot(x1-x0,z1-z0)||1, u=(x1-x0)/len, v=(z1-z0)/len, along=turned===90;
      const a=turned*Math.PI/180, c=Math.cos(a), s=Math.sin(a), pitch=along?5.7:WIDE/Math.max(.8,c), n=Math.round(len/pitch);
      for(let i=0;i<=n;i++) {
        const x=lerp(x0,x1,n?i/n:.5), z=lerp(z0,z1,n?i/n:.5);
        const b=along ? bay(x,z,u,v,2.1,5.5) : bay(x,z,-v*c+u*s,u*c+v*s);
        bays.push({...b,full,blue:Boolean(blue),free:along,row:x0+z0});
      }
    }
    return bays;
  }
  // Rows along the edges first, then double rows down the middle, as on the aerial photo of nearly every car park.
  function* planned(f,roads) {
    const pts=area(f.pts)>0 ? f.pts : f.pts.toReversed(), n=pts.length, size=Math.abs(area(pts));
    const lines=[];
    for(const r of roads) if(r.val>=2.3 && !r.walk && r.x0<f.x1+4 && r.x1>f.x0-4 && r.z0<f.z1+4 && r.z1>f.z0-4)
      for(let i=1;i<r.pts.length;i++) lines.push([r.pts[i-1],r.pts[i],r.val/2]);
    const onLane=(x,z,more=0)=>lines.some(([a,b,half])=>segDist(x,z,a,b)<half+more);
    const within=(x,z)=>malta.inside(f,x,z);
    const fits=b=>corners(b,.95).every(([x,z])=>within(x,z) && !onLane(x,z)) && !onLane(b.x,b.z);
    const reached=b=>[b.d+1.2,b.d+LANE*.8].every(t=>{ const x=b.x-b.dx*t, z=b.z-b.dz*t; return within(x,z) || onLane(x,z,.6); });
    const bays=[], clash=(b,all)=>{
      const s=b.lane=swept(b);
      return all.some(o=>Math.abs(o.x-b.x)<14 && Math.abs(o.z-b.z)<14 && (overlap(s,o) || overlap(b,o.lane)));
    };
    const edges=pts.map((p,i)=>{
      const q=pts[(i+1)%n], len=Math.hypot(q[0]-p[0],q[1]-p[1])||1;
      return {p,q,len,u:(q[0]-p[0])/len,v:(q[1]-p[1])/len};
    }).filter(e=>e.len>4.5).sort((a,b)=>b.len-a.len);
    for(const {p,len,u,v} of edges) {
      const count=Math.floor((len-.6)/WIDE), start=(len-count*WIDE)/2, row=[];
      for(let i=0;i<count;i++) {
        const t=start+(i+.5)*WIDE, x=p[0]+u*t-v*(DEEP/2+.15), z=p[1]+v*t+u*(DEEP/2+.15);
        const b=bay(x,z,v,-u);   // the nose towards the edge
        if(fits(b) && reached(b) && !clash(b,bays)) row.push(b);
      }
      bays.push(...row);
      yield;
    }
    // Without a lane on the map, a gap in the edge on the side of the nearest street.
    if(!lines.some(([a,b])=>within(...a)||within(...b)) && bays.length>6) {
      let best=1e9, at=null;
      for(const b of bays) for(const [p,q] of lines) { const d=segDist(b.x,b.z,p,q); if(d<best) { best=d; at=b; } }
      if(at) for(let i=bays.length;i--;) if(Math.hypot(bays[i].x-at.x,bays[i].z-at.z)<3.2) bays.splice(i,1);
    }
    const main=edges[0];
    if(main && size>650) {
      const {u,v}=main, own=pts.map(([x,z])=>[x*u+z*v,-x*v+z*u]);
      const lo=Math.min(...own.map(p=>p[0])), hi=Math.max(...own.map(p=>p[0])), a=Math.min(...own.map(p=>p[1])), b=Math.max(...own.map(p=>p[1]));
      let best=[], tried=0;
      const step=size>5000?4:2, period=2*DEEP+LANE+.6;
      for(let first=0;first<period;first+=step) {
        const found=[];
        for(let w=a+first;w<b;w+=period) for(const side of [-1,1]) for(let t=lo+WIDE;t<hi;t+=WIDE) {
          const d=w+side*DEEP/2, c=bay(t*u-d*v,t*v+d*u,side*v,-side*u);
          if(fits(c) && reached(c) && !clash(c,bays)) found.push(c);
          if(++tried%400===0) yield;
        }
        yield;
        if(found.length>best.length) best=found;
      }
      bays.push(...best);
    }
    // Too narrow for a car across: end to end along the longest side.
    if(!bays.length && main && main.len>7) {
      const {p,len,u,v}=main;
      for(let t=3.2;t<len-3;t+=5.7) {
        const b=bay(p[0]+u*t-v*1.15,p[1]+v*t+u*1.15,u,v,2.1,5.4);
        if(corners(b,.9).every(([x,z])=>within(x,z))) bays.push({...b,free:true});
      }
    }
    const full=size>5000?.5:.82;
    return bays.map(b=>({...b,full}));
  }

  // ---------- drawing ----------
  const white="#d9d6cb", metal="#676966";
  const flat=(m,shape,up,rgb)=>layFlat(m,area(shape)>0?shape:shape.toReversed(),up,rgb);
  function* lines(m,bays,near) {
    let drawn=0;
    const done=new Set(), rgb=rgbOf(white), blue=rgbOf("#3f74a8");
    for(const b of bays) {
      if(drawn++%40===0) { yield; m.at(0,0,0,0); }
      if(b.blue) flat(m,corners(b,.93),.014,blue);
      for(const s of [-1,1]) {
        const x=b.x-s*b.w*b.dz, z=b.z+s*b.w*b.dx, k=Math.round(x*2)+","+Math.round(z*2);
        if(done.has(k)) continue;
        done.add(k);
        flat(m,corners({...b,x,z,w:.05,d:b.d*(near?.98:.9)}),.02,rgb);
      }
      if(b.blue && near) {
        // The wheelchair, in a few strokes.
        const mark=(i,j,w,d)=>flat(m,corners({...b,x:b.x-i*b.dz+j*b.dx,z:b.z+i*b.dx+j*b.dz,w,d}),.026,rgb);
        mark(0,.55,.13,.13); mark(0,.12,.06,.32); mark(.2,-.1,.24,.06); mark(.42,-.36,.06,.3); mark(-.25,-.35,.06,.28); mark(0,-.62,.27,.06);
      }
    }
  }
  function mast(m,x,z,h,solid) {
    const y=groundH(x,z);
    m.at(x,y,z,0);
    m.cyl(.5,.5,.5,10,"#c9c4b6",0,-.1,0);
    m.cyl(.16,.08,h,8,"#8b8f90",0,.3,0);
    for(let i=0;i<4;i++) {
      const a=i*TAU/4+.4, u=Math.cos(a), v=Math.sin(a);
      m.beam([0,h+.2,0],[u*1.1,h+.35,v*1.1],.04,"#8b8f90");
      m.box(.5,.12,.34,"#5d625f",u*1.2,h+.25,v*1.2,{ry:-a});
      m.box(.4,.03,.26,"#fff1d6",u*1.2,h+.22,v*1.2,{ry:-a,glow:NIGHT});
    }
    m.at(0,0,0,0);
    islandDaylight.streetLamp(x,y+h,z,{r:26});
    solid({x,z,r:.5,y0:y-1,y1:y+h});
  }
  function lamp(m,x,z,solid) {
    const y=groundH(x,z), h=6.4;
    m.at(x,y,z,0);
    m.cyl(.085,.05,h,6,"#5d625f",0,-.1,0);
    m.box(1.5,.07,.12,"#5d625f",0,h-.12,0);
    for(const s of [-1,1]) { m.box(.42,.08,.22,"#5d625f",s*.74,h-.06,0); m.box(.34,.03,.16,"#f3e3c4",s*.74,h-.09,0,{glow:NIGHT}); }
    m.at(0,0,0,0);
    islandDaylight.streetLamp(x,y+h-.2,z,{r:17});
    solid({x,z,r:.1,y0:y-1,y1:y+h});
  }
  // The blue board with the letter P.
  function board(m,x,z,ry,solid) {
    const y=groundH(x,z);
    m.cyl(.045,.04,2.7,6,metal,x,y-.1,z);
    m.box(.6,.7,.06,"#85847d",x,y+2.1,z,{ry});
    streetPlateLegend(m,x,y+2.45,z,ry,"parking");
    solid({x,z,r:.08,y0:y-1,y1:y+2.8});
  }
  // The hut of whoever takes the money.
  function hut(m,x,z,ry,solid,w=2.4,d=2.2) {
    const y=groundH(x,z);
    m.at(x,y,z,ry);
    m.box(w,2.5,d,"#e9e6dc",0,-.2,0,{trim:3});
    m.box(w+.5,.14,d+.5,"#8d9092",0,2.3,0);
    for(let i=0;i<4;i++) m.pane((i%2?d:w)-.5,1.05,"#40545e",...[[0,d/2+.02],[w/2+.02,0],[0,-d/2-.02],[-w/2-.02,0]][i].flatMap((v,k)=>k?[v]:[v,.95]),{ry:i*Math.PI/2,trim:5});
    m.at(0,0,0,0);
    solid({x,z,w:w/2,d:d/2,c:Math.cos(ry),s:Math.sin(ry),y0:y-1,y1:y+2.4,cam:true});
  }
  // A bar that lifts, on its red and white post. It stands open: the lane stays free to walk and to drive.
  function barrier(m,x,z,ry,long,solid) {
    const y=groundH(x,z);
    m.at(x,y,z,ry);
    m.box(.36,1.05,.3,"#d8a528",0,-.05,0);
    m.box(.4,.06,.34,"#3b3d3e",0,1,0);
    const up=1.22, p=t=>[.1+long*t*Math.cos(up),.92+long*t*Math.sin(up),.2];
    for(let k=0;k<6;k++) m.beam(p(k/6),p((k+1)/6),.045,k%2?"#c0362c":"#f1efe8");
    m.at(0,0,0,0);
    solid({x,z,w:.2,d:.17,c:Math.cos(ry),s:Math.sin(ry),y0:y-1,y1:y+1.1});
  }

  // The old wall round the yard of the Westin, its store rooms, and the hut and bar at the gate.
  function westin(m,near,solid) {
    const stone="#cdb88c";
    const wall=(a,b,thick,rise,out)=>{
      const len=Math.hypot(b[0]-a[0],b[1]-a[1]), u=(b[0]-a[0])/len, v=(b[1]-a[1])/len, n=Math.ceil(len/6), ry=Math.atan2(-v,u);
      for(let i=0;i<n;i++) {
        const t=(i+.5)/n, x=lerp(a[0],b[0],t)+v*out*thick/2, z=lerp(a[1],b[1],t)-u*out*thick/2;
        const outside=groundH(x+v*out*(thick/2+1.6),z-u*out*(thick/2+1.6)), low=groundH(x-v*out*(thick/2+1),z+u*out*(thick/2+1));
        const top=Math.max(outside,low)+rise, foot=low-1.2, long=len/n+.06;
        m.box(long,top-foot,thick,stone,x,foot,z,{ry,glow:8});
        m.box(long+.02,.24,thick+.16,"#dcc9a0",x,top-.02,z,{ry,trim:1});
        solid({x,z,w:long/2,d:thick/2,c:Math.cos(ry),s:Math.sin(ry),y0:foot,y1:top+.2,cam:true});
      }
    };
    // From the gate along the streets, round the garden and down to the sea. The outline runs anticlockwise.
    wall([40913.5,19594.8],[40908,19600],1.1,1.2,1);
    wall([40908,19600],YARD[0],2.8,1.2,1);
    wall(YARD[0],YARD[8],2.8,1.2,1);
    wall(YARD[8],YARD[7],2.8,1.1,1);
    wall(YARD[7],YARD[6],2.6,1.1,1);
    wall(YARD[6],YARD[5],2.6,1.1,1);
    wall(YARD[5],YARD[4],1.6,1.2,1);
    wall([40915,19496],[40917,19576],.8,1.35,1);
    wall([40917,19576],[40921.5,19582],.8,1.35,1);
    const shed=(x,z,w,d,h,ry,wallCol,roof)=>{
      const y=groundH(x,z);
      m.at(x,y,z,ry);
      m.box(w,h+.8,d,wallCol,0,-.8,0);
      m.box(w+.3,.14,d+.3,roof,0,h,0);
      if(near) for(let k=0;k<w/.6;k++) m.box(.06,h-.1,.05,"#8a8f90",-w/2+.3+k*.6,.05,d/2+.02);
      m.at(0,0,0,0);
      solid({x,z,w:w/2,d:d/2,c:Math.cos(ry),s:Math.sin(ry),y0:y-1,y1:y+h+.1,cam:true});
    };
    shed(40886.9,19581,11,3,2.6,-.68,"#d9d3c4","#a35a48");
    shed(40898.2,19591.4,11,2.6,2.6,-.69,"#c9ccca","#8b8f96");
    shed(40901.2,19585.4,10.5,2.8,2.6,-.85,"#d8d4c6","#b9a464");
    // An open shelter of beams in the north corner.
    const y=groundH(40895.6,19490.6);
    m.at(40895.6,y,19490.6,.62);
    for(const s of [-1,1]) for(let k=0;k<4;k++) m.box(.16,3,.16,metal,-6.6+k*4.4,-.3,s*2.6);
    for(let k=0;k<7;k++) m.box(14.2,.12,.55,"#b9b7ae",0,2.7,-2.7+k*.9);
    m.at(0,0,0,0);
    hut(m,40918.9,19580.3,.75,solid,2.6,2.6);
    barrier(m,40913.7,19592.2,-.8,4.2,solid);
    board(m,40921.7,19589.6,2.3,solid);
  }

  // Where cars go below ground: the places of OpenStreetMap. at: the middle of the opening, ry: the way it faces,
  // deep: how far the cover reaches back from there, limit: the height on the bar. No picture of these mouths is free
  // to use, so their form is a plain one.
  const MOUTHS=[
    { at:[40848.3,19746], ry:-Math.PI/2, deep:4.6, name:"PORTOMASO", stone:"#d9c8a6", mark:[-3.4,.9] },
    { at:[40857.6,19783.9], ry:-1.6, deep:3.4, wide:3.7, name:"PORTOMASO", stone:"#d9c8a6" },
    { at:[40445,19742.6], ry:Math.PI, deep:3.8, name:"PENDERGARDENS", stone:"#d8d2c4", mark:[-3.3,.6] },
    { at:[40569.3,19708.3], ry:-.95, deep:.9, name:"MERCURY", stone:"#e8e8e4", limit:"2.2M", mark:[3.4,.7] },
    { at:[40601.7,20232.5], ry:-1.97, deep:.8, name:"SPINOLA", stone:"#d9c8a6", limit:"1.95M", mark:[-3.1,.4] },
  ];
  // Letters of straight strokes, four steps wide and high. The sheet of painted signs (engine/signs.js) is full.
  const STROKES={A:"002440 1131",C:"44040040",D:"00043443413000",E:"44040040 0232",G:"440400404222",I:"2420",K:"0004 440240",
    L:"040040",M:"0004224440",N:"00044044",O:"0004444000",P:"0004444202",R:"0004444202 2240",S:"440402424000",T:"0444 2420",
    U:"04004044",X:"0044 0440",Y:"042244 2220",1:"132420",2:"044442020040",5:"440402424000",9:"420204444000",".":"2021"};
  function lettering(m,text,x,y,z,h,col) {
    const size=h/4, wide=h*1.18;
    [...text].forEach((letter,i)=>{
      const u=x+(i-(text.length-1)/2)*wide;
      for(const line of (STROKES[letter]||"").split(" ")) for(let k=2;k<line.length;k+=2) {
        const p=j=>[u+(line[j]-2)*size*.86,y+line[j+1]*size,z];
        m.beam(p(k-2),p(k),h*.075,col);
      }
    });
  }
  function mouth(m,o,near,solid,thing) {
    const {at:[x,z],ry,deep,wide=4.4,name,stone,limit,mark}=o, y=groundH(x,z), c=Math.cos(ry), s=Math.sin(ry), H=2.35, W=wide/2;
    const wall=(u,v,w,d,top)=>{
      const [a,b]=turn(u,v,ry);
      solid({x:x+a,z:z+b,w:w/2,d:d/2,c,s,y0:y-2,y1:y+top,cam:true});
    };
    m.at(x,y,z,ry);
    for(const k of [-1,1]) {
      m.box(.36,H+1.5,deep+.1,stone,k*(W+.18),-1.5,-deep/2,{trim:1});
      wall(k*(W+.18),-deep/2,.36,deep,H);
      m.box(.03,.5,.32,"#d8a528",k*(W-.01),.35,-.12);
    }
    m.box(wide+.9,.62,deep+.3,stone,0,H,-deep/2,{trim:1});
    m.box(wide+1.05,.09,deep+.42,"#efe2c6",0,H+.62,-deep/2);
    // Inside it is dark, with a row of tubes along the ceiling and the shutter rolled up under it.
    m.box(wide,H+1.4,.1,"#131516",0,-1.4,deep>1.5?.06-deep:-.2);
    if(deep>1.5) {
      m.box(wide,.05,deep-.1,"#2b2c2d",0,H-.05,-deep/2);
      for(const v of [.35,.75]) m.box(1.2,.04,.1,"#f4efe0",0,H-.1,-deep*v,{glow:ALWAYS});
      m.box(wide,.3,.3,"#7d8183",0,H-.33,-.4);
    }
    wall(0,-deep+.05,wide,.2,H);
    // The bar with the height that still fits.
    const bar=H-.32;
    for(let i=0;i<8;i++) m.box(wide*.82/8,.13,.07,i%2?"#1d1e1f":"#e3b62f",(i-3.5)*wide*.82/8,bar,.2);
    if(near) for(const k of [-1,1]) m.beam([k*W*.7,bar+.12,.2],[k*W*.7,H+.1,.16],.012,"#4d5052");
    thing(x,z,ry,n=>{
      const text=name+" CAR PARK";
      n.box(wide*.86,.4,.05,"#1b5180",0,H+.12,.175);
      lettering(n,text,0,H+.23,.205,Math.min(.18,wide*.8/text.length/1.18),"#f3f1e8");
      if(limit) { n.box(1.1,.27,.03,"#f2f0e8",0,bar-.07,.25); lettering(n,limit,0,bar-.01,.27,.15,"#a8281f"); }
    });
    m.at(0,0,0,0);
    if(mark) { const [a,b]=turn(...mark,ry); board(m,x+a,z+b,ry,solid); }
  }

  // Everything that stands in the car parks of a window. tools: park(), solid() and the streets, from malta/atlas.js.
  function* furnish(m,cx,cz,list,{extent,park,solid,free,thing}) {
    const inReach=(x,z)=>Math.max(Math.abs(x-cx),Math.abs(z-cz))<extent;
    const lots=list.filter(isLot).map(f=>({f,away:Math.hypot(Math.max(f.x0-cx,cx-f.x1,0),Math.max(f.z0-cz,cz-f.z1,0))})).sort((a,b)=>a.away-b.away);
    let left=LOW?70:260;
    const roads=list.filter(f=>f.type===100);
    if(Math.max(Math.abs(cx-40880),Math.abs(cz-19545))<260) westin(m,Math.hypot(cx-40880,cz-19545)<130,solid);
    for(const o of MOUTHS) if(inReach(...o.at)) mouth(m,o,Math.hypot(cx-o.at[0],cz-o.at[1])<90,solid,thing);
    for(const {f,away} of lots) {
      const k=known(f), near=away<90;
      let bays=f.bays;
      if(!bays) {
        bays=k ? given(k) : yield* planned(f,roads);
        // A lot at the rim of the window doesn't know all of its streets yet.
        if(k || Math.min(f.x0-cx,f.z0-cz)>-extent && Math.max(f.x1-cx,f.z1-cz)<extent) f.bays=bays;
      }
      yield;
      const here=bays.filter(b=>inReach(b.x,b.z) && free(b.x,b.z));
      if(!k?.dusty && (near || !LOW)) yield* lines(m,here.filter(b=>Math.hypot(b.x-cx,b.z-cz)<(LOW?70:130)),near);
      m.at(0,0,0,0);
      for(const b of here) {
        const seed=Math.round(b.x*7+b.z*13);
        if(left<=0 || b.blue || hash2(seed,5)>b.full) continue;
        const way=hash2(seed,9)<.78?1:-1, off=.16*(hash2(seed,3)-.5);
        // The nose of a car is at its -x.
        if(left%24===0) yield;
        if(park(f,b.x-b.dz*off,b.z+b.dx*off,-b.dx*way,b.dz*way,seed,false,true)) left--;
      }
      yield;
      for(const [x,z] of k?.masts||[]) if(inReach(x,z)) mast(m,x,z,14,solid);
      for(const [x,z,ry] of k?.buses||[]) if(inReach(x,z)) bus(m,x,z,ry,near,solid);
      if(k?.booth && inReach(k.booth[0],k.booth[1])) hut(m,...k.booth,solid);
      if(k?.sign && inReach(k.sign[0],k.sign[1])) board(m,...k.sign,solid);
      if(!k?.masts && here.length>11) posts(m,here,solid,free);
    }
  }
  // Lamps stand between the noses of two bays, about 30 m apart.
  function posts(m,bays,solid,free) {
    const set=[];
    for(const b of bays) {
      const x=b.x+b.dx*(b.d+.1)-b.dz*b.w, z=b.z+b.dz*(b.d+.1)+b.dx*b.w;
      if(set.some(([u,v])=>Math.hypot(u-x,v-z)<30) || islandDaylight.lampNear(x,z,15) || !free(x,z)) continue;
      set.push([x,z]);
      lamp(m,x,z,solid);
    }
  }
  function bus(m,x,z,ry,near,solid) {
    const y=groundH(x,z);
    m.at(x,y,z,ry);
    maltaCars.draw(m,{bus:true},!near);
    m.at(0,0,0,0);
    solid({x,z,w:5.4,d:1.27,c:Math.cos(ry),s:Math.sin(ry),y0:y-1,y1:y+3,cam:true});
  }
  return {prepare,level,finish,paint,furnish,parts:{board,barrier,hut}};
})();
