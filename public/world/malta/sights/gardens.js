// Four small places: the square beside Portomaso, Spinola Palace with its garden, Independence Garden
// in Sliema (the cat park) and the corner for cats on Triq Spinola. Paths, hedges, benches and roofs were
// measured in the official aerial photograph and laser survey of 2018, their looks in open photographs.
// Sources and what is estimated: docs/ST-JULIANS-BAYS.md.
"use strict";
const maltaGardens=(()=>{
  const both=[-1,1], iron="#23272a", pale="#e6d8ba", lime="#dcc08d", green="#23613f", stone="#cbb58c", DECK="#b39385", LEAF="#4b632c";
  const PAVED="#ff0080", BRICK="#ff5080", SOIL="#ff0000", LAWN="rgb(0,100,0)";
  const inside=(poly,x,z)=>inPoly(poly,x,z);
  const near=(x,z,cx,cz,r)=>Math.abs(x-cx)<r && Math.abs(z-cz)<r;
  const put=(x,z,draw,o)=>W3D.put(x,z,m=>draw(m,!LOW),m=>draw(m,false),o);
  const close=(x,z,draw,o)=>W3D.put(x,z,m=>draw(m,!LOW),null,o);
  const ring=(x,z,r,n,from=0,to=TAU)=>Array.from({length:n+1},(_,i)=>{ const a=lerp(from,to,i/n); return [x+r*Math.cos(a),z+r*Math.sin(a)]; });
  // The distance from a point to a line of points, and the nearest place on it.
  function beside(line,x,z) {
    let best=[1e9,x,z];
    for(let i=1;i<line.length;i++) {
      const [a,b]=line[i-1],p=line[i][0]-a,q=line[i][1]-b,t=clamp(((x-a)*p+(z-b)*q)/(p*p+q*q||1),0,1),u=a+t*p,v=b+t*q,d=Math.hypot(x-u,z-v);
      if(d<best[0]) best=[d,u,v];
    }
    return best;
  }
  function area(g,pts,color) { g.fillStyle=color;g.beginPath();for(const p of pts) g.lineTo(...p);g.closePath();g.fill(); }
  function path(g,pts,w,color) { g.strokeStyle=color;g.lineWidth=w;g.lineJoin=g.lineCap="round";g.beginPath();for(const p of pts) g.lineTo(...p);g.stroke(); }
  function quad(m,a,b,c,d,col,tag=8) {
    const k=m.n,rgb=rgbOf(col);
    m.room(4,6);for(const p of [a,b,c,d]) m.v(...p,...rgb,tag);m.t(k,k+1,k+2);m.t(k,k+2,k+3);
  }
  // A level surface with the outline `pts`, measured from the middle of the drawing.
  function slab(m,pts,y,col,tag=24) {
    const k=m.n,rgb=rgbOf(col),faces=THREE.ShapeUtils.triangulateShape(pts.map(p=>new THREE.Vector2(...p)),[]);
    m.room(pts.length,faces.length*3);for(const [x,z] of pts) m.v(x,y,z,...rgb,tag);
    for(const [a,b,c] of faces) {
      const [q,r,s]=[pts[a],pts[b],pts[c]],over=(r[0]-q[0])*(s[1]-q[1])-(r[1]-q[1])*(s[0]-q[0])>0;
      m.t(k+a,k+(over?c:b),k+(over?b:c));
    }
  }
  // Calls draw for pieces of a line, each at most `step` long: middle, length, turn, and its two ends.
  function pieces(line,step,draw) {
    for(let i=1;i<line.length;i++) {
      const [a,b]=line[i-1],[c,d]=line[i],len=Math.hypot(c-a,d-b),n=Math.max(1,Math.ceil(len/step)),ry=Math.atan2(b-d,c-a);
      for(let k=0;k<n;k++) {
        const p=[lerp(a,c,k/n),lerp(b,d,k/n)],q=[lerp(a,c,(k+1)/n),lerp(b,d,(k+1)/n)];
        draw((p[0]+q[0])/2,(p[1]+q[1])/2,len/n,ry,p,q);
      }
    }
  }
  // ---------- parts that stand in more than one of the places ----------
  function hedge(line,{w=.95,h=.85,col=LEAF}={}) {
    pieces(line,3,(x,z,len,ry)=>{
      const y=groundH(x,z);
      put(x,z,m=>m.box(len+.3,h+.12,w,col,0,-.12,0),{ry,y,berth:.2});
      W3D.block(x,z,len,w*.8,ry,y-.4,y+h*.9,false);
    });
  }
  function wall(line,h,{w=.3,col=stone,cap=pale,foot=.8,cam=false}={}) {
    pieces(line,6,(x,z,len,ry,p,q)=>{
      const y=Math.max(groundH(...p),groundH(...q)),low=Math.min(groundH(...p),groundH(...q),groundH(x,z))-foot;
      put(x,z,m=>{ m.box(len+.02,y+h-low,w,col,0,low-y,0,{trim:1});m.box(len+.06,.1,w+.12,cap,0,h,0,{trim:3}); },{ry,y});
      W3D.block(x,z,len,w,ry,low,y+h+.1,cam);
    });
  }
  // Black railings on the ground, or on a wall `lift` high.
  function railing(line,{lift=0,h=1,solid=true,level}={}) {
    pieces(line,3,(x,z,len,ry,p,q)=>{
      const y=level??(groundH(...p)+groundH(...q))/2,rise=level==null?(groundH(...q)-groundH(...p))/2:0;
      put(x,z,(m,fine)=>{
        const at=u=>lift+u/(len/2)*rise;
        for(const v of [.1,h-.06]) m.beam([-len/2,at(-len/2)+v,0],[len/2,at(len/2)+v,0],.022,iron);
        const n=Math.max(1,Math.round(len/(fine?.15:.5)));
        for(let i=0;i<n;i++) { const u=(i/n-.5)*len; m.box(i?.018:.05,h,i?.018:.05,iron,u,at(u),0); }
      },{ry,y});
      if(solid) W3D.block(x,z,len,.1,ry,y-.3,y+lift+h,false);
    });
  }
  function bench(x,z,ry,col,leg=iron) {
    const y=groundH(x,z);
    put(x,z,(m,fine)=>{
      for(const e of [-.72,.72]) { m.box(.05,.42,.44,leg,e,0,0,{tz:.86});m.beam([e,.4,-.2],[e,.9,-.32],.024,leg); }
      if(!fine) { m.box(1.8,.05,.46,col,0,.42,0,{trim:2});m.box(1.8,.4,.05,col,0,.52,-.27,{trim:2});return; }
      for(let i=0;i<5;i++) m.box(1.8,.034,.075,col,0,.42,-.19+.095*i,{trim:2});
      for(let i=0;i<4;i++) m.box(1.8,.07,.03,col,0,.52+.105*i,-.235-.026*i,{trim:2});
    },{ry,y});
    W3D.block(x,z,1.84,.56,ry,y-.3,y+.5,false);
    W3D.seats(x,z,y+.46,ry,[[-.5,.06,0],[.42,.06,0]]);
  }
  // A table with a bench on both sides, in one colour.
  function picnic(x,z,ry,col) {
    const y=groundH(x,z);
    put(x,z,(m,fine)=>{
      if(fine) for(let i=0;i<5;i++) m.box(1.9,.04,.14,col,0,.72,-.32+i*.16,{trim:2}); else m.box(1.9,.04,.8,col,0,.72,0,{trim:2});
      for(const s of both) { m.box(1.9,.04,.28,col,0,.42,s*.72,{trim:2});for(const e of both) { m.beam([e*.7,0,s*.62],[e*.7,.72,s*.2],.035,col);m.beam([e*.7,.4,-.8*s],[e*.7,.4,0],.03,col); } }
    },{ry,y});
    W3D.block(x,z,1.9,1.6,ry,y-.3,y+.76,false);
    W3D.seats(x,z,y+.46,ry,[[-.5,.72,Math.PI],[.5,-.72,0]]);
  }
  function globe(x,z,y=groundH(x,z)) {
    W3D.put(x,z,m=>{
      m.cyl(.17,.12,.5,10,iron,0,0,0);m.cyl(.06,.05,3.1,8,iron,0,.5,0);m.cyl(.1,.07,.12,8,iron,0,3.55,0);
      m.blob(.21,.21,.21,"#f6f1e2",0,3.86,0,{glow:NIGHT,rough:0});
    },m=>{ m.cyl(.07,.06,3.7,4,iron,0,0,0);m.blob(.21,.21,.21,"#f6f1e2",0,3.86,0,{glow:NIGHT,rough:0}); },{y});
    W3D.round(x,z,.17,3.8,y);W3D.streetLamp(x,y+3.86,z,{r:13});
  }
  // A black post with a lantern of glass on a stone pier, as in the garden of the palace.
  function lantern(x,z,h=0) {
    const y=groundH(x,z);
    put(x,z,m=>{
      if(h) { m.box(.7,h,.7,lime,0,-.2,0,{trim:1});m.box(.86,.12,.86,pale,0,h-.2,0,{trim:3}); }
      m.cyl(.13,.07,.6,8,iron,0,h-.1,0);m.cyl(.05,.045,2.5,8,iron,0,h+.5,0);
      m.cyl(.09,.17,.4,6,"#f3dfae",0,h+3.02,0,{glow:NIGHT});m.cyl(.22,.04,.2,6,iron,0,h+3.42,0);m.cyl(.1,.1,.06,6,iron,0,h+2.97,0);
    },{y});
    W3D.round(x,z,h?.4:.15,h+3,y);W3D.streetLamp(x,y+h+3.2,z,{r:12});
  }
  function lump(x,z,r,h,col=LEAF) {
    close(x,z,m=>m.blob(r,h,r,col,0,h*.72,0),{y:groundH(x,z),berth:.2});
  }
  // Jets of water: a tall one in the middle and a circle of low ones that fall inwards.
  function jets(m,r,n,y,tall,fine) {
    const foam="#e4f0ee",arc=(a,t)=>[Math.sin(a)*r*(1-t*.75),y+4*r*.34*t*(1-t),Math.cos(a)*r*(1-t*.75)];
    m.cyl(.09,.02,tall,6,foam,0,y,0,{glow:5});m.cyl(.3,.05,.3,8,foam,0,y,0,{glow:5});
    for(let i=0;i<(fine?n:0);i++) for(let k=0;k<5;k++) m.beam(arc(i*TAU/n,k/5),arc(i*TAU/n,(k+1)/5),.02,foam,{glow:5});
  }

  // ---------- cats ----------
  const COATS=[["#d98a45","#f6e7cf"],["#2c2a2a","#2c2a2a"],["#8d8478","#ece6da"],["#ece5d8","#ece5d8"],["#4a4038","#c98a4a"],["#77706a","#77706a"],["#2f2c2b","#f3eee4"]];
  // pose: 0 sits, 1 lies curled up, 2 walks with its tail up.
  function catShape(m,[coat,chest],pose,fine) {
    const soft={rough:.02,glow:24},face=(x,y,z)=>{
      m.blob(.095,.082,.088,coat,x,y,z,soft);
      for(const s of both) m.cyl(.036,.004,.07,4,coat,x+s*.054,y+.05,z-.005,{glow:24});
      if(!fine) return;
      m.blob(.04,.03,.03,chest,x,y-.028,z+.068,soft);
      for(const s of both) m.blob(.013,.016,.01,"#a9b84a",x+s*.036,y+.012,z+.078,soft);
      m.blob(.011,.008,.008,"#c98078",x,y-.008,z+.098,soft);
    };
    if(pose===1) {
      m.blob(.2,.105,.165,coat,0,.095,0,soft);m.blob(.12,.09,.11,coat,-.11,.1,-.05,soft);
      for(let i=0;i<7;i++) { const a=i*.32-.2,b=a+.32; m.beam([-.2*Math.cos(a),.05,.17*Math.sin(a)+.02],[-.2*Math.cos(b),.05,.17*Math.sin(b)+.02],.03,coat,{glow:24}); }
      face(.13,.17,.09);return;
    }
    if(pose===2) {
      m.blob(.095,.1,.21,coat,0,.27,-.02,soft);m.blob(.07,.08,.08,coat,0,.32,.17,soft);
      for(const [x,z,d] of [[.05,.14,.03],[-.05,.12,-.05],[.05,-.15,-.05],[-.05,-.17,.04]]) m.beam([x,.24,z],[x,.01,z+d],.026,z>0&&chest!==coat?chest:coat,{glow:24});
      let p=[0,.32,-.2];for(const q of [[0,.43,-.27],[0,.55,-.27],[.01,.64,-.22]]) { m.beam(p,q,.024,coat,{glow:24});p=q; }
      face(0,.4,.25);return;
    }
    m.blob(.115,.13,.14,coat,0,.12,-.05,soft);m.blob(.085,.14,.085,coat,0,.23,.02,soft);m.blob(.06,.09,.04,chest,0,.22,.085,soft);
    for(const s of both) { m.beam([s*.045,.2,.07],[s*.045,.02,.1],.025,chest,{glow:24});m.blob(.05,.055,.08,coat,s*.09,.055,.01,soft); }
    for(let i=0;i<5;i++) { const a=i*.38,b=a+.38; m.beam([.17*Math.sin(a),.03,-.17*Math.cos(a)],[.17*Math.sin(b),.03,-.17*Math.cos(b)],.025,coat,{glow:24}); }
    face(0,.4,.05);
  }
  function cat(x,z,ry,pose,y=groundH(x,z)) {
    const coat=COATS[Math.floor(hash2(Math.round(x*10),Math.round(z*10))*COATS.length)];
    close(x,z,(m,fine)=>catShape(m,coat,pose,fine),{ry,y,berth:.3});
  }
  // A small wooden house for cats, with a pitched roof and a round door.
  function catHouse(x,z,ry,col,roof,s=1) {
    const y=groundH(x,z);
    put(x,z,(m,fine)=>{
      m.box(.62*s,.46,.6*s,"#7a5c3c",0,-.38,0,{trim:2});m.box(.56*s,.44*s,.54*s,col,0,.08,0,{trim:2});
      m.roof(.7*s,.24*s,.68*s,roof,0,.08+.44*s,0,{trim:2});
      if(fine) { m.cyl(.13*s,.13*s,.012,14,"#191512",0,.08,.275*s,{glow:24,cap:false});m.pane(.2*s,.24*s,"#191512",0,.09,.275*s);m.box(.26*s,.03,.04,pale,0,.09+.25*s,.28*s,{trim:3}); }
    },{ry,y});
    W3D.block(x,z,.62*s,.6*s,ry,y-.2,y+.75*s,false);
  }
  function bowls(x,z,ry) {
    close(x,z,m=>{ for(const [u,v,c,f] of [[-.25,0,"#4a7fb5","#8f5a34"],[.05,.08,"#c5cac8","#7fb0bf"],[.33,-.04,"#b9473b","#8f5a34"]]) { m.cyl(.12,.1,.06,10,c,u,0,v,{glow:24});m.cyl(.085,.085,.012,10,f,u,.052,v,{glow:24}); } },{ry,y:groundH(x,z),berth:.2});
  }

  // ================= the square beside Portomaso =================
  const SQ=[40757,19866];
  const SQUARE=[[40739.4,19836.8],[40788.6,19846.6],[40781,19892],[40774.8,19895.4],[40730.8,19887.6]];
  const ROSE=[40756.6,19866.4];
  // Middle lines of the walks, and their widths.
  const WALKS=[[[[40756.9,19861],[40759.5,19845]],3.2],[[[40751,19865.4],[40735.6,19863.4]],3],[[[40762,19867.8],[40772.6,19869.6]],2.7],[[[40755.8,19872],[40754.8,19881.4]],2.8],
    [[[40766.6,19860],[40776,19854.6],[40783,19848.4]],2.6],[[[40752.4,19870.6],[40748,19873.4]],2]];
  const COURTS=[[[40744.5,19846.8],[40746.8,19850],[40756.8,19850.9],[40755,19863.2],[40741.4,19862.3],[40742.7,19852.3],[40740.9,19849.1]],
    ring(40766.6,19860,4.7,18),ring(40746.4,19874.5,5,18),[[40758.6,19871.8],[40768.9,19872.7],[40768.3,19880.5],[40758,19880]],[[40737.8,19841],[40743.8,19841.8],[40743.4,19847],[40737.4,19846.6]],ring(...ROSE,6.6,22)];
  const GRASS=[[[40745,19843],[40758,19844.6],[40756.6,19849.6],[40747,19849]],[[40736.6,19849.4],[40741.4,19850.4],[40740.6,19862],[40735.4,19861.6]],[[40783.4,19852.6],[40785.4,19852],[40779.8,19890],[40776.8,19891]]];
  const EDGES=[[[40736.4,19848.2],[40732.7,19869.5]],[[40785.9,19851],[40780,19891]],[[40781.8,19852.3],[40776,19892]]];
  function squarePaving(g) {
    // Red brick runs round three sides, as far as the kerb.
    area(g,[[40729.8,19843],[40734.6,19836],[40739.6,19834.4],[40756,19837.8],[40770,19840.4],[40785.6,19843],[40790.6,19846.6],[40791.4,19851],[40789,19857.4],[40783,19883],[40779.4,19891],[40728,19884],[40729.6,19866]],BRICK);
    area(g,SQUARE,SOIL);
    for(const p of GRASS) area(g,p,LAWN);
    for(const [p,w] of WALKS) path(g,p,w,PAVED);
    for(const p of COURTS) area(g,p,PAVED);
  }
  const onSquare=(x,z)=>near(x,z,...SQ,60) && (WALKS.some(([p,w])=>beside(p,x,z)[0]<w/2+.7) || COURTS.some(p=>inside(p,x,z) || beside(p,x,z)[0]<.8));
  function square() {
    const [X,Z]=ROSE,y=groundH(X,Z);
    // White slats in a ring over the crossing of the walks, carried by twelve pairs of posts.
    put(X,Z,(m,fine)=>{
      const white="#eeebe2",n=fine?60:30;
      for(const [r,k] of [[3.4,12],[6,12]]) {
        for(let i=0;i<k;i++) { const a=i*TAU/k; m.box(.16,2.75,.16,white,r*Math.cos(a),0,r*Math.sin(a),{ry:-a});m.box(.34,.3,.34,pale,r*Math.cos(a),0,r*Math.sin(a),{ry:-a,trim:3}); }
        for(let i=0;i<24;i++) { const a=i*TAU/24,b=(i+1)*TAU/24; m.beam([r*Math.cos(a),2.8,r*Math.sin(a)],[r*Math.cos(b),2.8,r*Math.sin(b)],.07,white); }
      }
      for(let i=0;i<n;i++) { const a=i*TAU/n; m.box(3.5,.16,.055,white,4.8*Math.cos(a),2.86,4.8*Math.sin(a),{ry:-a}); }
      if(fine) for(const r of [4.1,4.8,5.5]) for(let i=0;i<30;i++) { const a=i*TAU/30,b=(i+1)*TAU/30; m.beam([r*Math.cos(a),3.05,r*Math.sin(a)],[r*Math.cos(b),3.05,r*Math.sin(b)],.028,white); }
      // The star in the floor, in grey and red stone.
      m.cyl(2.9,2.9,.03,28,"#d9ccb0",0,.02,0,{glow:24});m.cyl(1.55,1.55,.012,24,"#c9b48c",0,.05,0,{glow:24});
      for(let i=0;i<8;i++) {
        const a=i*TAU/8,b=a+TAU/16,R=i%2?1.05:1.5,k=m.n,rgb=rgbOf(i%2?"#a8604c":"#7d8a86");
        m.room(4,6);m.v(0,.07,0,...rgb,24);m.v(.55*Math.cos(a-TAU/16),.07,.55*Math.sin(a-TAU/16),...rgb,24);m.v(R*Math.cos(a),.07,R*Math.sin(a),...rgb,24);m.v(.55*Math.cos(b),.07,.55*Math.sin(b),...rgb,24);
        m.t(k,k+2,k+1);m.t(k,k+3,k+2);
      }
    },{y});
    for(const r of [3.4,6]) for(let i=0;i<12;i++) W3D.round(X+r*Math.cos(i*TAU/12),Z+r*Math.sin(i*TAU/12),.17,2.9,y);
    EDGES.forEach((p,i)=>hedge(p,{h:i?.95:1.15,w:i?.9:1.5}));
    // Low walls edge the round courts and the square one.
    wall(ring(40766.6,19860,4.95,12,-.2,4.9),.34,{w:.28});wall(ring(40746.4,19874.5,5.25,12,-.1,4.6),.34,{w:.28});
    wall([[40746.9,19849.7],[40757.1,19850.6],[40756.4,19855.6]],.34,{w:.28});wall([[40743,19850],[40742.4,19856],[40741.2,19862.4]],.34,{w:.28});
    for(let i=0;i<5;i++) bench(40743.6+i*2.5,19861.5+i*.18,Math.PI-.07,"#8a5a34");
    for(const [x,z,r] of [[40766.4,19856,0],[40770.4,19860.6,-Math.PI/2],[40763,19862.4,2.2],[40746.4,19870.4,0],[40742.4,19875,Math.PI/2],[40746.8,19878.6,Math.PI],[40766.6,19873.6,-.3],[40759.4,19878.6,1.6],[40763.4,19879.6,Math.PI],[40734.8,19843.8,1.4],[40735,19857,-1.45]]) bench(x,z,r,"#8a5a34");
    for(const [x,z] of [[40752.4,19856.4],[40747,19853.4],[40766.8,19861.2],[40747,19875.4],[40763,19876]]) picnic(x,z,hash2(x,z)*3,"#a8743f");
    for(const [x,z] of [[40755.4,19853],[40761.4,19853.6],[40743.6,19866.4],[40768.8,19867],[40757.4,19877],[40771.8,19856],[40741,19872],[40739.4,19843.8]]) lantern(x,z);
    // The entrance from the roundabout: broad steps between two piers.
    for(const s of both) { const x=40783.6+s*1.4,z=19849.2+s*1.3; put(x,z,m=>{ m.box(.55,1.5,.55,lime,0,-.3,0,{trim:1});m.box(.7,.12,.7,pale,0,1.2,0,{trim:3});m.blob(.2,.2,.2,pale,0,1.5,0,{glow:24,rough:0}); },{ry:.8});W3D.block(x,z,.55,.55,.8,groundH(x,z)-.3,groundH(x,z)+1.3,false); }
    // The bus stop San Ġiljan – Ross: a shelter of glass with a bench, and the machine for tickets.
    put(40734.2,19853.7,(m,fine)=>{
      for(const u of [-2.3,0,2.3]) { m.box(.09,2.45,.09,iron,u,0,-.62);m.beam([u,2.45,-.66],[u,2.56,.75],.05,iron); }
      m.box(5,.09,1.6,"#3b4348",0,2.5,.02,{trim:30/8});m.box(4.9,.05,1.5,"#dfe5e4",0,2.45,.02,{trim:3});
      for(const u of both) for(const y of [.35,1.35]) m.box(2.15,.93,.03,"#a9c0c4",u*1.15,y,-.62,{trim:5});
      m.box(.03,1.95,1,"#a9c0c4",2.36,.35,-.1,{trim:5});
      m.box(.1,2,1.05,iron,-2.4,.25,0);m.pane(.92,1.7,"#e8b23c",-2.34,.42,0,{ry:Math.PI/2,glow:60});m.pane(.7,.5,"#c23a30",-2.33,1.4,0,{ry:Math.PI/2,glow:60});
      if(fine) for(let i=0;i<4;i++) m.box(3.6,.035,.09,"#8a5a34",.1,.46,-.42+i*.11,{trim:2}); else m.box(3.6,.035,.42,"#8a5a34",.1,.46,-.25,{trim:2});
      for(const u of [-1.4,0,1.5]) m.box(.05,.46,.34,iron,u,0,-.26);
      m.cyl(.045,.045,2.9,8,iron,3.4,0,.6);m.box(.5,.62,.05,"#2f7a4f",3.4,2.2,.6,{trim:3});m.pane(.36,.2,"#f5f5f0",3.4,2.5,.632);
    },{ry:-1.33});
    { const y=groundH(40734.2,19853.7);W3D.block(40734.7,19853.8,5,.14,-1.33+Math.PI,y-.3,y+2.5,false);W3D.plat(40734.2,19853.7,5,1.6,-1.33,y+2.6);W3D.seats(40734.4,19853.75,y+.5,-1.33,[[-1,0,0],[0,0,0],[1.1,0,0]]); }
    put(40734.6,19865.2,m=>{ m.box(.8,1.75,.6,"#2f7a4f",0,0,0,{trim:3});m.pane(.5,.36,"#cfe3ea",0,1.2,.31,{glow:70});m.pane(.5,.2,"#22282b",0,.7,.31); },{ry:-1.4});W3D.block(40734.6,19865.2,.8,.6,-1.4,groundH(40734.6,19865.2)-.3,groundH(40734.6,19865.2)+1.75,false);
    // The plan of the town on the corner, and red planters along the road.
    put(40736.9,19841.7,m=>{ for(const s of both) m.cyl(.045,.045,2.1,8,iron,s*.6,0,0);m.box(1.3,1,.07,iron,0,1,0);m.pane(1.18,.88,"#d9e3df",0,1.06,.045);m.pane(.7,.5,"#7fae9a",-.1,1.2,.05);m.pane(.5,.06,"#c9493d",.1,1.5,.055); },{ry:-2.4});
    W3D.block(40736.9,19841.7,1.3,.12,-2.4);
    for(let i=0;i<4;i++) { const x=40731.2+.5*i,z=19871-i*3.4; put(x,z,m=>{ m.box(1.9,.62,.5,"#b3392f",0,0,0,{trim:3});m.box(1.7,.35,.36,"#6f8743",0,.58,0); },{ry:1.42});W3D.block(x,z,1.9,.5,1.42,groundH(x,z)-.2,groundH(x,z)+.7,false); }
    // The tall trees along the south side and in the north, where the aerial photograph shows their crowns.
    for(const [x,z,h] of [[40734.6,19876.6,7],[40739.4,19883.6,8],[40746.6,19886,7.6],[40752.4,19886.4,7],[40758.6,19888.6,8.2],[40764.8,19886.6,8],[40770.4,19881,7.4],[40771.6,19872.6,6.4],[40749.6,19841.6,6.6],[40764,19846.4,6.8],[40769.4,19851,6.4],[40773.6,19846.6,6.6],[40777.4,19859.4,5.6]]) maltaCanopy.plant(h>7.5?"ficus":"holm",x,z,h);
    for(let i=0;i<34;i++) { // shrubs in the beds
      const x=lerp(40738,40779,hash2(i,301)),z=lerp(19845,19889,hash2(i,302));
      if(inside(SQUARE,x,z) && !onSquare(x,z)) lump(x,z,.35+.35*hash2(i,303),.35+.3*hash2(i,304),["#6f8743","#5d7a35","#7d9142"][i%3]);
    }
    cat(40768.2,19857.6,2.4,1);cat(40750,19876.6,-1,0);
  }

  // ================= Spinola Palace =================
  // The front looks south over the garden. x runs along it from the middle, z out of it.
  const PALACE={x:40751.2,z:19902.6,ry:-.105,w:28.4,d:9.6,foot:13.4,top:28.8};
  const YARD=[[40726.8,19909],[40772.4,19915.4],[40760,19956],[40726,19946]];
  const POOLS=[[40737.2,19921.6,2.5],[40757.5,19924.8,2.7]];
  const AISLE=[[40749.4,19909],[40747.6,19926],[40745.8,19944]];
  const TERRACE=[[40733.6,19905],[40773.4,19910.6],[40771.4,19918.6],[40732.4,19913.4]];
  function palacePaving(g) {
    area(g,YARD,SOIL);area(g,[[40735,19890.6],[40768,19895.2],[40767,19899],[40734,19896]],PAVED);
    path(g,AISLE,3.6,PAVED);area(g,TERRACE,PAVED);
    for(const [x,z,r] of POOLS) { area(g,ring(x,z,r+2.1,20),PAVED);for(const [a,b] of [[0,1],[1,0],[0,-1],[-1,0]]) path(g,[[x,z],[x+a*8,z+b*7]],1.7,PAVED); }
  }
  const onPalace=(x,z)=>near(x,z,40749,19925,44) && (inside(TERRACE,x,z) || beside(AISLE,x,z)[0]<2.6 || POOLS.some(([a,b,r])=>Math.hypot(x-a,z-b)<r+2.8) || beside([[40737,19902],[40766,19905]],x,z)[0]<8);
  // Shuttered window in a stone frame.
  const louvre=(m,x,y,z,w,h,fine,ry=0)=>{
    const [a,b]=turn(0,.03,ry);
    m.box(w+.42,h+.42,.1,pale,x,y-.21,z,{ry,trim:3});m.box(w,h,.12,"#1c2a24",x,y,z,{ry});
    for(const s of both) { const [u,v]=turn(s*w/4,.04,ry); m.box(w/2-.04,h-.06,.1,green,x+u+a,y+.03,z+v+b,{ry,trim:2});if(fine) for(let k=0;k<h/.13-1;k++) m.box(w/2-.16,.022,.03,"#1a4c31",x+u+a*3,y+.12+k*.13,z+v+b*3,{ry}); }
  };
  function palaceHouse(m,fine) {
    const {w,d,foot,top}=PALACE,H=top-foot,S=d/2,floors=[.9,5.7,10.5];
    m.box(w,H+2.4,d,lime,0,-2.4,0,{trim:1});
    for(const [y,h,e] of [[-.4,1,.24],[5.05,.3,.22],[10,.3,.22],[H-1.15,.42,.5],[H,.24,.3]]) m.box(w+e*2,h,d+e*2,y<0?"#c6a873":pale,0,y,0,{trim:3});
    m.box(w-.6,.05,d-.6,"#d0c1a2",0,H+.25,0,{trim:12/8});
    // Seven bays: shuttered windows alternate with blind panels of the same size.
    for(const face of both) for(let f=0;f<3;f++) for(let i=-3;i<=3;i++) {
      const x=i*3.75,y=floors[f],z=face*S,ry=face>0?0:Math.PI;
      if(face>0 && !i && f<2) continue;
      if(i%2===0) louvre(m,x,y+.45,z,1.15,f===1?2.5:2.1,fine,ry);
      else { m.box(1.5,2.6,.09,"#cfae76",x,y+.35,z,{ry,trim:3});m.box(1.16,2.26,.13,lime,x,y+.52,z,{ry,trim:1}); }
    }
    for(const e of both) for(let f=0;f<3;f++) for(const v of [-2.4,2.4]) if((f+(v>0))%2) louvre(m,e*w/2,floors[f]+.45,v,1.1,2.1,fine,e*Math.PI/2); else if(fine) { m.box(.09,2.6,1.5,"#cfae76",e*w/2,floors[f]+.35,v,{trim:3});m.box(.13,2.26,1.16,lime,e*w/2,floors[f]+.52,v,{trim:1}); }
    // Corner strips.
    for(const e of both) for(const v of both) m.box(.9,H,.9,"#d3b47c",e*(w/2-.4),0,v*(S-.4),{trim:1});
    // The door: green leaves under a half-round light, in a carved frame, and the balcony over it.
    const z=S+.02,n=fine?14:6,fan=(r,y,col,out)=>{ const k=m.n,rgb=rgbOf(col); m.room(n+2,n*3);m.v(0,y,z+out,...rgb,24);for(let i=0;i<=n;i++) m.v(r*Math.cos(Math.PI*i/n),y+r*Math.sin(Math.PI*i/n),z+out,...rgb,24);for(let i=0;i<n;i++) m.t(k,k+1+i,k+2+i); };
    m.box(3.4,4.9,.16,pale,0,0,z,{trim:3});m.box(2.5,3,.2,"#c9a972",0,0,z,{trim:3});fan(1.25,3,"#c9a972",.11);fan(1.02,3,"#23302c",.13);
    m.box(1.96,2.95,.24,green,0,.02,z,{trim:2});
    if(fine) { for(const s of both) for(const [y,h] of [[.25,.8],[1.25,1.45]]) m.box(.7,h,.3,"#1a4c31",s*.48,y,z,{trim:2});for(let i=1;i<6;i++) { const a=Math.PI*i/6; m.beam([0,3,z+.16],[Math.cos(a),3+Math.sin(a),z+.16],.022,"#dcd0b2"); }for(const s of both) { m.box(.4,4.9,.3,pale,s*1.7,0,z,{trim:3});m.blob(.3,.36,.16,pale,s*1.55,4.55,z+.1,{glow:24,rough:.05}); }m.blob(.42,.5,.18,pale,0,4.6,z+.1,{glow:24,rough:.08}); }
    m.box(4.3,.26,1.3,pale,0,5.3,S+.6,{trim:3});for(let i=-2;i<3;i++) m.box(.28,.6,.95,pale,i*.95,4.75,S+.45,{tz:1.2,trim:3});
    const rail=(x0,z0,x1,z1)=>{ const l=Math.hypot(x1-x0,z1-z0),k=Math.round(l/(fine?.26:.7)); m.beam([x0,6.5,z0],[x1,6.5,z1],.1,pale);for(let i=0;i<=k;i++) m.cyl(.055,.085,.88,5,pale,lerp(x0,x1,i/k),5.56,lerp(z0,z1,i/k),{cap:false,glow:24}); };
    rail(-2.05,S+1.15,2.05,S+1.15);for(const e of both) rail(e*2.05,S+.1,e*2.05,S+1.15);
    louvre(m,0,6.05,S,1.3,2.7,fine);
    // A room and tanks on the roof.
    m.box(9,2.3,4.6,"#d4bd90",8,H+.2,1.6,{trim:1});for(const x of [-9,-7.4,-5.8]) m.box(1.2,1.1,1,"#dedcd3",x,H+.3,-2,{trim:3});
  }
  // Low balustrade of stone between piers.
  function balustrade(line,h=.95) {
    pieces(line,4,(x,z,len,ry,p,q)=>{
      const y=(groundH(...p)+groundH(...q))/2;
      put(x,z,(m,fine)=>{
        m.box(len,.3,.34,pale,0,-.18,0,{trim:3});m.box(len,.13,.34,pale,0,h-.13,0,{trim:3});m.box(.46,h+.3,.46,lime,-len/2,-.2,0,{trim:3});
        const n=Math.round(len/(fine?.27:.8));for(let i=1;i<n;i++) m.cyl(.05,.09,h-.24,fine?6:4,pale,(i/n-.5)*len,.11,0,{cap:false,glow:24});
      },{ry,y});
      W3D.block(x,z,len,.34,ry,y-.4,y+h,false);
    });
  }
  function palace() {
    const P=PALACE,[ux,uz]=turn(1,0,P.ry);
    put(P.x,P.z,palaceHouse,{y:P.foot,ry:P.ry});
    W3D.block(P.x,P.z,P.w,P.d,P.ry,P.foot-3,P.top);
    // The wall at the side of the house: two arches, a scroll that climbs to the house, and balls of stone.
    const side=(e,z0)=>{
      const a=P.w/2+4.2,[dx,dz]=turn(e*a,z0,P.ry),x=P.x+dx,z=P.z+dz,y=groundH(x,z);
      put(x,z,(m,fine)=>{
        for(const u of [-3.7,-.2,3.7]) m.box(u===-.2?1.4:1,3.6,.6,lime,u,-.5,0,{trim:1});
        m.box(8.4,1.7,.6,lime,0,3.1,0,{trim:1});m.box(8.6,.18,.8,pale,0,4.8,0,{trim:3});
        for(const u of [-1.95,1.75]) { m.box(2.7,.5,.62,lime,u,2.7,0,{trim:1});if(fine) for(let k=0;k<8;k++) m.box(.03,2.7,.03,iron,u-1.05+k*.3,0,0); }
        for(let k=0;k<6;k++) { const t=k/6; m.box(.42,2.6*(1-Math.sqrt(1-(1-t)*(1-t)))+.2,.5,lime,-e*(4-k*.42),4.9,0,{trim:1}); }
        for(const u of [e*3.7,-e*.2]) { m.box(.7,.5,.7,pale,u,4.95,0,{trim:3});m.cyl(.18,.12,.2,8,pale,u,5.45,0,{glow:24});m.blob(.32,.32,.32,pale,u,5.92,0,{glow:24,rough:0}); }
      },{y,ry:P.ry});
      for(const u of [-3.7,-.2,3.7]) W3D.block(x+u*ux,z+u*uz,1,.6,P.ry,y-1,y+4.9);
    };
    side(-1,2);side(1,2);
    // Walls round the garden, with the gate at the south end of the middle walk.
    wall([[40728.6,19910],[40727.2,19930],[40726.4,19946]],2.6,{w:.45,col:lime,cam:true});wall([[40772.6,19916],[40766.4,19936],[40760.4,19955.4]],2.6,{w:.45,col:lime,cam:true});
    wall([[40726.4,19946],[40743.4,19950.4]],2.6,{w:.45,col:lime,cam:true});wall([[40747.4,19951.6],[40760.4,19955.4]],2.6,{w:.45,col:lime,cam:true});
    railing([[40743.4,19950.4],[40747.4,19951.6]],{h:2.3});
    // The middle walk between low walls, with lanterns on piers.
    for(const s of both) {
      const side=AISLE.map(([x,z])=>[x+s*2.1,z]);
      wall([[lerp(side[0][0],side[1][0],.4),19916.2],side[1],side[2]],.4,{w:.3,col:lime});
      for(const z of [19916.4,19924,19931.5,19939]) lantern(beside(side,side[0][0],z)[1]+s*.45,z,.95);
    }
    balustrade([[40732.6,19914.2],[40746.2,19916]]);balustrade([[40751.2,19916.8],[40770.8,19919.4]]);
    for(const [i,[x,z,r]] of POOLS.entries()) {
      const y=groundH(x,z);
      put(x,z,(m,fine)=>{
        const n=fine?36:16;m.cyl(r+.28,r+.28,.55,n,pale,0,-.1,0,{glow:24,cap:false});m.cyl(r+.32,r+.32,.1,n,pale,0,.4,0,{glow:24});m.cyl(r-.05,r-.05,.03,n,"#8fc3cc",0,.49,0,{water:true});
        m.cyl(.32,.24,.9,12,pale,0,.4,0,{glow:24});m.cyl(.3,.75,.2,16,pale,0,1.25,0,{glow:24});jets(m,r*.5,8,1.45,.55,fine);
      },{y});
      W3D.round(x,z,r+.3,.62,y);
      for(let k=0;k<(LOW?14:34);k++) { // roses in four beds round the basin
        const a=k*2.4+i,q=r+2.6+2.6*hash2(k,i+401),u=x+q*Math.cos(a),v=z+q*Math.sin(a);
        if(Math.abs(u-x)<1.3||Math.abs(v-z)<1.3||onPalace(u,v)||!inside(YARD,u,v)) continue;
        close(u,v,(m,fine)=>{ m.blob(.34,.36,.34,"#4f6b35",0,.3,0);if(fine) for(let j=0;j<5;j++) m.blossom(.26*Math.cos(j*1.9+k),.42+.2*hash2(j,k),.26*Math.sin(j*1.9+k),.17,["#c2374a","#e9c9c4","#d2566a","#b3283a"][k%4]); },{y:groundH(u,v),berth:.2});
      }
    }
    maltaCanopy.plant("carob",40742,19938.6,5.4);maltaCanopy.plant("holm",40733.4,19935,5);maltaCanopy.plant("spire",40730.4,19918,7);
  }

  // ================= Independence Garden, the cat park =================
  // The foot of the promenade wall, north to south.
  const WALL=[[41411,20251],[41411.2,20262.6],[41414.6,20266],[41417,20270.4],[41420.6,20273],[41430,20275.4],[41433,20277],[41431.5,20290],[41429,20306],[41424,20332],[41418.4,20360],[41414.4,20377.8],[41412,20391.7],[41408.5,20407.8],[41405,20415.5],[41400.5,20430],[41393.9,20446.7],[41389.4,20458],[41383.3,20477.8],[41381,20489.5],[41378.3,20495.5],[41374,20504],[41369,20517],[41363,20532]];
  const PARK=[[41395,20247],[41407,20249],...WALL.slice(0,-1),[41357,20522],[41360,20507],[41366.6,20489],[41364.6,20478],[41364.6,20466],[41369,20452],[41367,20444],[41373,20424],[41377,20412],[41376,20398],[41377,20386],[41376,20368],[41376.6,20350],[41377.4,20336],[41379.4,20310],[41380,20284],[41384,20266]];
  const PATHS=[
    [[[41395,20249],[41389,20257],[41385.5,20265],[41383.5,20274],[41381.3,20282],[41380.6,20295],[41380.3,20310],[41379.7,20325],[41378.8,20335],[41377.2,20345],[41378.5,20352],[41380.8,20361],[41384.5,20368]],2.6],
    [[[41414,20243],[41410.6,20246.4],[41408.6,20251],[41408.4,20262],[41398.6,20269.3],[41388.6,20274.6]],3],
    [[[41400,20273.6],[41404.6,20280],[41404.3,20285.7],[41398.6,20292],[41395.7,20298.6],[41395,20307]],2.8],
    [[[41408.4,20262],[41412.6,20266.2],[41415.2,20271],[41417.6,20275.4],[41418.5,20280],[41415.7,20291.4],[41414.3,20298.6],[41408.6,20304.3],[41401.4,20309.3]],2.7],
    [[[41418.4,20284],[41427.4,20288],[41429,20292.4]],2.4],
    [[[41402.4,20315.7],[41409.3,20318.6],[41415,20325.7],[41417.6,20333.6],[41417,20343],[41413.9,20352],[41411.7,20364],[41402.8,20370.6]],2.3],
    [[[41390.6,20323],[41390.6,20331.5]],2.3],
    [[[41380,20331],[41388,20331.5],[41393.5,20333.5],[41397.5,20338.5],[41399,20346],[41398.2,20355],[41395.8,20363],[41393.4,20369]],2.7],
    [[[41384,20380],[41380.4,20384],[41379.8,20390],[41382.8,20396.7],[41385.4,20403],[41383.9,20412],[41384.4,20421],[41389.6,20427.6]],2.3],
    [[[41399,20381],[41403,20387.4],[41399.3,20395.5],[41397.8,20403],[41400,20412],[41397.8,20419],[41393,20428]],2.7],
    [[[41371,20478],[41369.2,20490],[41365.4,20499],[41362.5,20508],[41359,20518]],2.6],[[[41370,20486],[41374,20491]],3],
  ];
  const LAWN_COURT=[[41392,20258.6],[41398.6,20268],[41388.6,20274.6],[41386.6,20268],[41388,20262]];
  const TERRACE_K=[[41396.4,20274.6],[41403.8,20278.8],[41402,20287],[41394.3,20303.6],[41389.6,20305],[41385.4,20299],[41387.6,20281]];
  const SOUTH=[[41387.6,20426.6],[41394.4,20427],[41392.8,20439],[41389.4,20456],[41382,20463],[41378.3,20474.4],[41371,20482],[41366,20477.8],[41366,20465.6],[41371.4,20455.6],[41370.2,20445],[41379,20443]];
  const PLAZAS=[ring(41393.2,20315.3,9.4,30),ring(41391.4,20376.2,9.4,26),LAWN_COURT,TERRACE_K,SOUTH,ring(41402.6,20299.8,5,16),ring(41387.6,20341.6,6.2,18),ring(41390.6,20409.4,4,14)];
  const PONDS=[[[41392,20325],[41401,20320.9],[41404.3,20323.6],[41406,20328],[41404.3,20332],[41398.6,20337.3],[41395.6,20333.4],[41392,20330.2]],[[41385.8,20323.2],[41389.2,20324.6],[41389.2,20329.8],[41384.3,20329]]];
  const MATS=[[[41366.6,20501.6],[41374.4,20502.4],[41371,20509.4],[41365.4,20507.6]],[[41361,20511.4],[41367,20513],[41364.6,20521],[41359.6,20519]]];
  const POOL=[41379.7,20453.8,5.1];
  const HEDGES=[
    [[41387.3,20283],[41385,20298],[41389,20305.5]],[[41402,20285.4],[41397,20291],[41395,20297.6],[41393.8,20303.6]],
    [[41402.9,20269.3],[41409.8,20266.2],[41413.2,20274],[41415.3,20284],[41413.6,20293]],[[41402.9,20270.7],[41405.9,20274.3],[41407.5,20281.4],[41405.9,20287],[41400.6,20292]],
    [[41399,20294.6],[41404.3,20293.6],[41407.9,20296],[41407.8,20301],[41401.8,20306.3]],
    [[41407.9,20315.7],[41412.9,20319.3],[41417.4,20326.4],[41419.7,20334],[41418.8,20343]],[[41404.3,20318.4],[41408.6,20321.4],[41413,20328.6],[41415.4,20335.7],[41414.6,20343.6]],
    [[41381.8,20337],[41383.4,20333.4],[41389.8,20334],[41394.4,20337.6],[41396.4,20343],[41395.8,20352],[41392.6,20364.6],[41387,20365],[41380.8,20355.7],[41379.6,20349]],
    ring(41391.6,20376.2,4.4,18),[[41386.4,20386.2],[41398.6,20385.6],[41400.9,20389.6],[41397,20395.6],[41395.8,20402.6]],[[41382.6,20388.4],[41384.6,20394.6],[41387.6,20402.4]],
    [[41387,20405.6],[41386.2,20416],[41389.5,20424],[41395.6,20421.8],[41397,20413.6]],[[41381.2,20398],[41383,20403.5],[41381.9,20412],[41381.6,20418]],
    [[41401.6,20418.6],[41397.6,20430],[41394.4,20441],[41391.4,20452]],[[41389,20459.6],[41383.6,20465],[41381,20475.6],[41376,20479.6]],[[41371.8,20492.6],[41367.6,20500.6]],
    [[41393.4,20258.2],[41399.4,20267]],[[41402,20256.8],[41400.9,20266.4]],[[41401.6,20265.6],[41407,20261.6]],
  ];
  const RUSTY=[[41417.2,20292],[41416,20299.4],[41411.4,20305.4],[41405.4,20310.6]];
  // Roofs like small tents on one post, with a six-sided bench round it. Each group has its own colour.
  const TENTS=[["#4f9e97",[41389.4,20313.8],[41393.6,20312],[41392.8,20316.6],[41397,20315]],["#e8b93c",[41400.7,20298.2],[41405.2,20297],[41400.4,20302.7],[41404.8,20301.3]],
    ["#d8707a",[41385.4,20337.6],[41388.9,20340.4],[41384.3,20342],[41388,20344.6],[41392.3,20342.6]],["#7cb9d6",[41388.7,20407.4],[41392.9,20407.6],[41390.6,20411.4]],["#cf2f2a",[41370.9,20462],[41370.3,20466.7],[41369.6,20471.4]]];
  // [x, z, colour, 1: a table with benches]
  const RED="#c23a30",BLUE="#2f6fc0",GREEN="#2f8a5b",ORANGE="#e0822e";
  const SEATS=[[41392.9,20260.7,ORANGE],[41394.6,20263.6,BLUE],[41389.5,20263.9,RED,1],[41396.6,20266.5,GREEN],[41388.9,20268.6,BLUE,1],[41392.5,20271.4,RED],[41390,20273,ORANGE],[41406.6,20281.8,BLUE],[41406.4,20284.6,ORANGE],[41398,20307.4,GREEN],
    [41385.9,20310.2,ORANGE,1],[41401.8,20312.9,RED],[41385.1,20316.4,BLUE,1],[41386.4,20320.9,RED],[41395.4,20323.4,ORANGE],[41398.6,20321.8,BLUE],[41394.6,20333.6,GREEN],[41396.3,20336.2,RED],[41418.7,20333.2,GREEN],[41418.6,20336.1,GREEN],[41418.2,20338.6,GREEN],[41417.1,20343.2,GREEN],[41416.8,20345,GREEN],
    [41399.1,20352.2,BLUE],[41398.9,20355.5,ORANGE],[41398.3,20359.1,GREEN],[41390.3,20367.4,BLUE],[41397.4,20368.9,RED],[41381.3,20371.7,GREEN],[41380.6,20376.2,RED],[41401.1,20375.6,ORANGE],[41400.2,20380.2,BLUE],[41390.7,20385.3,RED],[41393.3,20385.1,GREEN],
    [41393.7,20436.1,BLUE],[41393,20439.1,RED],[41392.2,20442,GREEN],[41391.6,20445,ORANGE],[41390.8,20448,BLUE],[41390,20450.9,RED],[41389.3,20453.9,GREEN],[41373.2,20444.4,RED],[41376.8,20443.9,BLUE],[41371.3,20450.2,GREEN],[41379.3,20467.2,ORANGE],[41378.9,20470.2,BLUE],[41378.2,20473.1,RED],[41375.7,20476.9,GREEN],[41373.7,20478.9,ORANGE],[41365.9,20503.9,BLUE],[41370.8,20502,RED]];
  const WC=[[41373.7,20428],[41369.6,20440.6],[41379.4,20443.7],[41381.9,20435.8],[41390.4,20438.6],[41391.9,20433.8]];
  // Bays of the promenade that stand out over the garden; the stairs run down round them. [x, z, its side along the wall that the stairs start from]
  const BAYS=[[41432.6,20285.6,1],[41430.6,20298.4,-1],[41381.7,20485,1],[41377.4,20497.4,-1]], STAGE=[41410.2,20400.6];
  function parkPaving(g) {
    area(g,PARK,SOIL);
    area(g,[[41384,20352],[41394,20352],[41392,20364],[41387,20364]],LAWN);
    // The promenade above: brick from its wall to the row of trees.
    path(g,WALL.slice(7,-1).map(([x,z],i)=>[x+7.4,z+1.6]),6.4,BRICK);
    path(g,[[41411.4,20261.6],[41418,20267.6],[41426,20267.8],[41434,20270.6]],5.4,PAVED);
    for(const [p,w] of PATHS) path(g,p,w,PAVED);
    for(const p of PLAZAS) area(g,p,PAVED);
    for(const p of MATS) area(g,p,PAVED);
    area(g,ring(41391.6,20376.2,4,18),SOIL);
    path(g,[[41372,20404],[41373.4,20424],[41367,20440],[41364.6,20452]],2.2,PAVED);
  }
  const inPark=(x,z)=>near(x,z,41396,20388,150) && inside(PARK,x,z);
  function onPark(x,z) {
    if(!inPark(x,z)) return near(x,z,41396,20388,150) && beside(WALL,x,z)[0]<5.5;
    return PATHS.some(([p,w])=>beside(p,x,z)[0]<w/2+.8) || PLAZAS.some(p=>inside(p,x,z) || beside(p,x,z)[0]<.8) || PONDS.some(p=>inside(p,x,z) || beside(p,x,z)[0]<1.2) || MATS.some(p=>inside(p,x,z)) ||
      inside(WC,x,z) || beside(WC,x,z)[0]<1.6 || beside(WALL,x,z)[0]<1.8 || BAYS.some(([a,b])=>Math.hypot(x-a,z-b)<6.6) || Math.hypot(x-STAGE[0],z-STAGE[1])<11 || TENTS.some(([,...t])=>t.some(([a,b])=>Math.hypot(x-a,z-b)<3.2));
  }
  // The level of the promenade behind a place on its wall.
  function promenade(x,z) {
    const [,u,v]=beside(WALL,x,z);
    let i=1;while(i<WALL.length-1 && beside(WALL.slice(i-1,i+1),u,v)[0]>.05) i++;
    const [a,b]=WALL[i-1],[c,d]=WALL[i],l=Math.hypot(c-a,d-b),n=[(d-b)/l,(a-c)/l];
    return {x:u,z:v,n,t:[(c-a)/l,(d-b)/l],y:groundH(u+n[0]*5.4,v+n[1]*5.4)+.04};
  }
  function promenadeWall() {
    // Lamps on the promenade, a little behind the railing.
    for(let i=1;i<WALL.length-1;i++) { const [a,b]=WALL[i],P=promenade(a,b),x=a+P.n[0]*1.1,z=b+P.n[1]*1.1; if(i>6 && i%2 && !BAYS.some(([u,v])=>Math.hypot(u-x,v-z)<5)) globe(x,z,P.y); }
    // Open where a flight of stairs arrives, on the side of its bay away from the other one, and at the round steps.
    const gap=(x,z)=>BAYS.some(([a,b],i)=>{ const [c,d]=BAYS[i^1],r=Math.hypot(x-a,z-b); return r<3.3 || r<5.6 && Math.hypot(x-c,z-d)>Math.hypot(a-c,b-d)+1; }) || Math.hypot(x-STAGE[0],z-STAGE[1])<3.6;
    pieces(WALL,1.8,(x,z,len,ry,p,q)=>{
      const A=promenade(lerp(p[0],q[0],.02),lerp(p[1],q[1],.02)).y,B=promenade(lerp(p[0],q[0],.98),lerp(p[1],q[1],.98)).y,mid=(A+B)/2,low=Math.min(groundH(...p),groundH(...q),groundH(x,z))-.6;
      if(mid-low<1.1) return;
      // Behind the wall lies paving, as far as the ground that carries the promenade.
      const slope=(B-A)/len,open=gap(x,z),north=z<20276 && x<41431,far=u=>{ const [e,f]=turn(u,-4.9,ry); return groundH(x+e,z+f)+.04; },C=far(-len/2-.5),D=far(len/2+.5),fall=((C+D)/2-mid)/-4.9;
      put(x,z,(m,fine)=>{
        // +z of the piece is the garden side. The deck behind the wall covers the slope of the ground.
        const l=len/2+.02,a=A-mid,b=B-mid,w=low-mid;
        quad(m,[-l,w,0],[l,w,0],[l,b,0],[-l,a,0],stone,8);
        quad(m,[-l,a,0],[l,b,0],[l+.5,D-mid,-4.9],[-l-.5,C-mid,-4.9],north?"#b3ab9b":DECK,24);
        if(fine && !north) for(const v of [-.8,-3]) { const h=(e,g,k)=>lerp(e,g-mid,-k/4.9)+.014; quad(m,[-l,h(a,C,v),v],[l,h(b,D,v),v],[l,h(b,D,v-.3),v-.3],[-l,h(a,C,v-.3),v-.3],"#d6c9b4",24); }
        if(open) return;
        m.beam([-l,a+.16,-.16],[l,b+.16,-.16],.2,pale,{glow:24});
        for(const h of [.44,1.12]) m.beam([-l,a+h,-.16],[l,b+h,-.16],.022,iron);
        const n=Math.round(len/(fine?.15:.5));for(let i=0;i<n;i++) { const u=(i/n-.5)*len; m.box(i?.018:.05,.8,i?.018:.05,iron,u,lerp(a,b,i/n)+.32,-.16); }
      },{ry,y:mid});
      const [dx,dz]=turn(0,-2.5,ry);
      W3D.ramp(x+dx,z+dz,len+1.1,4.9,ry,mid-2.5*fall,slope,fall);
      const [ex,ez]=turn(0,-.3,ry);
      W3D.block(x+ex,z+ez,len,.55,ry,low,open?mid-.9:mid+1.1,false);
    });
  }
  // A half-round bay with its wall and railing, and the flight of stairs round it.
  function bay([X,Z,way]) {
    const P=promenade(X,Z),R=3.1,ang=Math.atan2(-P.n[1],-P.n[0]),along=way*Math.sign(Math.sin(Math.atan2(P.t[1],P.t[0])-ang)||1);
    const at=(r,a)=>[X+r*Math.cos(ang+a),Z+r*Math.sin(ang+a)], low=groundH(...at(6,along*1.3)), H=P.y-low, n=Math.round(H/.165), W=1.7, FROM=1.2, SPAN=2.72;
    put(X,Z,(m,fine)=>{
      const k=fine?20:10,q=(r,i,y)=>{ const a=ang-Math.PI/2+Math.PI*i/k; return [r*Math.cos(a),y,r*Math.sin(a)]; };
      for(let i=0;i<k;i++) { quad(m,q(R,i+1,-H-.5),q(R,i,-H-.5),q(R,i,0),q(R,i+1,0),stone,8);quad(m,q(R,i+1,0),q(R,i,0),[0,0,0],[0,0,0],DECK,24); }
      const [u,v]=[P.t[0]*(R-.05),P.t[1]*(R-.05)],[e,f]=[P.n[0]*1.1,P.n[1]*1.1];quad(m,[-u,.012,-v],[u,.012,v],[u+e,.012,v+f],[-u+e,.012,-v+f],DECK,24);
    },{y:P.y,ry:0});
    railing(ring(X,Z,R-.12,9,ang-Math.PI/2,ang+Math.PI/2),{level:P.y,h:1.05});
    W3D.plat(X-P.n[0]*1.2,Z-P.n[1]*1.2,3.9,3.9,Math.atan2(P.n[0],P.n[1]),P.y+.01);
    for(let i=0;i<7;i++) { const [x,z]=at(R-.3,-1.3+i*.43); W3D.block(x,z,1.4,.4,-(ang-1.3+i*.43)+Math.PI/2,low-.5,P.y-.9,false); }
    // The landing at the top, between the last step and the paving of the promenade.
    { const [x,z]=at(R+W/2,-along*1.72),h=P.y-low; put(x,z,m=>m.box(W+.5,h+.5,2.2,"#cfbf9c",0,-h-.52,0,{trim:3}),{y:P.y,ry:-(ang-along*1.72)});W3D.plat(x,z,W+.7,2.4,-(ang-along*1.72),P.y); }
    // From the foot, which lies towards the other bay, up to the promenade on the far side.
    const r=R+W/2+.05;
    for(let i=0;i<n;i++) {
      const a=along*(FROM-SPAN*(i+.5)/n),[x,z]=at(r,a),ry=-(ang+a),y=low+(i+1)*H/n;
      put(x,z,m=>m.box(W,y-low+.5,SPAN*r/n+.32,i%2?"#d6c7a6":"#cfbf9c",0,low-y-.5,0,{trim:3}),{y,ry});
      W3D.tread(x,z,W,SPAN*r/n+.2,ry,y);
      if(i%4===0 && i+4<=n) {
        const b=along*(FROM-SPAN*(i+4.5)/n),p=at(R+W,a),s=at(R+W,b),h=y+4*H/n;
        W3D.put(p[0],p[1],m=>{ m.cyl(.03,.03,.95,6,iron,0,0,0);for(const e of [.5,.95]) m.beam([0,e,0],[s[0]-p[0],h-y+e,s[1]-p[1]],.022,iron); },null,{y,ry:0});
      }
    }
  }
  // Steps in half circles, from the promenade down to the garden.
  function amphitheatre() {
    const [X,Z]=STAGE,P=promenade(X,Z),ang=Math.atan2(-P.n[1],-P.n[0]),n=10,R=3.2,D=.66,low=groundH(X-P.n[0]*10.6,Z-P.n[1]*10.6),H=P.y-low;
    put(X,Z,(m,fine)=>{
      const k=fine?28:12;
      for(let j=0;j<=n;j++) {
        const y=-j*H/(n+1),r0=j?R+D*(j-1):0,r1=R+D*j,q=(r,i,h)=>{ const a=ang-1.62+3.24*i/k; return [r*Math.cos(a),h,r*Math.sin(a)]; };
        for(let i=0;i<k;i++) { quad(m,q(r1,i+1,y),q(r1,i,y),q(r0,i,y),q(r0,i+1,y),j?j%3?"#d9cbab":"#e6d8ba":DECK,24);quad(m,q(r1,i+1,y-H/(n+1)-.05),q(r1,i,y-H/(n+1)-.05),q(r1,i,y),q(r1,i+1,y),"#c6b58f",24); }
      }
    },{y:P.y+.02,ry:0});
    W3D.plat(X-P.n[0]*1.1,Z-P.n[1]*1.1,4.4,4.5,Math.atan2(P.n[0],P.n[1]),P.y+.03);
    for(let j=1;j<=n;j++) { const r=R+D*(j-.5),k=8; for(let i=0;i<k;i++) { const a=ang-1.62+3.24*(i+.5)/k; W3D.plat(X+r*Math.cos(a),Z+r*Math.sin(a),D+.12,2*r*Math.tan(1.62/k)+.1,-a,P.y+.02-j*H/(n+1)); } }
    railing(ring(X,Z,R-.1,7,ang-1.5,ang-.45),{level:P.y});railing(ring(X,Z,R-.1,7,ang+.45,ang+1.5),{level:P.y});
    bench(X-.9,Z-1.4,Math.atan2(-P.n[0],-P.n[1])+.3,"#8a5a34");
  }
  function tent(m,fine,col) {
    const R=2.45,n=6,rings=fine?[[R,2.28],[1.62,2.5],[1,2.82],[.62,3.3],[.52,3.42]]:[[R,2.28],[1,2.82],[.52,3.42]],rgb=rgbOf(col);
    for(let j=1;j<rings.length;j++) for(let i=0;i<n;i++) {
      const [r,y]=rings[j-1],[s,h]=rings[j],a=i*TAU/n,b=(i+1)*TAU/n,k=m.n,shade=.88+.16*(i%2);
      m.room(8,12);
      for(const [q,u,v] of [[a,r,y],[b,r,y],[b,s,h],[a,s,h]]) m.v(u*Math.cos(q),v,u*Math.sin(q),...rgb.map(c=>Math.min(255,c*shade)),24);
      for(const [q,u,v] of [[a,r,y],[b,r,y],[b,s,h],[a,s,h]]) m.v(u*Math.cos(q),v-.03,u*Math.sin(q),...rgb.map(c=>c*.62),24);
      m.t(k,k+2,k+1);m.t(k,k+3,k+2);m.t(k+4,k+5,k+6);m.t(k+4,k+6,k+7);
    }
    m.cyl(.56,.56,.1,6,col,0,3.4,0,{glow:24});m.cyl(.13,.11,3.35,8,"#1d3b2b",0,0,0,{glow:30});
    // The bench round the post: a six-sided back and seats of slats.
    const paint="#1f7a45";m.cyl(.42,.34,.62,6,paint,0,.42,0,{glow:24});
    for(let i=0;i<n;i++) {
      const a=(i+.5)*TAU/n,x=Math.cos(a),z=Math.sin(a),ry=Math.PI/2-a;
      for(const [q,l] of fine?[[.52,.6],[.68,.78],[.84,.96]]:[[.68,.8]]) m.box(l,.045,fine?.13:.45,paint,q*x,.42,q*z,{ry,trim:3});
      m.box(.05,.42,.05,paint,.88*Math.cos(i*TAU/n),0,.88*Math.sin(i*TAU/n));
    }
  }
  function tents() {
    for(const [col,...at] of TENTS) for(const [i,[x,z]] of at.entries()) {
      const y=groundH(x,z),lift=col==="#cf2f2a"?0:(i%2)*.22;
      put(x,z,(m,fine)=>tent(m,fine,col),{y:y+lift*.4,ry:i*.13});
      W3D.round(x,z,.92,.46,y);W3D.round(x,z,.42,1.1,y);W3D.round(x,z,.12,2.6,y);
      W3D.seats(x,z,y+.46,0,[0,2,4].map(k=>{ const a=(k+.5)*TAU/6; return [.74*Math.cos(a),.74*Math.sin(a),Math.PI/2-a]; }));
    }
  }
  function ponds() {
    PONDS.forEach((p,i)=>{
      const [X,Z]=[p.reduce((s,q)=>s+q[0],0)/p.length,p.reduce((s,q)=>s+q[1],0)/p.length],y=Math.max(...p.map(q=>groundH(...q)));
      put(X,Z,(m,fine)=>{
        slab(m,p.map(([x,z])=>[x-X,z-Z]),.12,i?"#41614c":"#456e5e",4);
        p.forEach(([x,z],k)=>{ const [u,v]=p[(k+1)%p.length]; m.beam([x-X,.12,z-Z],[u-X,.12,v-Z],.17,k===2||k===3?"#dfe9ee":pale,{glow:24});if(fine) m.blob(.2,.2,.2,pale,x-X,.12,z-Z,{glow:24,rough:0}); });
        if(i) return;
        const [a,b]=[41400.5-X,20329-Z];m.cyl(1.25,1,.42,16,"#cbbb98",a,-.02,b,{glow:7});m.blob(.6,.45,.6,"#6f8743",a,.62,b);
      },{y});
      p.forEach((q,k)=>{ const r=p[(k+1)%p.length]; W3D.block((q[0]+r[0])/2,(q[1]+r[1])/2,Math.hypot(r[0]-q[0],r[1]-q[1]),.34,Math.atan2(q[1]-r[1],r[0]-q[0]),y-.5,y+.3,false); });
    });
    railing([[41389.45,20324],[41389.45,20330.4]],{h:.9});railing([[41391.75,20324],[41391.75,20330.6]],{h:.9});
    const [X,Z,R]=POOL,y=groundH(X,Z);
    put(X,Z,(m,fine)=>{
      const n=fine?56:24;
      m.cyl(R+.45,R+.45,.6,n,"#ece8dc",0,-.12,0,{glow:24,cap:false});m.cyl(R+.5,R+.5,.09,n,"#f1eee4",0,.46,0,{glow:24});m.cyl(R+.1,R+.1,.02,n,"#5fb4d4",0,.55,0,{glow:24});m.cyl(R-.06,R-.06,.02,n,"#3f8f8c",0,.565,0,{water:true});
      jets(m,R*.62,fine?16:0,.58,2.2,fine);
    },{y});
    W3D.round(X,Z,R+.5,.66,y);
  }
  // The great cat on the roof of the wash rooms, painted by Matthew Pandolfino: since May 2020 half of it is a day sky, half a night sky.
  function skyCat(m,fine) {
    const day="#7ec3e6",night="#1f2a5c",o={glow:24,rough:.02};
    for(const [s,c] of [[-1,day],[1,night]]) {
      m.blob(.42,.6,.62,c,s*.24,.62,-.2,o);m.blob(.32,.72,.4,c,s*.16,1.25,.12,o);m.blob(.3,.36,.36,c,s*.17,2.12,.24,o);
      m.cyl(.17,.02,.36,4,c,s*.27,2.4,.2,{glow:24});m.beam([s*.2,1,.42],[s*.2,.08,.56],.12,c,{glow:24});m.blob(.15,.09,.2,c,s*.2,.09,.62,o);m.blob(.22,.26,.38,c,s*.42,.24,.08,o);
      m.blob(.075,.095,.04,"#f4e9a2",s*.15,2.2,.56,o);m.blob(.03,.075,.03,"#14161a",s*.15,2.2,.595,o);
    }
    let p=[.3,.2,-.7];for(const q of [[.75,.18,-.75],[1.02,.4,-.45],[1,.8,-.3],[.86,1.05,-.34]]) { m.beam(p,q,.1,night,{glow:24});p=q; }
    m.blob(.06,.045,.04,"#e08d92",0,2.06,.6,o);
    if(!fine) return;
    m.blob(.17,.17,.05,"#f6d24a",-.34,1.3,.38,o);for(const [x,y,z] of [[-.5,.85,.18],[-.38,.72,.3],[-.3,1.75,.3]]) m.blob(.16,.07,.08,"#f7f7f2",x,y,z,o);
    m.blob(.13,.13,.05,"#f3f0d2",.32,1.45,.4,o);for(let i=0;i<16;i++) { const a=.1+hash2(i,511)*1.3,h=.3+1.9*hash2(i,512),r=h<1.2?.66:h<1.7?.44:.42; m.blob(.022,.022,.022,"#f7f2c8",.2+r*Math.sin(a)*.72,h,.05+r*Math.cos(a)*.9,o); }
    // The collar with a heart, in memory of Paulina Dembska.
    for(let i=0;i<12;i++) { const a=i*TAU/12,b=a+TAU/12; m.beam([.36*Math.sin(a),1.82,.2+.33*Math.cos(a)],[.36*Math.sin(b),1.82,.2+.33*Math.cos(b)],.035,"#c23a30",{glow:24}); }
    for(const s of both) m.blob(.055,.055,.025,"#d8b04a",s*.035,1.73,.55,o);m.blob(.04,.055,.022,"#d8b04a",0,1.68,.55,o);
  }
  function washrooms() {
    const [X,Z]=[41380,20436],G=Math.min(...WC.map(p=>groundH(...p))),y=groundH(41384,20430),top=G+3.1,pts=WC.map(([x,z])=>[x-X,z-Z]);
    put(X,Z,(m,fine)=>{
      slab(m,pts,top,"#c79a8c",24);
      const lane=[[41378.4,20429.4],[41383.8,20431.2],[41378.4,20443.3],[41374.6,20442.2]].map(([x,z])=>[x-X,z-Z]);slab(m,lane,top+.012,"#d9d2c4",24);
      if(fine) for(let i=0;i<5;i++) { const t=i/5,s=t+.1; slab(m,[[lerp(lane[0][0],lane[1][0],t),lerp(lane[0][1],lane[1][1],t)],[lerp(lane[0][0],lane[1][0],s),lerp(lane[0][1],lane[1][1],s)],[lerp(lane[3][0],lane[2][0],s),lerp(lane[3][1],lane[2][1],s)],[lerp(lane[3][0],lane[2][0],t),lerp(lane[3][1],lane[2][1],t)]],top+.02,i%2?"#8fb59c":"#c9958c",24); }
    },{y:0,ry:0});
    WC.forEach((p,i)=>{
      const q=WC[(i+1)%WC.length],len=Math.hypot(q[0]-p[0],q[1]-p[1]),x=(p[0]+q[0])/2,z=(p[1]+q[1])/2,ry=Math.atan2(p[1]-q[1],q[0]-p[0]);
      put(x,z,(m,fine)=>{
        // The outline runs anticlockwise seen from above, so +z of each wall looks out of the house.
        m.box(len+.3,top-G+1.9,.34,"#c2a878",0,-1.4,0,{trim:1});m.box(len+.4,.1,.46,pale,0,top-G+.5,0,{trim:3});
        const n=Math.floor(len/3.2);for(let k=0;k<n;k++) { const u=((k+.5)/n-.5)*len; if(k%2) { m.box(1.05,2.1,.38,"#2f6a86",u,0,0,{trim:2});m.box(1.3,.14,.42,pale,u,2.1,0,{trim:3}); } else { m.box(.9,.5,.38,"#26343a",u,1.7,0,{trim:5});if(fine) for(let b=0;b<5;b++) m.box(.02,.5,.42,iron,u-.36+b*.18,1.7,0); } }
      },{y:G,ry});
      W3D.block(x,z,len+.2,.36,ry,G-1.5,top+.6);
    });
    for(const [x,z,w,d] of [[41375.8,20435.4,9.8,12.6],[41385.6,20434.8,9.4,5.4]]) W3D.mass(x,z,w,d,-.32,G-1,top);
    put(41381,20432.6,skyCat,{y:top+.04,ry:.55});W3D.round(41381,20432.6,.75,2.4,top);
    void y;
  }
  function kiosk() {
    const X=41397.8,Z=20280.4,ry=.62,y=groundH(X,Z);
    put(X,Z,(m,fine)=>{
      const g="#2f7a4f";
      for(const a of both) for(const b of both) m.box(.18,2.7,.18,g,a*3.3,0,b*3.1,{trim:3});
      m.box(6.6,1.05,.16,"#d8c8a2",0,0,3.05,{trim:2});m.box(6.8,.07,.6,"#8a5a34",0,1.05,3.05,{trim:2});m.box(6.6,2.7,.16,"#d8c8a2",0,0,-3.1,{trim:3});for(const s of both) m.box(.16,2.7,2.6,"#d8c8a2",s*3.3,0,-1.8,{trim:3});
      m.box(5.8,1.9,.5,"#8d9da0",0,.2,-2.7,{trim:3});for(let i=0;i<(fine?9:3);i++) m.box(.4,.55,.3,["#c9493d","#3b7a9e","#e3c14f","#4b9a63"][i%4],-2.4+i*(fine?.6:1.8),2.15,-2.7,{trim:3});
      m.box(3.2,.7,.08,"#f3efe2",0,2.3,4.24,{trim:3});spinola.parts.letters(m,"DIXIE'S",0,2.44,4.3,.42,"#2f6a45");
      // Four slopes of green sheet.
      const e=4.2,c=rgbOf("#5f9a72");for(let i=0;i<4;i++) { const p=[[-e,-e],[e,-e],[e,e],[-e,e]],k=m.n,[a,b]=[p[i],p[(i+1)%4]],q=.86+.07*i; m.room(6,6);for(const [u,v] of [a,b]) m.v(u,2.7,v,...c.map(t=>t*q),24);m.v(0,4.7,0,...c.map(t=>t*q),24);m.t(k,k+2,k+1);for(const [u,v] of [a,b]) m.v(u,2.66,v,60,84,66,24);m.v(0,4.6,0,60,84,66,24);m.t(k+3,k+4,k+5); }
      for(const s of both) { m.box(8.4,.16,.1,g,0,2.6,s*4.2);m.box(.1,.16,8.4,g,s*4.2,2.6,0); }
    },{y,ry});
    W3D.block(X,Z,6.8,6.4,ry,y-.5,y+2.9);W3D.plat(X,Z,7.6,7.6,ry,y+3.3);
    for(const [x,z] of [[41393,20284],[41398.6,20287.4],[41394.8,20288.8],[41391.9,20292],[41415,20264.6],[41417.6,20267]]) {
      const h=groundH(x,z);
      put(x,z,m=>{ m.cyl(.3,.3,.12,10,"#8b8f8c",0,0,0,{glow:24});m.cyl(.035,.035,2.6,6,"#d9d9d4",0,0,0);const k=m.n;m.room(10,24);m.v(0,3.05,0,250,249,244,24);for(const [a,b] of [[-1.9,-1.9],[1.9,-1.9],[1.9,1.9],[-1.9,1.9]]) m.v(a,2.5,b,238,236,228,24);for(let i=0;i<4;i++) { m.t(k,k+1+(i+1)%4,k+1+i);m.t(k,k+1+i,k+1+(i+1)%4); }for(const s of both) { m.box(3.8,.22,.02,"#efede4",0,2.3,s*1.9);m.box(.02,.22,3.8,"#efede4",s*1.9,2.3,0); } },{y:h,ry});
      W3D.round(x,z,.12,2.6,h);
    }
    for(let i=0;i<11;i++) { // tables and chairs of the kiosk
      const x=41388.4+(i%3)*2.2+.5*Math.floor(i/3),z=20285.6+Math.floor(i/3)*4.1,h=groundH(x,z);
      if(!inside(TERRACE_K,x,z)) continue;
      put(x,z,(m,fine)=>{ m.cyl(.36,.36,.03,fine?14:6,"#efece2",0,.72,0,{glow:24});m.cyl(.03,.03,.7,6,iron,0,0,0);for(const s of both) { m.box(.42,.05,.42,"#3b3f41",s*.72,.42,0,{trim:3});m.box(.05,.45,.42,"#3b3f41",s*.94,.45,0,{trim:3});if(fine) for(const a of both) for(const b of both) m.box(.03,.42,.03,"#3b3f41",s*.72+a*.18,0,b*.18); } },{y:h,ry:hash2(i,521)*3});
      W3D.round(x,z,.36,.74,h);W3D.seats(x,z,h+.46,0,[[.72,0,-Math.PI/2],[-.72,0,Math.PI/2]]);
    }
  }
  // The ice cream kiosk Mr. Softy stands beside the car park above, right over the houses of the cats.
  function softy() {
    const X=41425.4,Z=20270.6,y=groundH(X,Z),ry=Math.PI+.25;
    put(X,Z,(m,fine)=>{
      m.box(6,2.6,2.6,"#ece4d0",0,-.2,0,{trim:3});m.box(6.5,.16,3.3,"#d7d2c4",0,2.4,.2,{trim:3});m.box(4.2,1.15,.2,"#2b3438",0,1,1.24,{trim:5});m.box(4.5,.07,.5,"#c9c4b6",0,.95,1.45,{trim:3});
      for(let i=0;i<8;i++) m.box(.56,.04,1,i%2?"#f1eee4":"#c23a30",-1.96+i*.56,2.18-.01*i%2,1.75,{trim:3});
      m.box(4.4,.7,.1,"#c23a30",0,2.56,1.7,{trim:3});spinola.parts.letters(m,"MR. SOFTY",0,2.7,1.78,.42,"#ffffff",70);
      if(fine) { m.cyl(.09,.02,.32,8,"#d6a45c",2.6,1.25,1.5,{glow:24});m.blob(.13,.13,.13,"#fbf4e4",2.6,1.62,1.5,{glow:24}); }
    },{y,ry});
    W3D.block(X,Z,6,2.6,ry,y-.5,y+2.5);
  }
  function playground() {
    for(const [i,p] of MATS.entries()) {
      const X=(p[0][0]+p[2][0])/2,Z=(p[0][1]+p[2][1])/2,y=Math.max(groundH(X,Z),...p.map(q=>groundH(...q)))+.03;
      put(X,Z,(m,fine)=>{
        slab(m,p.map(([x,z])=>[x-X,z-Z]),0,i?"#a5574a":"#4b4e50",24);
        p.forEach(([x,z],k)=>{ const [u,v]=p[(k+1)%4]; m.beam([x-X,-.14,z-Z],[u-X,-.14,v-Z],.17,"#b9b1a0",{glow:24}); });
        if(i) { // a tower with a slide
          for(const a of both) for(const b of both) m.cyl(.05,.05,2.7,6,RED,a*.6,0,b*.6,{glow:24});m.box(1.3,.08,1.3,BLUE,0,1.2,0,{trim:3});m.roof(1.7,.6,1.7,"#e3b93c",0,2.6,0,{trim:3});
          quad(m,[.65,1.22,-.3],[.65,1.22,.3],[2.9,.12,.3],[2.9,.12,-.3],"#e3b93c",24);for(const s of both) m.beam([.65,1.32,s*.3],[2.9,.22,s*.3],.05,"#e3b93c",{glow:24});
          for(let k=0;k<5;k++) m.beam([-.95+k*.07,.25+k*.24,-.35],[-.95+k*.07,.25+k*.24,.35],.025,GREEN,{glow:24});
        } else { // two swings and a spring horse
          for(const a of both) for(const b of both) m.beam([a*1.9,2.3,0],[a*2,0,b*.9],.05,GREEN,{glow:24});m.beam([-1.9,2.3,0],[1.9,2.3,0],.05,GREEN,{glow:24});
          for(const a of both) { for(const e of both) m.beam([a*.85+e*.22,2.3,0],[a*.85+e*.22,.5,.08],.01,iron);m.box(.5,.05,.2,"#2b2d2e",a*.85,.47,.08,{trim:3}); }
          if(fine) { m.cyl(.12,.12,.4,8,iron,-1.4,0,2.3);m.blob(.17,.18,.42,ORANGE,-1.4,.6,2.3,{glow:24});m.blob(.11,.17,.14,ORANGE,-1.4,.92,2.6,{glow:24}); }
        }
      },{y,ry:0});
      W3D.skin(p,Math.max(.03,y-groundH(X,Z)));
      if(i) W3D.block(X,Z,1.4,1.4,0,y,y+2.6,false); else for(const s of both) W3D.block(X+s*1.95,Z,.2,1.8,0,y,y+2.3,false);
    }
  }
  function park() {
    promenadeWall();BAYS.forEach(bay);amphitheatre();tents();ponds();washrooms();kiosk();softy();playground();
    for(const p of HEDGES) hedge(p);
    hedge(RUSTY,{col:"#6d7331",h:.7});
    // Each bench turns its back to the nearest hedge, wall or pond.
    const backs=[...HEDGES,WALL,...PONDS.map(p=>[...p,p[0]])];
    for(const [x,z,col,table] of SEATS) {
      const [,u,v]=backs.map(p=>beside(p,x,z)).sort((a,b)=>a[0]-b[0])[0],ry=Math.atan2(x-u,z-v);
      if(table) picnic(x,z,ry,col); else bench(x,z,ry,col);
    }
    for(const [x,z] of [[41387.4,20259.6],[41383,20270],[41382.7,20288],[41382.2,20304],[41384.6,20322.4],[41402.4,20307.6],[41399.6,20287.8],[41411,20302],[41411.6,20322.4],[41393.6,20331.6],[41400.6,20350],[41397.6,20362.4],[41383.4,20368.6],[41399.4,20372.6],[41384.6,20383.6],[41386,20397.6],[41386,20421.6],[41395.2,20411],[41390.4,20431.4],[41387,20447.6],[41372.6,20458.6],[41374.6,20471.6],[41371.8,20486.4],[41364.6,20503]]) globe(x,z);
    // Railings where the garden drops to the rocks.
    for(const p of [[[41381.6,20270],[41379.3,20283],[41378.8,20297],[41378.4,20312]],[[41377.4,20326],[41376.4,20337],[41375.4,20346]],[[41364,20479],[41363.8,20466],[41366.4,20459.6],[41369.6,20453.6],[41368.4,20445.4]],[[41367.4,20487],[41363.4,20498],[41360,20508]]]) railing(p);
    // Flowers on the red earth: geraniums, lavender, oleanders and agaves.
    for(let i=0;i<(LOW?60:170);i++) {
      const x=lerp(41378,41426,hash2(i,601)),z=lerp(20252,20502,(i+hash2(i,602))/(LOW?60:170));
      if(!inPark(x,z) || onPark(x,z) || HEDGES.some(p=>beside(p,x,z)[0]<.9)) continue;
      const kind=i%5,s=.3+.3*hash2(i,603);
      if(kind===4) close(x,z,m=>{ for(let k=0;k<11;k++) { const a=k*2.4,e=.35+.4*(k%3)/2; m.beam([0,.05,0],[.75*s*2*Math.cos(a)*e,1.1*s*(1.3-e)+.1,.75*s*2*Math.sin(a)*e],.035,"#8a9f86",{glow:24}); } },{y:groundH(x,z),berth:.3});
      else close(x,z,(m,fine)=>{ m.blob(s,s*.8,s,["#5d7a35","#7d9142","#6b7d52","#566f33"][kind],0,s*.6,0);if(fine) for(let k=0;k<6;k++) m.blossom(s*.8*Math.cos(k*1.7),s*(.9+.4*hash2(k,i)),s*.8*Math.sin(k*1.7),.17,["#d9486a","#f0c9d2","#8c76b5","#e0522f"][kind]); },{y:groundH(x,z),berth:.2});
    }
    for(const [x,z,k,h] of [[41409,20279,"date",5.4],[41406,20312.4,"fan",5],[41391.6,20376.2,"holm",4.2],[41405.6,20408.6,"oleander",3],[41396.4,20404.6,"fan",4],[41388.6,20421,"fan",4.4],[41377.8,20420.6,"oleander",2.8],[41384.4,20471,"oleander",2.6],[41415,20312,"oleander",2.8],[41420.6,20318,"oleander",2.6],[41411.6,20334,"holm",4.6],[41405.6,20344,"holm",4.8],[41409.6,20352,"oleander",2.8],[41405,20358,"pine",6],[41407,20378,"oleander",2.8],[41406.4,20384,"holm",4.2],[41382.6,20386.6,"holm",4.6],[41398.6,20425,"oleander",2.6],[41395.6,20436,"oleander",2.4],[41410.4,20325,"olive",4],[41383.6,20359,"olive",3.6],[41411,20345,"pine",6]]) maltaCanopy.plant(k,x,z,h);
    // The shelters stand below the stairs near the north end of the promenade, where the council put them in 2021.
    const COL=[["#c23a30","#4a4e50"],["#2f6fc0","#e8e1cd"],["#8a5a34","#5a3a26"],["#e3b93c","#7a3b2e"],["#2f8a5b","#e8e1cd"],["#8a5a34","#4a4e50"]];
    COL.forEach(([a,b],i)=>catHouse(41423.6-.35*i,20281+i*1.15,-Math.PI/2+.25*(hash2(i,611)-.5),a,b,1+.15*(i%2)));
    bowls(41421.8,20283,1.4);bowls(41421,20286.6,1.5);
    for(const [x,z,r,p] of [[41422,20281.8,-1.2,0],[41421.4,20284.8,-2,1],[41420.6,20287.6,.6,2],[41399.6,20308.6,2,0],[41387.6,20322.2,.4,1],[41399.4,20336.4,-2,0],[41396.6,20369.4,1,2],[41384.4,20376,1.8,0],[41389.4,20430.4,-.6,1],[41374.6,20460.6,.9,2],[41368.2,20474.6,-1.4,0],[41385.4,20461.4,2.4,1],[41382.2,20399.6,-1.6,0],[41412.6,20303.4,.2,1]]) cat(x,z,r,p);
    cat(41406.6,20281.8,-1.3,1,groundH(41406.6,20281.8)+.46);cat(41381.3,20371.9,1.4,0,groundH(41381.3,20371.7)+.46);
  }

  // ================= the corner for cats on Triq Spinola =================
  const CORNER=[[40986,20026],[40986,20035.6],[40999.6,20034.4],[40999.4,20027.6]];
  function corner() {
    // The old olive that was planted here in 2021. The houses and bowls come from descriptions, not from a survey.
    maltaCanopy.plant("olive",40994.4,20031.4,5.2);
    [["#c23a30","#4a4e50"],["#e3b93c","#7a3b2e"],["#2f6fc0","#e8e1cd"],["#2f8a5b","#5a3a26"]].forEach(([a,b],i)=>catHouse(40986.4+i*1.25,20030.4+.35*(i%2),.16*(i-1.5),a,b,1.05));
    bowls(40987.4,20032,.2);bowls(40990.8,20032.2,-.3);
    for(const [x,z,r,p] of [[40988.6,20032.2,.4,0],[40996.2,20032.6,-.5,1],[40993,20033.8,2,2],[40986.2,20033.2,1,1],[40990,20033.6,.1,0]]) cat(x,z,r,p);
  }

  // ---------- hooks ----------
  function prepare(f) {
    if(f.type===100 || f.type===103 || f.type===112 || f.type>=117) return true;
    const x=(f.x0+f.x1)/2,z=(f.z0+f.z1)/2;
    if(f.type<100) return !(inPark(x,z) || near(x,z,41380,20497,4) || near(x,z,40733.8,19853.7,2) || near(x,z,40750,19925,40) && z>19893 && (inside(YARD,x,z) || x>40728 && x<40771 && z<19911));
    return true;
  }
  function build() { square();palace();park();corner(); }
  function paving(g,x,z) {
    if(near(x,z,40756,19890,560)) { squarePaving(g);palacePaving(g); }
    if(near(x,z,41396,20388,620)) parkPaving(g);
  }
  // No trees of the survey, garden walls or street furniture here.
  const holds=(x,z)=>onSquare(x,z) || onPalace(x,z) || onPark(x,z);
  const open=(x,z)=>near(x,z,40756,19895,64) && (inside(SQUARE,x,z) || beside([...SQUARE,SQUARE[0]],x,z)[0]<4 || inside(YARD,x,z)) || near(x,z,41396,20388,150) && (inside(PARK,x,z) || beside(WALL,x,z)[0]<(z<20282?11:6)) || inside(CORNER,x,z);
  // The stairs of the cat park are drawn here and not from the map (malta/streets/stairs.js).
  const stairs=(x,z)=>BAYS.some(([a,b])=>Math.hypot(x-a,z-b)<8);
  return {prepare,build,paving,holds,open,stairs,draw:()=>false};
})();
