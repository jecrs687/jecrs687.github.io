// Project mapped shop entrances onto a plausible exposed wall. Building
// geometry and sign lettering share the same axis. No third-party imagery.
"use strict";
const maltaDistricts=(()=>{
  const streets=[], venues=[], names=new Map();
  function prepare(road) {
    const [[a,b],[c,d]]=road.pts;
    const key=[a,b,c,d].map(v=>Math.round(v*10)).join();
    road.street=names.get(key);
    if(road.street==="Vjal Portomaso" && road.z1>19895 && road.x0<40900) {
      road.portomaso=true;
      road.val=5.1;
    }
    if(road.street==="Triq id-Dragunara" && road.z0<19360) road.esplanade=true;
  }
  // Inner rings of the Grandmaster's Palace. The compressed buildings layer
  // contains exteriors only. Divide the wings at the two entrance passages
  // so the minimap, collision tests, roofs and street views agree.
  const palace=(u,v)=>[42779.3+.8*u+.6*v,22340.4-.6*u+.8*v];
  const courts=[
    [0,0,6,98],[6,0,17,36],[21,0,32,36],[6,65,32,98],
    [32,0,44,98],[44,0,51,23],[55,0,63,23],[44,63,63,98],[63,0,80,98]
  ].map(([l,t,r,b],i)=>{
    const pts=[palace(l,t),palace(r,t),palace(r,b),palace(l,b)];
    return {pts,id:810004+i,type:0,val:13.6,
      x0:pts[0][0],x1:pts[2][0],z0:pts[1][1],z1:pts[3][1]};
  });
  function footprint(f,list) {
    if(f.x0===42779.3 && f.z0===22292.3) {
      list.push(...courts);
      return false;
    }
    if(f.x0===40837.2 && f.z0===19880.7){
      // Set the apartment frontage behind the avenue's palm walk.
      for(const p of f.pts) if((p[0]===40844.7 && p[1]===19909.1) || (p[0]===40872.1 && p[1]===19937.2)){
        p[0]+=1.6;p[1]-=1.6;
      }
      f.z1=Math.max(...f.pts.map(p=>p[1]));
    }
    // The straight hotel footprint cuts across its bowed curtain wall.
    // Reserve the corner for glass without widening into the carriageway.
    if(f.x0===40544.4 && f.z0===19385.1){
      f.pts.splice(-3,3,[40576.2,19390.8],[40571.3,19394.6],
        [40565.8,19399.4],[40560.1,19403.2]);
      f.z0=19390.8;
    }
    // Pull the kink of the Portomaso footprint in behind the real
    // curved curtain wall. The old corner closed the garage at grade.
    if(f.x0===40816.8 && f.z0===19751.6){
      const i=f.pts.findIndex(([x,z])=>x===40816.8 && z===19778);
      if(i>=0) {
        f.pts[i]=[40825.7,19777.2];
        f.x0=Math.min(...f.pts.map(([x])=>x));
      }
    }
    if(f.x0===40542.7 && f.z0===19361.9) f.val=2.3;
    return true;
  }
  function frontageZone(x,z) {
    if(x>40468 && x<40506 && z>19502 && z<19561)return true;
    if(x>40486 && x<40512 && z>19468 && z<19503)return true;
    // Schreiber Street is built from individual interiors and shop wings.
    // The atlas omits most of this continuous frontage (including the hotel).
    const [px,pz,angle]=malta.pub;
    if(Math.abs(x-px)<42 && Math.abs(z-pz)<15) {
      const [u,v]=turn(x-px,z-pz,-angle);
      if(u>=-39 && u<=33 && v>=-9 && v<=3.5) return true;
    }
    if(x>40633 && x<40696 && z>20023 && z<20080) {
      const [t,d]=turn(x-40660.2,z-20062,-1.171);
      if(t>-6 && t<36 && d>-24 && d<13) return true;
    }
    return x>40628 && x<40677 && z>19741 && z<19749 ||
      x>40811 && x<40843 && z>19746 && z<19806 ||
      x>40771 && x<40862 && z>19496 && z<19528;
  }
  // Church Street. Full-width glazing below the projecting decks. The
  // outer row of posts alternates direction to carry the diagonal braces.
  function shopping(m,solid) {
    const y=groundH(40818,19791),angle=-1.884;
    const stone="#dfcbad", steel="#9babb1";
    const x=40823.6,z=19775.3;
    m.at(x,y,z,angle);
    const [sx,sz]=turn(0,-3.44,angle);
    solid({x:x+sx,z:z+sz,c:Math.cos(angle),s:Math.sin(angle),w:17,d:3.65,y0:y-5,y1:y+29,cam:true});
    // Retain the lintel above the garage. The doors are set back
    // from the pavement under an open return to the glazed podium.
    m.box(34,25.91,7.3,"#ac7b5f",0,3.09,-3.44,{trim:3});
    m.box(34,8.1,4.1,stone,0,-5,-5.04,{trim:1});
    m.box(16,8.1,3.22,stone,-9,-5,-1.38,{trim:1});
    m.box(10.5,8.1,3.22,stone,11.75,-5,-1.38,{trim:1});
    m.box(7.52,4.16,.16,"#15181c",2.75,-1.08,-1.77);
    m.box(7.54,.19,3.6,"#413930",2.75,2.91,-1.22);
    for(let i=0;i<11;i++) m.box(7.4,.038,.044,"#393b3d",2.75,.51+i*.22,-1.67);
    for(const u of [-.88,6.38]){
      m.box(.25,4.49,3.5,"#988773",u,-1.4,-1.19,{trim:1});
      m.box(.33,.28,.29,"#ffe2aa",u,2.59,.523,{glow:NIGHT});
    }
    m.box(7.39,.38,.39,"#5c4f43",2.75,2.756,.54);
    for(let i=0;i<16;i++)m.box(.196,.065,.024,i%2?"#533c32":"#f6cc79",.02+i*.32,2.839,.749);
    for(let i=0;i<13;i++) {
      const u=i*2.6-15.6;
      if(i>5 && i<9)continue;
      m.box(2.62,3.8,.42,i<6?"#51463f":stone,u,-.72,.31,{trim:1});
      if(i%3!==2)m.pane(2.32,2.39,"#343034",u,.25,.53,{trim:5});
    }
    for(let i=0;i<=11;i++) {
      const u=i*3-16.5;
      m.beam([u,6.63,2.73],[u+.91,29.5,2.73],.048,steel);
      if(i<10)for(let k=0;k<3;k++) {
        const v=u+k*.3,h=6.69+7.54*k;
        m.beam([v,h,2.77],[v+6.3,h+7.54,2.77],.048,steel);
        m.beam([v+6,h,2.78],[v+.3,h+7.54,2.78],.048,steel);
      }
    }
    for(let i=0;i<25;i++){
      const arc=Math.max(0,i-16)*Math.PI/16;
      const u=Math.min(i,16)*2-16+4.2*Math.sin(arc),d=4.2*(Math.cos(arc)-1);
      const [dx,dz]=turn(u,d,angle);
      m.at(x+dx,y,z+dz,angle+arc);
      const span=i<=16?2.01:1.39;
      m.box(span,.35,3.11,stone,0,3,.88);
      for(const h of [2.94,3.14,6.54,6.77])m.box(span+.03,.086,.264,"#efdfc3",0,h,2.415);
      m.box(span,.17,.12,"#20364c",0,3.33,2.35);
      m.pane(span-.032,3.02,i%3?"#526fa0":"#496692",0,3.49,2.31,{trim:5});
      m.box(span,.094,.22,"#eee0ce",0,3.24,2.54);
      m.box(span,.042,.057,steel,0,4.28,2.548);
      m.box(.038,.96,.048,steel,-span*.5,3.32,2.548);
      m.box(span,.053,.13,"#40546a",0,5.71,2.346);
      m.box(span,.042,.11,"#283c50",0,3.97,2.352);
      m.box(.062,3.2,.08,steel,-span*.5,3.32,2.355);
      for(let k=0;k<6;k++){
        const h=6.48+k*3.79;
        m.box(span+.035,.33,3.06,stone,0,h,.99);
        m.box(span,.128,3.15,k<1?"#e9dec9":"#ae6643",0,h-.131,1.025,{trim:2});
        if(k>1){
          m.box(span,.37,.21,"#b76f4d",0,h-.089,2.495,{trim:2});
          for(let j=0;j<4;j++)m.box(.024,.345,.037,"#844e39",(j-1.5)*span*.25,h-.08,2.61);
        }
        m.box(span,3.47,.21,"#354a58",0,h+.33,.45);
        m.pane(span-.08,2.91,"#36526b",0,h+.45,.59,{trim:5});
        m.box(.058,1,.065,steel,-span*.5,h+.33,2.46);
        for(const t of [.52,1.3])m.box(span+.041,.058,.057,steel,0,h+t,2.47);
      }
    }
    // Turn the podium towards the pavement and carry the masonry down
    // the slope to the lower entrance, including beneath the round end.
    m.at(40821,y,19792,-.28);
    solid({x:40821,z:19792,c:Math.cos(-.28),s:Math.sin(-.28),w:4.81,d:3.03,y0:y-5,y1:y+3,cam:true});
    m.box(9.5,5.92,7.1,stone,0,-4.7,-.51,{trim:1});
    m.box(9.68,.16,7.28,"#f2dfbe",0,1.22,-.51);
    // A stone return masks the podium core. Four original, raised fashion
    // silhouettes face the street, above the long outside edge of the plinth.
    m.box(8.94,1.69,3.52,stone,0,1.38,.77,{trim:3});
    m.box(9.01,.096,.39,"#a99278",0,2.906,2.53);
    m.box(9.12,.087,.49,"#edded2",0,2.999,2.54);
    for(let i=0;i<3;i++) {
      const u=-3.62+i*1.36;
      m.box(1.34,1.58,.068,"#433d3d",u,1.409,2.547);
      m.pane(1.26,1.45,i===1?"#746d69":"#4a5964",u,1.46,2.587,{trim:5});
    }
    for(let i=0;i<4;i++) {
      const u=.94+i*.824,col=["#20253e","#61a9af","#312733","#ba3f5f"][i];
      m.box(.821,1.51,.049,"#453e3d",u,1.405,2.555);
      m.pane(.791,1.46,i%2?"#eedad5":"#d1d8eb",u,1.43,2.583);
      m.blob(.158,.226,.024,i%2?"#975635":"#31252b",u,2.615,2.601,{rough:0});
      m.blob(.114,.144,.022,"#edb28c",u+.025,2.583,2.628,{rough:0});
      m.box(.135,.134,.02,"#df956b",u,2.341,2.621);
      m.box(.23,.358,.028,col,u,2.037,2.619,{tx:1.66});
      m.box(i%2?.655:.353,.614,.035,col,u,1.437,2.616,{tx:i%2?.36:.64});
      for(const s of [-1,1])m.beam([u+s*.148,2.359,2.612],[u+s*.245,2.023,2.612],.054,col);
      m.box(.264,.042,.034,"#ceab78",u,2.031,2.642);
    }
    for(const u of [-4.59,4.53])m.box(.34,1.64,.41,"#eddcc1",u,1.38,2.561,{trim:3});
    // Terrace above the return, carried round to the top of the entrance.
    m.box(4.16,.49,2.71,stone,2.65,3.07,1.529,{trim:3});
    for(let i=0;i<=4;i++)m.box(.053,.96,.06,steel,.626+i,3.55,2.824);
    for(const h of [3.63,4.49])m.box(4.12,.049,.062,steel,2.64,h,2.824);
    for(const u of [1.23,2.42,3.61]){
      m.box(.73,.46,.68,"#735348",u,3.55,2.261,{tx:1.12,tz:1.12});
      for(let k=-1;k<=1;k++)m.blob(.243,.245,.272,k?"#495a34":"#607044",u+k*.21,4.04+(k?.01:.13),2.263);
    }
    // Pale stone portal facing south across the stair landing.
    m.at(40819.76,y,19794.03,-.28);
    m.box(7.67,7.14,1.64,stone,7.93,-2.91,-1.26,{trim:1});
    m.box(6.09,2.21,.26,"#363837",7.93,1.36,-.32);
    for(let i=-3;i<=3;i++)m.box(.041,2.22,.08,steel,7.93+i*.79,1.36,-.153);
    for(let i=0;i<11;i++)m.box(6.05,.021,.054,"#6a6661",7.93,1.447+i*.186,-.153);
    for(const s of [-1,1])m.box(.047,.59,.113,"#e2cda9",7.93+s*.127,1.96,-.095);
    for(const h of [3.49,4.14])m.box(7.84,.142,1.97,"#f3e2c7",7.93,h,-1.18);
    for(let i=-3;i<=3;i++)m.box(.051,.991,.061,steel,7.93+i*1.209,4.277,-.376);
    for(const h of [4.366,5.243])m.box(7.34,.056,.059,steel,7.93,h,-.376);
    for(const s of [-1,1])m.box(.48,3.21,1.49,"#edd7b7",7.93+s*3.29,1,-.45,{trim:3});
    const glyph={P:"000434433202",O:"011030414334140301",R:"000434433202 2240",T:"0444 2420",M:"0004224440",
      A:"002440 1131",S:"440402424000",H:"0004 0242 4044",I:"2420",N:"00044044",G:"440400404222",C:"44040040",
      L:"040040",E:"44040040 0232",X:"0044 0440"};
    for(const [name,h] of [["PORTOMASO",3.892],["SHOPPING COMPLEX",3.642]]){
      for(let i=0;i<name.length;i++){
        if(name[i]===" ")continue;
        for(const line of glyph[name[i]].split(" ")) {
          const p=k=>[7.93+(i-name.length*.5)*.252+line[k]*.041,h+line[k+1]*.044,-.404];
          for(let k=2;k<line.length;k+=2)m.beam(p(k-2),p(k),.014,"#372f2e");
        }
      }
    }
    m.at(40827.9,y,19796.4,-.28);
    for(let i=0;i<9;i++){
      const d=3-i*.41;
      const [dx,dz]=turn(0,d,-.28);
      const foot=Math.min(-.21,groundH(40827.9+dx,19796.4+dz)-y-1.4);
      const top=-.93+i*.272;
      m.box(7,top-foot,.422,"#cfb996",0,foot,d,{trim:1});
      m.box(7,.052,.437,"#f2e5cd",0,top,d);
    }
    m.box(7,6.38,3.4,stone,0,-5,-2);
    // Turn the steps down with the grade of the forecourt and keep
    // the handrail on the inside of the stone cheek.
    const [a,b]=turn(0,.57,-.28);
    solid({x:40827.9+a,z:19796.4+b,c:Math.cos(-.28),s:Math.sin(-.28),w:3.79,d:2.76,y0:y-5,y1:y+2.3,cam:true});
    for(const s of [-1,1]) {
      m.box(.39,6.42,3.18,stone,s*3.6,-5,-1.99,{trim:1});
      for(let i=0;i<9;i++)m.box(.4,4.29+i*.272,.422,stone,s*3.6,-5,3-i*.41,{trim:1});
      m.beam([s*2.65,.038,3.17],[s*2.65,2.32,-.24],.036,steel);
      for(let k=0;k<4;k++)m.cyl(.035,.035,.93,6,steel,s*2.65,-.90+.759*k,3.17-k*1.14);
    }
  }
  function westin(m,solid) {
    const x=40838,z=19506,y=groundH(x,z),stone="#dfcfa8";
    m.at(x,y,z,-1.52);
    for(const s of [-1,1]){
      const [dx,dz]=turn(s*6.35,0,-1.52);
      solid({x:x+dx,z:z+dz,w:2.31,d:1.31,c:Math.cos(-1.52),s:Math.sin(-1.52),y0:y-1,y1:y+5.65,cam:true});
      for(const t of [5,7.7]){
        const u=s*t;
        m.box(1.86,5.8,2.2,stone,u,-.68,0,{trim:1});
        for(const h of [.22,.58,4.69,5.1])m.box(2.12,.21,2.49,"#f3e4be",u,h,0);
        m.cyl(.41,.32,4.08,12,"#f1e1bd",u,.68,1.22);
        for(const h of [.56,4.58])m.cyl(.52,.52,.22,12,stone,u,h,1.22);
      }
      m.box(14,3.4,1.12,"#cdb88c",s*15,-.53,0,{trim:1});
      m.box(14,.28,1.37,stone,s*15,2.87,0);
      m.box(4.78,.32,2.85,stone,s*6.39,5.3,0);
      maltaRoads.palm(m,s*9.7,0,-2.75,s+19);
    }
    for(let i=0;i<22;i++){
      const a=i*Math.PI/22,b=(i+1)*Math.PI/22;
      m.beam([4.96*Math.cos(a),4.51+2.61*Math.sin(a),0],[4.96*Math.cos(b),4.51+2.61*Math.sin(b),0],.43,stone);
    }
    m.at(x-1.5,y,z+6.17,Math.PI-1.52);
    m.cyl(.035,.035,2.26,7,"#595751");
    m.blob(.38,.38,.052,"#ab2a27",0,2.36,0,{rough:0});
    m.box(.54,.113,.03,"#fff8e8",0,2.304,-.055);
  }
  function paving(g,x,z) {
    if(Math.abs(x-40660)<255 && Math.abs(z-20054)<255) {
      g.save();
      g.translate(40660.2,20062);
      g.rotate(-1.171);
      g.fillStyle="#ff0080";
      g.fillRect(-4,-10,38,7);
      g.fillRect(-6,3.48,46,8.88);
      g.restore();
    }
    if(Math.abs(x-40823)>230 || Math.abs(z-19794)>230)return;
    g.save();
    g.beginPath();
    for(const [a,b] of [[40813,19790],[40826,19747],[40836,19749],[40830,19776],[40850,19787],
        [40828,19809],[40819,19816],[40811,19800]])g.lineTo(a,b);
    g.closePath();
    g.fillStyle="#ff0080";
    g.fill();
    g.restore();
  }
  function architecture(m,x,z,solid) {
    if(Math.hypot(x-40820,z-19775)<142) shopping(m,solid);
    if(Math.hypot(x-40838,z-19506)<128) westin(m,solid);
    if(Math.hypot(x-42840,z-22353)<150) {
      for(const [u,v,len] of [[19,36,36],[53,23,23]]) {
        const [a,b]=palace(u,v),y=groundH(a,b);
        m.at(a,y,b,Math.atan2(.6,.8));
        const cream="#e2c794",blue="#203f50";
        m.box(4.04,9.5,len,cream,0,4.1,-len/2,{trim:1});
        for(const t of [-.2,-len+.2]) {
          const sign=t< -1?-1:1;
          for(const s of [-1,1]){
            m.box(.44,5.6,.81,"#d6b680",s*2.12,-.8,t,{trim:1});
            m.box(.67,.26,1,"#f0d6a1",s*2.12,3.62,t);
          }
          for(let j=0;j<15;j++){
            const l=j*Math.PI/15,r=l+Math.PI/15;
            m.beam([2*Math.cos(l),3.4+1.24*Math.sin(l),t+sign*.36],
              [2*Math.cos(r),3.4+1.24*Math.sin(r),t+sign*.36],.22,cream);
          }
          m.box(5.81,.37,1.83,cream,0,5.22,t+sign*.48);
          m.box(5.36,2.6,1.54,blue,0,5.57,t+sign*.57,{trim:2});
          for(let j=-3;j<=3;j++){
            m.box(.618,1.43,.044,"#789292",j*.733,6.41,t+sign*1.35,{trim:5});
            m.box(.636,.067,.062,blue,j*.733,7.54,t+sign*1.38);
            m.box(.48,.65,.49,cream,j*.76,4.58,t+sign*.67,{tx:1.22,tz:1.7});
          }
          m.box(5.76,.22,1.98,blue,0,8.16,t+sign*.62);
        }
      }
      m.at(0,0,0,0);
      for(const [u,v] of [[11,41],[27,56],[12,59],[58,49],[48,32],[58,29]]){
        if(LOW && v===59)continue;
        const [a,b]=palace(u,v),y=groundH(a,b);
        m.cyl(1.25,1.25,.39,16,"#c2a57b",a,y-.14,b);
        m.cyl(1.15,1.15,.081,16,"#5a4738",a,y+.23,b);
        maltaRoads.palm(m,a,y+.31,b,u+v);
        for(let j=0;j<8;j++){
          const dx=Math.sin(j*.785),dz=Math.cos(j*.785);
          m.blob(.65,.44+.32*hash2(u,j),.65,j%2?"#344629":"#425236",a+dx,y+.63,b+dz,{rough:.23,glow:6});
        }
      }
    }
    if(Math.hypot(x-40570,z-19391)<99) {
      // Faceted cobalt ribbon and inclined columns at the hotel bend.
      const base=groundH(40565,19395);
      for(let i=0;i<16;i++) {
        const a=3.09+i*.081,dx=Math.sin(a),dz=Math.cos(a);
        const X=40573.9+dx*12.4,Z=19406.8+dz*12.4;
        m.at(X,base,Z,a);
        m.box(1.1,5.4,.39,"#213443",0,-.74,-.14);
        m.pane(.91,4.3,"#235969",0,.22,.09,{trim:5});
        for(let j=0;j<3;j++){
          m.box(1.217,2.68,.44,"#182d48",0,4.96+2.68*j,2.13);
          m.pane(1.105,2.61,j%2?"#205685":"#27557f",0,5+2.68*j,2.36,{trim:5});
        }
        for(const h of [4.53,13])m.box(1.27,.43,2.95,"#c6baa2",0,h,1.13);
        if(i%3===1)m.beam([0,-.73,.42],[0,4.56,1.96],.225,"#36393c");
        m.box(1.19,2.5,1.59,"#b7a98f",0,-2.28,1.12,{trim:1});
        m.blob(.78,.56,.56,i%2?"#445d2e":"#576137",0,.5,1.39,{rough:.19,glow:6});
      }
    }
    if(Math.hypot(x-40786,z-19511)<112) {
      // The arched gallery and dark retail stratum on the hotel side.
      m.at(40772,groundH(40772,19502),19502.55,.04);
      for(let i=-3;i<=3;i++){
        const a=i*4.8;
        m.box(4.8,10.7,.79,"#e0ab7c",a,-1,.34,{trim:3});
        m.pane(4.58,3.1,"#384953",a,.04,.75,{trim:5});
        m.box(4.81,.92,.98,"#272625",a,3.15,.82);
        m.pane(2.88,3.19,"#564338",a,4.12,.75);
        m.blob(1.44,1.44,.064,"#564338",a,7.23,.754,{rough:0});
        for(let k=0;k<12;k++){
          const l=k*Math.PI/12,r=l+Math.PI/12;
          m.beam([a+1.53*Math.cos(l),7.23+1.53*Math.sin(l),.83],
            [a+1.53*Math.cos(r),7.23+1.53*Math.sin(r),.83],.11,"#f9daaf");
        }
        for(const side of [-1,1])m.box(.24,3.39,.32,"#f2c692",a+side*1.52,4.02,.82);
        for(let j=-6;j<=6;j++)m.box(.037,.95,.043,"#292425",a+j*.219,4.1,.96);
        m.box(3.1,.06,.09,"#292425",a,5.04,.96);
      }
      m.at(40785,groundH(40785,19520),19520,Math.PI+.047);
      m.box(16,.21,3.65,"#26272a",0,3.19,1.43);
      for(let j=-4;j<=4;j++){
        m.box(.08,3.2,.09,"#333333",j*1.94,0,3.18);
        m.box(.082,.14,3.7,"#484341",j*1.94,3.33,1.44);
        if(Math.abs(j)>1) {
          m.box(1.94,.51,.55,"#46382e",j*1.94,0,2.88);
          m.blob(1.11,.39,.35,"#396336",j*1.94,.63,2.88,{rough:.17,glow:6});
        }
      }
    }
    m.at(0,0,0,0);
  }
  let labels, material, canvas;
  function load(data) {
    names.clear();
    streets.length=venues.length=0;
    if(!data) return;
    try {
      const layer=JSON.parse(new TextDecoder().decode(data));
      for(const p of layer.streets) if(p.name) {
        const a=p.heading*Math.PI/180;
        streets.push({...p,id:"street-"+p.town.toLowerCase().replace(/[^a-z]/g,"")+"-"+p.osm,tx:p.x+6*Math.sin(a),tz:p.z-6*Math.cos(a),
          about:p.town+" · "+Math.round(p.metres)+" m mapped",wild:true});
      }
      venues.push(...layer.places);
      for(const [a,b,c,d,name] of layer.segments||[]) names.set([a,b,c,d].join(),name);
    } catch { streets.length=venues.length=0; }
  }
  function clear(){
    if(labels){scene.remove(labels);labels.geometry.dispose();labels=null;}
  }
  // Prefer visible frontage over a rear or party wall. Skip mall interiors,
  // authored blocks, steep slopes and shops too far from a mapped road.
  function nearest(x,z,walls,roads){
    let best=17,match;
    for(const f of walls) {
      if(x<f.x0-9 || x>f.x1+9 || z<f.z0-9 || z>f.z1+9)continue;
      for(let i=0;i<f.pts.length;i++) {
        const [a,b]=f.pts[i], [p,q]=f.pts[(i+1)%f.pts.length];
        const len=Math.hypot(p-a,q-b);
        if(len<3.52 || Math.abs(groundH(a,b)-groundH(p,q))>.13*len) continue;
        const c=(p-a)/len,s=(q-b)/len,half=Math.min(3.21,(len-.35)*.5);
        const t=clamp((x-a)*c+(z-b)*s,half+.14,len-half-.14);
        const u=a+t*c,v=b+t*s,dist=Math.hypot(u-x,v-z);
        if(dist>best || dist>11) continue;
        const dir=malta.inside(f,u-s*.19,v+c*.19)?-1:1;
        const nx=-s*dir,nz=c*dir;
        if(malta.roofs.get(keyOf(u+nx,v+nz))?.some(o=>malta.inside(o.f,u+nx,v+nz)))continue;
        for(const road of roads.get(keyOf(u,v))||[]) {
          const {dx,dz,len:length}=road;
          if(Math.abs(nx*dx+nz*dz)>.59*length) continue;
          const k=clamp(((u-road.a)*dx+(v-road.b)*dz)/(length*length),0,1);
          const ex=road.a+k*dx-u,ez=road.b+k*dz-v;
          const gap=ex*nx+ez*nz;
          if(gap<1.52 || gap>12 || Math.abs(ex*nz-ez*nx)>3.6)continue;
          const cost=dist+.37*gap;
          if(cost>=best) continue;
          best=cost;
          match={u,v,nx,nz,half,space:gap-road.road.val/2};
        }
      }
    }
    return match;
  }
  function draw(m,x,z,list,roads,solid) {
    clear();
    m.at(0,0,0,0);
    architecture(m,x,z,solid);
    const radius=LOW?55:86;
    const local=venues.filter(([a,b])=>(a-x)**2+(b-z)**2<radius**2 &&
      !paceville.inLane(a,b) && !maltaStreets.ursulaLane(a,b) &&
      Math.hypot(a-40795,b-19650)>14);
    if(!local.length)return;
    const walls=list.filter(f=>[0,1,2,4,8].includes(f.type) && !f.site && !f.monument && !f.pv && !f.stairClub &&
      !f.central && !f.harbour && !f.north &&
      Math.max(f.x0-x,x-f.x1,f.z0-z,z-f.z1)<radius+9);
    const placed=[],pos=[],uv=[],idx=[];
    if(!canvas){
      canvas=document.createElement("canvas");
      canvas.width=1024;canvas.height=512;
      const map=new THREE.CanvasTexture(canvas);
      map.anisotropy=2;
      material=new THREE.MeshLambertMaterial({map,alphaTest:.45});
    }
    const g=canvas.getContext("2d");
    g.clearRect(0,0,canvas.width,canvas.height);
    g.textAlign="center";g.textBaseline="middle";
    const distance=([a,b])=>(a-x)**2+(b-z)**2;
    for(const [a,b,kind,name] of local.sort((p,q)=>distance(p)-distance(q))){
      if(placed.length>=(LOW?18:36)) break;
      const edge=nearest(a,b,walls,roads);
      if(!edge) continue;
      const {u,v,nx,nz,half,space}=edge;
      if(placed.some(e=>(e.u-u)**2+(e.v-v)**2<(half+e.half+.21)**2)) continue;
      if(maltaGuide.some(p=>Math.hypot(p.tx-u,p.tz-v)<10))continue;
      const n=placed.length,seed=Math.round(13*u+v);
      const ry=Math.atan2(nx,nz), y=groundH(u,v);
      const cafe=kind==="food"||kind==="pub", width=2*half;
      const tone=kind==="chemist"?"#266b46":kind==="market"?"#90302b":
        ["#233334","#62332b","#314e53","#25292e","#493e32"][Math.floor(hash2(seed,91)*5)];
      placed.push(edge);
      const point=(t,h,d)=>[u+t*nz+d*nx,y+h,v-t*nx+d*nz];
      const box=(t,h,d,w,height,depth,color,trim=0)=>m.box(w,height,depth,color,...point(t,h,d),{ry,trim});
      const jamb="#423831",border="#bcaa88";
      box(0,-.27,.165,width,3.54,.29,tone,2);
      box(0,2.61,.326,width+.12,.62,.21,tone,2);
      for(const top of [2.58,3.22]) box(0,top,.316,width+.16,.058,.37,border);
      const panels=Math.max(3,Math.round(width/1.38)),span=(width-.32)/panels;
      for(let i=0;i<panels;i++){
        const t=(i+.5-panels/2)*span,door=i===Math.floor(panels/2);
        const sill=door?.05:.34;
        m.pane(span-.067,2.42-sill,"#3c5054",...point(t,sill,.33),{ry,trim:5});
        box(t-span*.5,-.17,.387,.074,2.78,.086,jamb,2);
        box(t,2.12,.377,span,.065,.084,tone);
        if(door){
          box(t+span*.37,.87,.408,.037,.58,.072,border);
          box(t,-.13,.42,span,.21,.46,"#93867a",1);
        }else box(t,.27,.394,span,.099,.22,border);
      }
      for(const s of [-1,1])box((half-.094)*s,-.11,.369,.181,2.72,.17,tone,2);
      if(cafe && space>.87){
        const depth=Math.min(1.29,space*.74);
        for(let i=0;i<6;i++)box(0,2.51-i*.048,.44+depth*(i+.5)/6,width,.07,depth/6+.023,tone);
        box(0,2.08,.44+depth,width,.22,.045,tone);
        for(const s of [-1,1]) m.beam(point((half-.22)*s,1.91,.34),point((half-.22)*s,2.27,.42+depth),.023,jamb);
      }
      // 256 × 48 cells in one reusable district texture, separate from
      // the permanent atlas. Keep a gutter around each changing inscription.
      const left=n%4*256,top=Math.floor(n/4)*48;
      g.fillStyle="#fff3d3";g.font=kind==="hotel"?"bold 29px Georgia":"bold 28px sans-serif";
      g.fillText(name,left+128,top+24,231);
      const first=pos.length/3;
      for(const h of [0,1])for(const sign of [-1,1]){
        pos.push(...point(sign*(half-.13),2.63+.564*h,.443));
        uv.push((left+(sign<0?2:254))/1024,1-(top+(h?2:46))/canvas.height);
      }
      idx.push(first,first+1,first+2,first+2,first+1,first+3);
    }
    if(!placed.length)return;
    material.map.needsUpdate=true;
    m.at(0,0,0,0);
    const geo=new THREE.BufferGeometry();
    geo.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
    geo.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));
    geo.setIndex(idx);geo.computeVertexNormals();
    labels=new THREE.Mesh(geo,material);scene.add(labels);
    return placed;
  }
  return {load,streets,prepare,footprint,frontageZone,paving,draw,clear};
})();
