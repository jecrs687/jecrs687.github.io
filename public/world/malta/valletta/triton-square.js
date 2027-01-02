// Everything that stands on Pjazza Tritoni around the fountain, and the bus terminus south of it. Places were read from
// the aerial photograph of 2018 and OpenStreetMap, in metres of the game. The fountain itself is in triton-plaza.js.
//
// The square belongs to people on foot. Cars and taxis reach a small turning circle on its western side. Buses stop only
// at the bays of the terminus. The wooden cabins on two sides of the fountain are the stalls of the market.
"use strict";
const tritonSquare=(()=>{
  const cx=42316.3, cz=22686.4;
  const near=(x,z,reach=300)=>Math.abs(x-cx)<reach && Math.abs(z-cz)<reach;
  const mean=list=>list.reduce(([a,b],[x,z])=>[a+x/list.length,b+z/list.length],[0,0]);

  // ---------- the ground ----------
  const OUTLINE=[[42303.6,22602.4],[42363.5,22641.8],[42368.6,22649.6],[42381.4,22690],[42393.2,22720.2],[42367.6,22739],[42365.8,22742],
    [42366.6,22866],[42356,22858],[42350.4,22846],[42350.4,22744.5],[42334.4,22728.4],[42331,22726.4],[42292.4,22721.8],[42272.4,22738.2],[42251,22755.6],
    [42236,22738],[42269,22710.6],[42276.6,22705],[42280.2,22659.4],[42281.8,22640.8],[42293.4,22633.6],[42294.9,22621.8],[42300.3,22623.2],[42312.4,22616]];
  // Dark setts lead from the bridge at the football ground to the asphalt of the turning circle.
  const SETTS=[[42303.4,22609.3],[42312.4,22616],[42300.3,22623.2],[42294.9,22621.8],[42293.4,22633.6],[42281.8,22640.8],[42280.2,22659.4],
    [42275,22659.4],[42275.9,22643.2],[42279.2,22637.2],[42287.6,22631.4],[42290,22618.6]];
  const TURNING=[[42262.6,22660],[42280.2,22659.4],[42276.6,22705],[42268.6,22712],[42259,22720],[42253.5,22713.4],[42266.6,22701.8],[42268.8,22694],[42265.6,22688.4],[42259.4,22676],[42260.4,22665]];
  const ISLAND=[42268.4,22671.4];
  // The carriageway of the terminus with the avenue that leads to it, and the island in it where buses wait for their next journey.
  const TERMINUS=[[42292.4,22721.8],[42331,22726.4],[42334.4,22728.4],[42350.4,22744.5],[42350.4,22829],[42346.8,22832],[42337.6,22826.8],[42335.6,22838],[42319,22838],
    [42314.4,22800],[42314.4,22739.5],[42309.4,22734],[42299,22731.4],[42191.5,22819.5],[42185,22811.6]];
  const LAYOVER=[[42320.3,22737],[42321.8,22733.6],[42325.6,22733],[42329,22737],[42331.2,22745],[42331.2,22806],[42329.4,22811],[42327.2,22826.6],[42324.2,22826.6],[42320.3,22811]];
  function area(g,pts,color) {
    g.fillStyle=color;g.beginPath();
    for(const [x,z] of pts) g.lineTo(x,z);
    g.closePath();g.fill();
  }
  function paving(g,x,z) {
    if(!near(x,z,330)) return;
    area(g,OUTLINE,"#ff0080");
    area(g,TERMINUS,"#ff00ff");area(g,LAYOVER,"#ff0080");
    area(g,TURNING,"#ff00ff");area(g,SETTS,"#ff30a8");
  }
  const inside=(pts,x,z)=>{
    let odd=false;
    for(let i=0,j=pts.length-1;i<pts.length;j=i++) {
      const [a,b]=pts[i],[c,d]=pts[j];
      if(b>z!==d>z && x<(c-a)*(z-b)/(d-b)+a) odd=!odd;
    }
    return odd;
  };
  // Places where nothing may be planted or put up at random (malta/streets/canopy.js).
  const holds=(x,z)=>near(x,z,170) && (inside(OUTLINE,x,z) || inside(TERMINUS,x,z) || inside(TURNING,x,z));

  // ---------- trees ----------
  // Young trees in rows: the first ones stand flush with the paving, the others in round white planters.
  const TREES=[[42292.2,22657.9],[42291.9,22665.2],[42291.6,22672.5],[42291.1,22679.5],[42290.5,22685.9],[42290,22694],[42293.2,22650.6],
    [42285,22651.1],[42284.2,22656],[42280.9,22699.9],[42280.4,22707],[42291.4,22643],[42285.7,22642],
    [42300,22712],[42307,22712],[42314,22712.7],[42321,22713.2],[42328,22713.8],[42335,22714.5],[42342,22715.4],[42349.2,22716.2],[42356.4,22716.4],
    [42292.4,22717.8],[42299.6,22718.9],[42306.6,22719.2],[42313.4,22719.8],[42320,22720.2]];
  const POTTED=[[42299.6,22658.4],[42300.2,22651.2],[42306.9,22652.2],[42301.2,22643.9],[42308,22645.2],[42301.3,22637.2],
    [42350,22701.4],[42357,22701.6],[42343,22707.4],[42349.6,22707.8],[42356.6,22708.4]];
  const EMPTY=[[42307.1,22657.9],[42299.3,22664.3],[42343.2,22700.8],[42335.6,22707]];
  // Older trees between the shelters of the terminus.
  const SHADE=[[42360,22744.4],[42351.6,22756.2],[42358,22756.8],[42360.4,22768.8],[42362.2,22781.6],[42352,22784],[42360.8,22794.2],[42362.3,22807],[42360.6,22820.2]];

  function planter(m,close) {
    const n=close?28:12;
    m.cyl(.9,.96,.43,n,"#e6e1d6",0,-.06,0,{cap:false});
    m.cyl(.96,.9,.03,n,"#f0ece2",0,.37,0,{cap:false});
    m.cyl(.8,.8,.04,n,"#4b4036",0,.33);
    if(!close) return;
    // The rim is as wide as a hand.
    m.room(n*2,n*6);
    const k=m.n;
    for(let i=0;i<n;i++) for(const r of [.8,.9]) m.v(r*Math.sin(i*TAU/n),.402,r*Math.cos(i*TAU/n),236,231,220,24);
    for(let i=0;i<n;i++) { const a=k+2*i,b=k+2*((i+1)%n); m.t(a,a+1,b);m.t(b,a+1,b+1); }
  }

  // ---------- the long low platforms ----------
  // Slabs of travertine that float a hand above the paving, with a bed of rosemary let into each. People sit on their edges.
  const HIGH=.46;
  const PLATFORMS=[
    {pts:[[42324.8,22626.3],[42336.8,22634.6],[42334.6,22638.1],[42324.6,22631]],bed:[[42326.3,22628.1],[42330.1,22630.8],[42330.1,22633.8],[42326.4,22631.4]]},
    {pts:[[42316.6,22630.3],[42322.8,22634.5],[42322.8,22638.4],[42316.1,22634]],bed:[[42319.5,22633.4],[42321.5,22634.8],[42321.5,22636.7],[42319.5,22635.4]]},
    {pts:[[42359.4,22681.1],[42362.6,22681.2],[42367.5,22695.8],[42364.3,22695.8]],bed:[[42363.4,22689.3],[42364.6,22689.1],[42366.5,22695.1],[42365.3,22695.2]]},
    {pts:[[42375.9,22701.4],[42379.9,22702],[42384.6,22717.4],[42381.9,22719.2]],bed:[[42379.4,22712],[42382,22711.4],[42383.7,22716.8],[42381.9,22718]]}];
  const shrink=(pts,by)=>{
    const [a,b]=mean(pts);
    return pts.map(([x,z])=>{ const l=Math.hypot(x-a,z-b); return [a+(x-a)*(l-by)/l,b+(z-b)*(l-by)/l]; });
  };
  // A flat shape between two heights, given clockwise as seen from above.
  function slab(m,pts,y0,y1,col,{tag=24,shade=.86,top=true}={}) {
    const [r,g,b]=rgbOf(col), n=pts.length;
    m.room(n*5,n*9);
    for(let i=0;i<n;i++) {
      const k=m.n,p=pts[i],q=pts[(i+1)%n];
      for(const [[x,z],y,s] of [[p,y0,shade],[q,y0,shade],[q,y1,1],[p,y1,1]]) m.v(x,y,z,r*s,g*s,b*s,tag);
      m.t(k,k+2,k+1);m.t(k,k+3,k+2);m.t(k,k+1,k+2);m.t(k,k+2,k+3);
    }
    if(!top) return;
    const k=m.n;
    for(const [x,z] of pts) m.v(x,y1,z,r,g,b,tag);
    for(let i=1;i<n-1;i++) { m.t(k,k+i+1,k+i);m.t(k,k+i,k+i+1); }
  }
  function platform({pts,bed},x,z) {
    const own=list=>list.map(([a,b])=>[a-x,b-z]), out=own(pts), hole=own(bed);
    const stone="#c9b199", light="#d8c4ac";
    return (m,close)=>{
      slab(m,shrink(out,.34),-.5,HIGH-.16,"#5c5047",{top:false});
      slab(m,out,HIGH-.17,HIGH,stone,{shade:.8});
      // Joints between the slabs of the top, across the length.
      if(close) {
        const long=Math.hypot(out[1][0]-out[2][0],out[1][1]-out[2][1])<Math.hypot(out[0][0]-out[1][0],out[0][1]-out[1][1]);
        const [a,b,c,d]=long?[out[0],out[1],out[3],out[2]]:[out[0],out[3],out[1],out[2]];
        const n=Math.round(Math.hypot(a[0]-b[0],a[1]-b[1])/1.15);
        for(let i=1;i<n;i++) {
          const p=[lerp(a[0],b[0],i/n),HIGH+.001,lerp(a[1],b[1],i/n)],q=[lerp(c[0],d[0],i/n),HIGH+.001,lerp(c[1],d[1],i/n)];
          m.beam(p,q,.007,"#8a7663");
        }
        const p=[(a[0]+c[0])/2,HIGH+.001,(a[1]+c[1])/2],q=[(b[0]+d[0])/2,HIGH+.001,(b[1]+d[1])/2];
        m.beam(p,q,.007,"#8a7663");
      }
      slab(m,shrink(hole,-.07),HIGH,HIGH+.025,light);
      slab(m,hole,HIGH,HIGH+.032,"#5a4c3d",{tag:0});
      const [u,v]=mean(hole);
      for(let i=0;i<(close?26:9);i++) {
        const s=hash2(i,41),t=hash2(i,42);
        const px=lerp(lerp(hole[0][0],hole[1][0],s),lerp(hole[3][0],hole[2][0],s),t), pz=lerp(lerp(hole[0][1],hole[1][1],s),lerp(hole[3][1],hole[2][1],s),t);
        m.tuft(lerp(px,u,.08),HIGH+.03,lerp(pz,v,.08),.24+.26*hash2(i,43),i%3?"#6c7a52":"#7f8a5c",i%4?"#8f9a72":"#9a8bb5");
      }
    };
  }

  // ---------- the market ----------
  // Cabins of brown timber with a flat pale roof. The front opens upwards and shades the counter.
  // [x, z, how it is turned (its front looks along +z before that), what it sells]
  const LONG=5, DEEP=2.44, TALL=2.62;
  const CABINS=[[42283.6,22659.5,1.52,"PASTIZZI"],[42283,22666.4,1.52,"NOUGAT"],[42282.4,22673.3,1.52,"SNACKS"],[42281.8,22680.2,1.52,"SOUVENIRS"],[42281.2,22687.1,1.52,"HATS"],
    [42323.9,22722,3.07,"COFFEE"],[42330.9,22722.6,3.07,"PASTIZZI"],[42337.9,22723.2,3.07,"FRUIT"],[42344.9,22723.8,3.07,"SOUVENIRS"],[42351.9,22724.4,3.07,"ICE CREAM"],
    [42344.6,22727.6,-.07,"SNACKS"],[42351.6,22728.5,-.07,"NOUGAT"]];
  const BROWN="#6d4b33", DARK="#4c3425", STEEL="#4d4a46";
  const LINES={PASTIZZI:"Ricotta or peas? They came out of the oven just now.",NOUGAT:"Try a piece of qubbajt. We make it for every festa.",SNACKS:"A ftira for the bus? It keeps you going until Gozo.",
    SOUVENIRS:"The little yellow buses are the last of the old ones.",HATS:"Take a hat. There is no shade before the fountain.",COFFEE:"Sit down, I will bring it to you. The bus can wait.",
    FRUIT:"Prickly pears, already peeled. You are safe.","ICE CREAM":"Pistachio is what everybody takes. Take lemon."};
  function goods(m,kind,close) {
    const many=close?1:.35, back=-DEEP/2+.13;
    const row=(n,y,z,draw)=>{ for(let i=0;i<n*many;i++) draw(lerp(-LONG/2+.35,LONG/2-.35,(i+.5)/(n*many)),y,z,i); };
    const pick=(list,i,k=3)=>list[Math.floor(hash2(i,k)*list.length)];
    // Three shelves along the back.
    for(const y of [.95,1.4,1.85]) m.box(LONG-.4,.035,.34,"#c99a5f",0,y,back+.18);
    if(kind==="SOUVENIRS" || kind==="HATS") {
      const bright=["#c8362f","#f2efe6","#2f6fa8","#e8b63a","#3f8f7a","#d9d2c2"];
      for(const [j,y] of [.985,1.435,1.885].entries()) row(17,y,back+.17,(x,h,z,i)=>m.box(.13+.1*hash2(i,j),.14+.16*hash2(i,j+4),.14,pick(bright,i,j),x,h,z,{glow:1}));
      // Straw hats on the front of the counter, scarves and bags from the edge of the roof.
      row(kind==="HATS"?9:4,1.12,DEEP/2+.04,(x,h,z,i)=>{ m.cyl(.2,.19,.025,close?14:7,pick(["#d9bd84","#e9dcc0","#c9a463"],i),x,h,z);m.cyl(.11,.095,.11,close?12:6,"#d3b478",x,h+.02,z); });
      row(12,1.6,DEEP/2-.12,(x,h,z,i)=>m.box(.2,.44+.12*hash2(i,9),.04,pick(bright,i,6),x,h,z,{glow:1}));
    } else if(kind==="FRUIT") {
      const fruit=["#e58a1f","#d23a2a","#8fb03a","#e9c53b","#b8425c"];
      for(let i=0;i<8;i++) {
        const x=-LONG/2+.52+i*.565, col=fruit[i%5];
        m.box(.52,.16,.46,"#b98450",x,1.1,DEEP/2+.02);
        for(let k=0;k<(close?11:3);k++) m.blob(.062,.06,.062,col,x-.17+.115*(k%4),1.27+.05*Math.floor(k/8),DEEP/2-.12+.13*(Math.floor(k/4)%3));
      }
      for(const y of [.985,1.435]) row(18,y,back+.17,(x,h,z,i)=>m.cyl(.045,.04,.26,6,pick(["#e58a1f","#9c2b3b","#e9c53b"],i),x,h,z));
    } else {
      // Drinks on the shelves, and a warm glass case on the counter.
      const cans=["#c8202c","#1f6fb4","#e8892b","#3a8a4a","#e9e4d8","#6b3f22"];
      for(const [j,y] of [.985,1.435,1.885].entries()) row(24,y,back+.16,(x,h,z,i)=>m.cyl(.034,.034,j===1?.24:.13,6,cans[Math.floor(i/4+j)%6],x,h,z));
      const sweet=kind==="NOUGAT", ice=kind==="ICE CREAM";
      for(const s of [-1,1]) {
        const x=s*1.18;
        m.box(1.7,.06,.52,STEEL,x,1.08,DEEP/2-.14);
        for(let i=0;i<(close?20:6);i++) {
          const u=x-.72+.16*(i%10), v=DEEP/2-.25+.2*Math.floor(i/10);
          if(ice) m.cyl(.06,.065,.09,8,pick(["#f3e3bd","#b9cf86","#e7a3a8","#6b4632","#f4f0e6"],i),u,1.14,v);
          else if(sweet) m.box(.12,.07,.15,pick(["#f1e4c8","#d9a35a","#e7c9c0","#b5764a"],i),u,1.14,v,{glow:1});
          else m.blob(.07,.032,.045,pick(["#d99f4e","#c98a3a","#e2b063"],i),u,1.165,v);
        }
        if(close) {
          for(const u of [-.84,.84]) m.box(.025,.36,.5,"#a9b4b4",x+u,1.12,DEEP/2-.13);
          m.box(1.72,.02,.5,"#a9b4b4",x,1.46,DEEP/2-.13);m.box(1.72,.03,.02,"#a9b4b4",x,1.12,DEEP/2+.12);
          m.box(1.6,.02,.05,"#ffe2ae",x,1.435,DEEP/2-.05,{glow:NIGHT});
        }
      }
      if(kind==="COFFEE") m.box(.72,.46,.44,"#b9bcbc",0,1.08,-.5,{trim:30/8});
    }
  }
  function cabin(kind,closed) {
    return (m,close)=>{
      const w=LONG/2,d=DEEP/2, slats=close?.17:LONG;
      m.box(LONG-.12,.5,DEEP-.12,"#2f2b28",0,-.42,0);
      m.box(LONG,.05,DEEP,STEEL,0,.08,0);
      // Three closed sides of upright boards.
      m.box(LONG,TALL-.13,.07,BROWN,0,.13,-d+.035);
      for(const s of [-1,1]) m.box(.07,TALL-.13,DEEP,BROWN,s*(w-.035),.13,0);
      if(close) {
        for(let x=-w+.09;x<w;x+=slats) m.box(.035,TALL-.2,.03,DARK,x,.15,-d-.01);
        for(let z=-d+.09;z<d;z+=slats) for(const s of [-1,1]) m.box(.03,TALL-.2,.035,DARK,s*(w+.01),.15,z);
      }
      // The counter, the corner posts and the beam above the opening.
      m.box(LONG-.1,.9,.07,BROWN,0,.13,d-.035);
      if(close) for(let x=-w+.09;x<w;x+=slats) m.box(.035,.86,.03,DARK,x,.15,d+.01);
      m.box(LONG+.06,.05,.52,"#b98a5c",0,1.03,d-.09);
      m.box(LONG,.34,.09,BROWN,0,TALL-.34,d-.03);
      for(const s of [-1,1]) m.box(.12,TALL-.1,.12,DARK,s*(w-.06),.1,d-.06);
      // The roof: a pale sheet with a thin dark edge.
      m.box(LONG+.24,.1,DEEP+.26,STEEL,0,TALL,0);
      m.box(LONG+.16,.05,DEEP+.18,"#cfccc3",0,TALL+.1,0);
      if(closed) {
        m.box(LONG-.24,1.24,.05,BROWN,0,1.08,d-.02);
        if(close) for(let x=-w+.2;x<w-.12;x+=slats) m.box(.03,1.2,.03,DARK,x,1.1,d+.015);
      } else {
        // The raised shutter: two sheets of boards on a pair of stays.
        const y0=TALL-.3,y1=TALL+.03,z0=d+.04,z1=d+1.18,k=m.n;
        m.room(8,24);
        for(const [e,f] of [[0,1],[-.05,.82]]) for(const [x,y,z] of [[-w+.12,y0,z0],[w-.12,y0,z0],[w-.12,y1,z1],[-w+.12,y1,z1]]) {
          const [r,g,b]=rgbOf(BROWN);
          m.v(x,y+e,z,r*f,g*f,b*f,16);
        }
        for(const o of [0,4]) { m.t(k+o,k+o+1,k+o+2);m.t(k+o,k+o+2,k+o+3);m.t(k+o,k+o+2,k+o+1);m.t(k+o,k+o+3,k+o+2); }
        m.beam([-w+.12,y1-.02,z1],[w-.12,y1-.02,z1],.03,DARK);
        for(const s of [-1,1]) m.beam([s*(w-.2),1.35,d+.02],[s*(w-.2),y1-.06,z1-.12],.016,"#a9aaa6");
        // Inside: a pale floor, a lit ceiling and the goods.
        m.floor(LONG-.2,DEEP-.2,"#8d8479",0,.14,0);
        m.box(LONG-.8,.03,.1,"#ffe9c4",0,TALL-.06,.2,{glow:NIGHT});
        goods(m,kind,close);
      }
      if(close) {
        vallettaSights.letters(m,kind,0,TALL-.27,d+.03,.19,"#efe6d2");
        // The meter box and the cable behind.
        m.box(.36,.5,.14,"#a5a59f",w-.55,.5,-d-.08);
        m.beam([w-.55,1,-d-.06],[w-.55,TALL,-d-.06],.018,"#77756f");
      }
    };
  }
  // Tables under parasols between the cabins and the trees, and three pedlars by the bridge.
  const TABLES=[[42287.6,22662.6],[42287.2,22669.6],[42286.4,22683.6],[42327.4,22717.4],[42341.4,22718.6],[42348.4,22719.2]];
  const PEDLARS=[[42366.4,22661.8,1.9,"#e9e4d6"],[42364.6,22666,1.9,"#7b8580"],[42368.3,22667,1.9,"#dfe3e2"]];
  function parasol(m,r,y,col,close,sides=8) {
    const c=rgbOf(col), n=sides;
    m.cyl(.03,.026,y+.5,6,"#8a8d8c",0,0);
    m.room(3*n,6*n);
    for(let i=0;i<n;i++) {
      const a=(i+.5)*TAU/n,b=a+TAU/n,k=m.n,f=.93+.07*(i%2);
      m.v(0,y+.5,0,c[0],c[1],c[2]);
      for(const t of [a,b]) m.v(r*Math.sin(t),y,r*Math.cos(t),c[0]*f,c[1]*f,c[2]*f);
      m.t(k,k+1,k+2);m.t(k,k+2,k+1);
      if(close) {
        m.beam([0,y+.47,0],[r*Math.sin(a),y-.02,r*Math.cos(a)],.012,"#8a8d8c");
        const mid=(a+b)/2,l=r*Math.cos(Math.PI/n);
        m.box(2*r*Math.sin(Math.PI/n),.16,.012,col,l*Math.sin(mid),y-.15,l*Math.cos(mid),{ry:mid,glow:1});
      }
    }
  }
  const setting=(m,close)=>{
    parasol(m,1.35,2.25,"#efe7d4",close);
    m.cyl(.24,.24,.05,12,"#5a5a58",0,0);
    m.cyl(.4,.4,.035,close?18:8,"#d8cbb2",0,.72);
    if(!close) return;
    for(let i=0;i<3;i++) {
      const a=i*TAU/3+.5,[x,z]=[.82*Math.sin(a),.82*Math.cos(a)];
      m.box(.4,.035,.4,"#b98a5c",x,.44,z,{ry:a});
      m.box(.4,.36,.03,"#b98a5c",x*1.23,.47,z*1.23,{ry:a});
      for(const s of [-1,1]) for(const t of [-1,1]) { const [u,v]=turn(s*.17,t*.17,a); m.cyl(.014,.014,.44,4,"#8a5a34",x+u,0,z+v); }
    }
    m.cyl(.04,.035,.09,8,"#f4f0e6",.12,.755,.06);m.cyl(.03,.03,.14,6,"#c8202c",-.13,.755,-.05);
  };
  const pedlar=(col,seed)=>(m,close)=>{
    parasol(m,1.72,2.2,col,close,4);
    m.box(1.7,.05,.8,"#b98a5c",0,.78,.2);m.box(1.66,.5,.02,seed%2?"#2f6fa8":"#a8352c",0,.28,.6,{glow:1});
    for(const s of [-1,1]) for(const z of [-.14,.54]) m.cyl(.02,.02,.8,4,"#7a5230",s*.8,0,z);
    for(let i=0;i<(close?22:6);i++) m.box(.09+.06*hash2(i,seed),.05+.12*hash2(i,seed+1),.11,["#e8b63a","#c8362f","#f2efe6","#2f6fa8","#3f8f7a"][Math.floor(5*hash2(i,seed+2))],-.75+.15*(i%11),.83,.02+.32*Math.floor(i/11),{glow:1});
  };

  // ---------- lights and small things ----------
  // Tall slim masts, each with a few floodlights near the top.
  const MASTS=[[42308.7,22640.6],[42307.3,22668.4],[42344.9,22656.6],[42346.8,22697.4],[42310.4,22708.6],[42288.2,22699.4],[42340.4,22718.9],[42372,22690]];
  const mast=(m,close)=>{
    m.cyl(.13,.07,11.6,close?10:6,"#6f7372",0,-.1);
    m.cyl(.2,.2,.05,10,"#5b5f5e",0,0);
    for(let i=0;i<4;i++) {
      const a=.4+i*TAU/4,h=9.4+.55*(i%3),p=(r,y)=>[r*Math.sin(a),y,r*Math.cos(a)];
      m.beam(p(0,h),p(.34,h+.05),.03,"#565b5a");
      m.box(.3,.26,.24,"#3f4443",...p(.46,h-.08),{ry:a});
      m.pane(.26,.2,"#f3ead2",...p(.585,h-.05),{ry:a,glow:NIGHT});
    }
  };
  const BINS=[[42297.4,22627],[42338.4,22641.6],[42356,22678.4],[42371.4,22699],[42289,22708],[42360.4,22711.4]];
  const bin=m=>{
    m.box(.62,1.06,.62,"#383b3c",0,0,0,{trim:30/8});m.box(.66,.08,.66,"#565b5b",0,1.06,0);
    m.box(.4,.16,.02,"#17191a",0,.8,.315,{glow:1});
  };
  // A grating beside the market covers the shaft of the rooms below.
  const GRATE=[42279.8,22693,2.7,1.9,1.52];
  // Sheets of glass let into the paving over the remains of the outwork that stood here.
  const GLASS=[[42341.8,22651.1,9.8,1.9,.06],[42339.7,22669.2,2.8,2.9,-.12]];
  function glass(w,d) {
    return m=>{
      m.box(w,.05,d,"#6d716f",0,-.02,0,{trim:30/8});
      const n=Math.round(w/1.6);
      for(let i=0;i<n;i++) m.box(w/n-.09,.012,d-.16,"#26343a",-w/2+(i+.5)*w/n,.028,0,{glow:2});
    };
  }

  // ---------- the terminus ----------
  const SHELTERS=[22749.9,22762.8,22775.4,22788,22800.7,22813.4,22826];
  // The front of the bus stands at the end of its bay. Every bus looks towards the shelters.
  const BAYS=[[42347.8,22740.5],[42347.9,22746.8],[42347.6,22753],[42347.7,22759.6],[42347.6,22766.2],[42347.6,22772.6],[42347.9,22779],[42347.6,22785.6],[42347.4,22792.4],[42347.4,22799.2],[42347.4,22805.6],[42347.4,22812.2],[42347.4,22818.6],[42347.4,22825]];
  const SLANT=-.863, IN_BAY=LOW?[1,4,7,11]:[1,2,4,7,8,10,12], WAITING=LOW?[1,4]:[0,1,3,5,6,8];
  function shelter(m,close) {
    const w=10.2,d=5;
    m.box(w,.2,d,"#e4e4df",0,3.02,0,{trim:30/8});m.box(w-.1,.1,d-.1,"#8d9492",0,2.93,0,{trim:30/8});
    for(let i=0;i<4;i++) for(const z of [-1.9,1.9]) m.cyl(.07,.07,3.3,close?10:6,"#7d8483",-w/2+.9+i*(w-1.8)/3,-.35,z);
    if(!close) return;
    for(let i=0;i<3;i++) {
      const x=-w/2+.9+(i+.5)*(w-1.8)/3;
      for(const y of [.95,1.02]) m.beam([x-1.25,y,0],[x+1.25,y,0],.018,"#7d8483");
      for(const e of [-1.2,1.2]) m.box(.05,.6,.05,"#7d8483",x+e,.44,0);
      for(const s of [-1,1]) { m.box(2.2,.06,.42,"#b98a5c",x,.44,s*.42);for(const e of [-1,1]) m.box(.05,.44,.36,"#6b7170",x+e*.9,0,s*.42); }
      m.box(1.5,.05,.12,"#fff1d0",x,2.9,0,{glow:NIGHT});
    }
    // The timetable, and the next departures on a dark screen.
    m.box(.9,1.3,.06,"#2c6e3c",-w/2+.35,.9,-1.9);m.box(.78,1.1,.07,"#f1efe6",-w/2+.35,1,-1.9,{glow:1});
    m.box(1.5,.36,.1,"#16191b",w/2-1.2,2.5,1.9);
    for(let i=0;i<3;i++) m.box(1.3-.3*hash2(i,8),.035,.11,"#f0a52c",w/2-1.24,2.58+.08*i,1.9,{glow:NIGHT});
  }
  // The post at the end of a bay, with its number on a green plate.
  const post=m=>{ m.cyl(.045,.045,2.7,8,"#8b908f",0,-.1);m.box(.44,.56,.05,"#2c6e3c",0,2.02,0,{glow:1});m.box(.3,.2,.055,"#f1efe6",0,2.26,0,{glow:1}); };

  // ---------- everything in its place ----------
  function props() {
    const put=(x,z,draw,o)=>W3D.put(x,z,m=>draw(m,true),m=>draw(m,false),o);
    const [ex,ez]=ISLAND;
    put(ex,ez,m=>{ m.cyl(2.1,1.95,.1,28,"#a4503f",0,-.03);m.cyl(2.25,2.25,.06,28,"#c9c4b8",0,-.03); });
    W3D.round(ex,ez,2,.3);
    for(const [i,[x,z]] of TREES.entries()) {
      const y=groundH(x,z);
      maltaCanopy.plant("holm",x,z,2.9+.8*hash2(i,51),{y,seed:x*77+z});
      put(x,z,m=>{ m.box(1.3,.03,1.3,"#8d8378",0,-.012,0);m.box(1.14,.034,1.14,"#463c33",0,-.012,0); },{y,hug:0});
    }
    for(const [i,[x,z]] of [...POTTED,...EMPTY].entries()) {
      const y=groundH(x,z);
      if(i<POTTED.length) maltaCanopy.plant("holm",x,z,2.6+.6*hash2(i,52),{y:y+.34,seed:x*77+z});
      put(x,z,planter,{y});W3D.round(x,z,.96,.4,y);
    }
    for(const [i,[x,z]] of SHADE.entries()) maltaCanopy.plant(i%3?"ficus":"holm",x,z,6+1.6*hash2(i,53));
    for(const p of PLATFORMS) {
      const [x,z]=mean(p.pts), y=Math.min(...p.pts.map(q=>groundH(...q)))+.02, top=y+HIGH;
      put(x,z,platform(p,x,z),{y});
      // Solid and walkable in strips across its length.
      const [a,b,c,d]=p.pts, long=Math.hypot(a[0]-b[0],a[1]-b[1])>Math.hypot(b[0]-c[0],b[1]-c[1]);
      const [p0,p1,q0,q1]=long?[a,b,d,c]:[a,d,b,c], n=6, ry=Math.atan2(-(p1[1]-p0[1]+q1[1]-q0[1]),p1[0]-p0[0]+q1[0]-q0[0]);
      for(let i=0;i<n;i++) {
        const t=(i+.5)/n,u=[lerp(p0[0],p1[0],t),lerp(p0[1],p1[1],t)],v=[lerp(q0[0],q1[0],t),lerp(q0[1],q1[1],t)];
        const wide=(Math.hypot(p1[0]-p0[0],p1[1]-p0[1])+Math.hypot(q1[0]-q0[0],q1[1]-q0[1]))/2/n;
        const deep=Math.abs((v[0]-u[0])*Math.sin(ry)+(v[1]-u[1])*Math.cos(ry));
        W3D.mass((u[0]+v[0])/2,(u[1]+v[1])/2,wide+.1,deep,ry,y-1,top);
        if(i%2) {
          const side=Math.sign((v[0]-u[0])*Math.sin(ry)+(v[1]-u[1])*Math.cos(ry));
          W3D.seats(u[0],u[1],top,ry,[[0,side*.2,side>0?Math.PI:0]]);
        }
      }
    }
    for(const [i,[x,z,ry,kind]] of CABINS.entries()) {
      const y=groundH(x,z);
      put(x,z,cabin(kind,i===4),{ry,y});
      const wall=(u,v,w,d,h=TALL+.1)=>{ const [a,b]=turn(u,v,ry);W3D.block(x+a,z+b,w,d,ry,y-1,y+h); };
      if(i===4) { wall(0,0,LONG,DEEP);continue; }
      wall(0,-DEEP/2+.18,LONG,.36);wall(0,DEEP/2-.12,LONG+.06,.5,1.08);
      for(const s of [-1,1]) wall(s*(LONG/2-.06),0,.12,DEEP);
      W3D.plat(x,z,LONG-.2,DEEP-.2,ry,y+.14);
      const [a,b]=turn(0,.4,ry);
      W3D.lamp(x+a,y+2.3,z+b,5,"#ffd9a0",.8);
    }
    for(const [x,z] of TABLES) { put(x,z,setting);W3D.round(x,z,.45,.75);W3D.seats(x,z,groundH(x,z)+.475,0,[0,1,2].map(i=>{ const a=i*TAU/3+.5;return [.82*Math.sin(a),.82*Math.cos(a),a+Math.PI]; })); }
    for(const [i,[x,z,ry,col]] of PEDLARS.entries()) { put(x,z,pedlar(col,i),{ry});const [a,b]=turn(0,.2,ry);W3D.block(x+a,z+b,1.7,.8,ry,groundH(x,z)-.3,groundH(x,z)+.86,false); }
    for(const [x,z] of MASTS) { const y=groundH(x,z);put(x,z,mast,{y});W3D.round(x,z,.16,11,y);W3D.streetLamp(x,y+9.6,z,{r:19}); }
    for(const [i,[x,z]] of BINS.entries()) { put(x,z,bin,{ry:i*.7});W3D.block(x,z,.62,.62,i*.7,groundH(x,z)-.3,groundH(x,z)+1.1,false); }
    for(const [x,z,w,d,ry] of GLASS) put(x,z,glass(w,d),{ry,hug:0});
    const [gx,gz,gw,gd,gry]=GRATE;
    put(gx,gz,(m,close)=>{
      m.box(gw,.06,gd,"#4d4a46",0,-.02,0,{trim:30/8});
      for(let i=0;i<(close?22:0);i++) m.box(.05,.014,gd-.16,"#8a8882",-gw/2+.12+i*(gw-.24)/21,.04,0,{trim:30/8});
    },{ry:gry,hug:0});

    for(const z of SHELTERS) {
      const x=42357.1,y=groundH(x,z);
      put(x,z,shelter,{y});
      for(const v of [-1.9,1.9]) for(let i=0;i<4;i++) W3D.round(x-4.2+i*2.8,z+v,.09,3,y);
      W3D.block(x,z,8.4,1.24,0,y-.5,y+.5,false);W3D.block(x,z,8.4,.1,0,y-.5,y+1.05,false);
      W3D.seats(x,z,y+.505,0,[-1,1].flatMap(s=>[-3,-2.5,0,.6,2.7].map(u=>[u,s*.46,s>0?0:Math.PI])));
      for(const e of [-3,3]) W3D.lamp(x+e,y+2.8,z,6,"#ffe6bd",.7);
    }
    const [dx,dz]=turn(1,0,SLANT);
    const bus=(x,z,ry)=>{
      W3D.put(x,z,m=>maltaCars.draw(m,{bus:true}),m=>maltaCars.draw(m,{bus:true},true),{ry});
      const y=groundH(x,z);
      W3D.block(x,z,10.8,2.5,ry,y-.5,y+3.1);
    };
    for(const [i,[x,z]] of BAYS.entries()) {
      // A yellow line on both sides of the bay, and its post on the kerb.
      const line=(u,w,l,col)=>{ const [a,b]=turn(-l/2-.4,u,SLANT);put(x+a,z+b,m=>m.floor(l,w,col,0,.035,0,{trim:3}),{ry:SLANT,hug:0}); };
      line(-2.1,.12,11.2,"#d8b23c");
      put(x+2.6*dx+.3,z+2.6*dz-1.2,post,{ry:Math.PI/2});
      if(IN_BAY.includes(i)) bus(x-5.5*dx,z-5.5*dz,SLANT);
    }
    for(const i of WAITING) bus(42326,22740.4+6.9*i,SLANT+Math.PI);
  }
  // Who stands behind the counters: [x, z, the way they look, what they say].
  const sellers=()=>CABINS.filter((c,i)=>i!==4 && !(LOW && i%2)).map(([x,z,ry,kind])=>{
    const [a,b]=turn(.5-hash2(x,z),.35,ry);
    return [x+a,z+b,ry,LINES[kind],kind];
  });
  return {paving,holds,props,sellers};
})();
