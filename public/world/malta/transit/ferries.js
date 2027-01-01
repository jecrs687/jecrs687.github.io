// The ferries: who sails where and when. A ship is where the clock says, so it is at the same place for everybody who
// plays. Somebody who waits at a pier gets the next ship sooner: the timetable of that line moves for him alone until he
// is far away again. The ways are those of OpenStreetMap, smoothed; the berths fit the quays of the game.
"use strict";
const maltaFerries=(()=>{
  // at: the middle of the docked ship; way: where its bow points, in degrees from east to south; land: where the gangway ends
  const PIERS={
    sliema:{name:"Sliema",at:[42081.7,21293.5],way:278,land:[42083.5,21280]},
    marsamxett:{name:"Valletta, Marsamxett",at:[42465.2,22139.7],way:60,land:[42472,22151.5]},
    lascaris:{name:"Valletta, Lascaris",at:[42774.2,22856.6],way:248,land:[42769,22844]},
    senglea:{name:"Three Cities, Senglea",at:[43407.5,23969.4],way:90,land:[43407.5,23983]},
    fastValletta:{name:"Valletta, Lascaris",at:[42819.4,22811.2],way:218,land:[42803.5,22799]},
    fastGozo:{name:"Gozo, Mġarr",at:[23360,8379.4],way:90,land:[23360,8399.5]},
    cirkewwa:{name:"Ċirkewwa",at:[26185.4,12278.6],way:136,land:[26154,12309]},
    mgarr:{name:"Gozo, Mġarr",at:[23427.4,8421.6],way:136,land:[23396,8452]},
    cirkewwaSmall:{name:"Ċirkewwa",at:[26231.9,12467.6],way:105,land:[26229.5,12476.5]},
    lagoon:{name:"Comino, Blue Lagoon",at:[25706,9531],way:315,land:[25712,9525]},
    marfa:{name:"Marfa",at:[27557.3,12500.6],way:113,land:[27554,12508.5]},
    hondoq:{name:"Gozo, Ħondoq",at:[25627.5,8013.5],way:270,land:[25627.5,8005]},
    lagoonSouth:{name:"Comino, Blue Lagoon",at:[25674.8,9421.3],way:38,land:[25681.5,9426.5]},
    boatValletta:{name:"Valletta, Lascaris",at:[42734.3,22888.3],way:233,land:[42731,22884]},
    boatSenglea:{name:"Senglea",at:[43389.8,23991.3],way:30,land:[43394.5,23994]},
  };
  // speed: metres per second, slower than life only where a real crossing is long enough anyway. ships: how many share the line
  const LINES=[
    {id:"sliema",name:"Sliema – Valletta ferry",ship:"sliema",from:"sliema",to:"marsamxett",speed:7,stay:26,ships:2,
      way:[[42076,21329],[42067,21351],[42068,21415],[42077,21458],[42089,21479],[42148,21544],[42334,21730],[42362,21765],[42392,21821],[42402,21864],[42407,21976],[42413,22019],[42426,22061],[42444,22101]]},
    {id:"cities",name:"Three Cities ferry",ship:"cities",from:"lascaris",to:"senglea",speed:7,stay:26,ships:2,
      way:[[42788,22890],[42893,23087],[42954,23150],[43071,23247],[43116,23298],[43151,23351],[43238,23506],[43278,23586],[43335,23677],[43388,23753],[43406,23811],[43407,23925]]},
    {id:"gozo",name:"Gozo Channel ferry",ship:"gozo",from:"cirkewwa",to:"mgarr",speed:13,stay:60,ships:3,
      way:[[26258,12205],[26202,11964],[26131,11753],[26048,11572],[25918,11343],[25520,10747],[24316,9028],[24014,8628],[23862,8455],[23728,8296],[23692,8282],[23658,8285],[23509,8345]]},
    {id:"fast",name:"Gozo Fast Ferry",ship:"fast",from:"fastValletta",to:"fastGozo",speed:19,stay:40,ships:2,
      way:[[42865,22841],[43165,22612],[43400,22397],[43590,22187],[43668,22078],[43719,21989],[43757,21898],[43776,21829],[43786,21758],[43784,21663],[43766,21567],[43734,21470],[43634,21278],[43503,21088],[43301,20831],[42935,20394],[42600,20009],[42109,19483],[41448,18829],[40948,18355],[40518,17982],[40024,17591],[39210,16977],[37254,15535],[34491,13520],[33324,12676],[32319,11968],[31253,11242],[30247,10588],[29327,10022],[28520,9561],[27827,9200],[27201,8912],[26897,8786],[26554,8678],[26294,8609],[26002,8548],[25647,8495],[23720,8289],[23458,8297],[23367,8317]]},
    {id:"comino",name:"Comino boat",ship:"comino",from:"cirkewwaSmall",to:"lagoon",speed:8,stay:24,ships:2,
      way:[[26239,12445],[26268,12414],[26272,12403],[26295,12323],[26319,12213],[26329,12142],[26334,12070],[26332,12030],[26322,11988],[26276,11873],[26184,11682],[25888,11129],[25762,10879],[25693,10726],[25656,10634],[25629,10554],[25612,10489],[25588,10347],[25574,10224],[25571,10124],[25576,10012],[25584,9945],[25593,9902],[25610,9848],[25650,9771],[25657,9700],[25657,9620],[25663,9593],[25684,9554]]},
    {id:"marfa",name:"Comino boat",ship:"comino",from:"marfa",to:"lagoon",speed:8,stay:24,ships:1,
      way:[[27567,12479],[27572,12463],[27569,12452],[27548,12434],[27481,12407],[27244,12323],[26997,12219],[26744,12100],[26548,11992],[26476,11929],[26392,11832],[26302,11711],[26193,11548],[26019,11260],[25835,10928],[25779,10818],[25714,10676],[25677,10583],[25649,10492],[25620,10327],[25604,10188],[25604,10048],[25615,9920],[25611,9864],[25617,9836],[25663,9731],[25667,9607],[25685,9555]]},
    {id:"hondoq",name:"Comino boat",ship:"comino",from:"hondoq",to:"lagoonSouth",speed:8,stay:24,ships:1,
      way:[[25627,8037],[25483,8640],[25445,8816],[25414,9009],[25406,9137],[25411,9192],[25418,9219],[25444,9269],[25477,9314],[25506,9341],[25530,9356],[25649,9403]]},
    {id:"dghajsa",name:"Dgħajsa",ship:"dghajsa",from:"boatValletta",to:"boatSenglea",speed:3.6,stay:20,ships:2,
      way:[[42744,22901],[42835,23074],[42859,23111],[42918,23171],[43036,23265],[43103,23334],[43158,23417],[43179,23470],[43193,23494],[43380,23728],[43396,23759],[43405,23815],[43376,23967]]},
  ];
  const STEP=4, SIGHT=LOW?1100:2400, CLOSE=LOW?45:120;
  const dirOf=p=>[Math.cos(p.way*Math.PI/180),Math.sin(p.way*Math.PI/180)];
  const lines=LINES.map((l,n)=>({...l,n,a:PIERS[l.from],b:PIERS[l.to],shift:0,fleet:[]}));
  const SHIPS=[];

  // ---------- the way and the clock ----------
  function plan(l) {
    if(l.path) return l;
    const long=maltaShips.ship(l.ship).length, back=long>50?104:long*1.5+6;
    const out=p=>{ const [dx,dz]=dirOf(p);return [[...p.at],[p.at[0]-dx*back*.55,p.at[1]-dz*back*.55],[p.at[0]-dx*back,p.at[1]-dz*back]]; };
    let pts=[...out(l.a),...l.way,...out(l.b).reverse()];
    // corners cut four times; the straight pieces at the berths stay straight
    for(let k=0;k<4;k++) {
      const next=[pts[0]];
      for(let i=1;i<pts.length;i++) { const [a,b]=[pts[i-1],pts[i]];next.push([lerp(a[0],b[0],.25),lerp(a[1],b[1],.25)],[lerp(a[0],b[0],.75),lerp(a[1],b[1],.75)]); }
      next.push(pts.at(-1));pts=next;
    }
    const d=[0];
    for(let i=1;i<pts.length;i++) d.push(d[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
    l.length=d.at(-1);
    const n=Math.ceil(l.length/STEP)+1, path=l.path=new Float64Array(n*2), time=l.time=new Float32Array(n);
    const pull=long>50?.16:.3, edge=long>50?.5:.35;
    for(let i=0,k=1,t=0;i<n;i++) {
      const s=Math.min(l.length,i*l.length/(n-1));
      while(k<d.length-1 && d[k]<s) k++;
      const u=(s-d[k-1])/(d[k]-d[k-1]||1);
      path[i*2]=lerp(pts[k-1][0],pts[k][0],u);path[i*2+1]=lerp(pts[k-1][1],pts[k][1],u);
      // slow at both ends, where it turns or docks
      const e=Math.min(s,l.length-s), v=Math.min(l.speed,e<back?Math.min(l.speed*.5,Math.sqrt(edge*edge+2*pull*e)):Math.sqrt((l.speed*.5)**2+2*pull*(e-back)));
      if(i) t+=(l.length/(n-1))/v;
      time[i]=t;
    }
    l.back=back;l.sail=time[n-1];l.round=2*(l.sail+l.stay);
    return l;
  }
  const spot=(l,f,out)=>{ const n=l.time.length-1,i=clamp(Math.floor(f),0,n-1),u=clamp(f-i,0,1),p=l.path;out.x=lerp(p[i*2],p[i*2+2],u);out.z=lerp(p[i*2+1],p[i*2+3],u);return out; };
  const now=()=>Date.now()/1000;
  const P={x:0,z:0}, Q={x:0,z:0}, R={x:0,z:0};
  // Where ship k of a line is: x, z, ry, docked (the pier), left (seconds until it leaves or arrives), v, ahead (1 or -1: the end that leads)
  function where(l,k,t,out) {
    plan(l);
    const c=((t+l.shift+l.round*k/l.ships)%l.round+l.round)%l.round, home=c<l.stay+l.sail;
    const u=home?c:c-l.stay-l.sail;   // in this half: first docked, then under way
    const n=l.time.length-1, double=l.ship==="gozo", long=l.back>55;
    out.home=home;
    if(u<l.stay) {
      const p=home?l.a:l.b, [dx,dz]=dirOf(p), turn=double && !home?-1:1;
      return Object.assign(out,{x:p.at[0],z:p.at[1],ry:Math.atan2(dz*turn,-dx*turn),docked:p,left:l.stay-u,v:0,gate:turn});
    }
    const q=u-l.stay;
    let a=0,b=n;
    while(b-a>1) { const m=a+b>>1;if(l.time[m]<=q) a=m;else b=m; }
    let f=a+(q-l.time[a])/(l.time[a+1]-l.time[a]), v=l.length/n/(l.time[a+1]-l.time[a]);
    const gone=f*l.length/n, rest=l.length-gone;
    if(!home) f=n-f;
    const go=home?1:-1, w=Math.max(1.5,8/STEP*(l.ship==="gozo"?3:1.4));
    spot(l,f,P);spot(l,f+go*w,Q);spot(l,f-go*w,R);
    let dx=Q.x-R.x,dz=Q.z-R.z,len=Math.hypot(dx,dz)||1;dx/=len;dz/=len;
    // Ships that share a line keep to the right of each other on the way
    const side=(l.ship==="gozo"?34:l.ship==="fast"?15:l.ship==="dghajsa"?4:7)*smooth(l.back+(long?250:0),l.back+(long?700:150),gone)*smooth(l.back+(long?250:0),l.back+(long?700:150),rest)*(l.ships>1?1:0);
    let x=P.x-dz*side,z=P.z+dx*side, ry=Math.atan2(dz,-dx), ahead=1;
    if(double) { if(home) { ry+=Math.PI;ahead=-1; } }
    else {
      // Away from the quay stern first, then round
      const turn=smooth(l.back*.62,l.back*.62+maltaShips.ship(l.ship).length*1.7,gone);
      ry+=Math.PI*(1-turn);ahead=turn<.5?-1:1;
    }
    return Object.assign(out,{x,z,ry,docked:null,left:l.sail-q,v,ahead,gate:double && home?-1:1,to:home?l.b:l.a,gone,rest});
  }

  // ---------- one ship in the world ----------
  function build(s) {
    const S=s.S, g=s.mesh=new THREE.Group();
    g.rotation.order="YXZ";
    s.far=new THREE.Mesh(S.far_,maltaShips.paint);s.near=new THREE.Group();
    s.detail=null;
    g.add(s.far,s.near);
    S.extras(g);
    s.planks=[];s.bows=[];
    for(const d of S.bow?[1,-1]:[1]) {
      const q=new THREE.Group(), plank=new THREE.Mesh(S.plank,maltaShips.paint);
      q.rotation.y=d>0?0:Math.PI;
      plank.position.set(S.gate.x,S.gate.y,0);plank.rotation.order="YXZ";q.add(plank);s.planks.push([plank,d]);
      if(S.bow) { const bow=new THREE.Mesh(S.bow_,maltaShips.paint), h=new THREE.Group();h.position.set(...S.hinge,0);bow.position.set(-S.hinge[0],-S.hinge[1],0);h.add(bow);q.add(h);s.bows.push([h,d]); }
      g.add(q);
    }
    const wake=s.wake=new THREE.Mesh(maltaShips.plane,maltaShips.foam.clone());
    wake.material.uniforms.t=U.uTime;wake.material.uniforms.day=U.uDay;
    wake.scale.set(S.length*2.6,S.beam*2.5,1);wake.renderOrder=2;g.add(wake);
    wake.rotation.order="YXZ";
    scene.add(g);
  }
  function detail(s) {
    if(s.detail) return;
    const {body,glass}=s.S.near(), pane=new THREE.Mesh(glass,maltaBuses.GLASS);
    pane.renderOrder=3;s.near.add(s.detail=new THREE.Mesh(body,maltaShips.paint),pane);
  }
  function dispose(s) { scene.remove(s.mesh);s.wake.material.dispose();s.mesh=null;s.detail=null;s.riders=[]; }

  function people_(s) {
    const S=s.S, n=LOW?3:S.kind==="gozo"?16:S.kind==="dghajsa"?1:S.kind==="comino"?6:11, seed=s.l.n*71+s.k*13+5;
    const set=[];
    for(let i=0,k=0;i<n && k<60;k++) {
      const q=S.seats[1+Math.floor(hash2(seed+k,5)*(S.seats.length-1))];
      if(set.some(w=>w.seat===q)) continue;
      set.push(Object.assign(maltaPeople.passenger(seed*7+k*37),{seat:q}));i++;
    }
    if(S.rower) set.push(Object.assign(maltaPeople.passenger(seed+3),{seat:S.rower,turn:0}));
    s.riders=set.map(w=>{ delete w.words;delete w.lines;return Object.assign(w,{still:[0,0,0],seated:true,keeper:true,rides:true}); });
  }
  const at=new THREE.Vector3();
  function carry(s) {
    s.mesh.updateMatrix();
    for(const w of s.riders) { at.set(w.seat.x,w.seat.y,w.seat.z).applyMatrix4(s.mesh.matrix);w.still[0]=at.x;w.still[1]=at.z;w.still[2]=w.ry=s.mesh.rotation.y-Math.PI/2;w.top=at.y; }
    people.riders.push(...s.riders);
  }

  function place(s,dt) {
    const {S,mesh:m}=s, t=U.uTime.value, small=S.length<16?1:S.length<40?.45:.12, move=Math.min(1,s.v/4);
    const swell=small*(s.docked?.35:1)*Math.min(1,.35+U.uSwell.value);
    m.position.set(s.x,SEA_Y+Math.sin(t*.9+s.k*2)*.09*swell,s.z);
    m.rotation.set(Math.sin(t*.8+s.l.n)*.022*swell,s.ry,Math.sin(t*.63+1)*.014*swell-(S.length<30?.02*move*s.ahead:0));
    // The gangway slides out at the quay, and the bow of a Gozo ship opens
    const want=s.docked && s.left>3.5?1:0;
    s.open+=clamp(want-s.open,-dt/3,dt/3);
    const quay=s.docked?s.landY-m.position.y:0;
    for(const [plank,d] of s.planks) {
      const mine=s.gate===d, k=mine?smooth(0,1,s.open):0, {long,y}=S.gate, flat=mine && s.docked?-Math.asin(clamp((quay-y)/long,-.9,.9)):0;
      plank.visible=k>.02;
      plank.scale.x=Math.max(.02,k);
      // turns about its foot on the ship: +z lifts the end that points to -x down
      plank.rotation.z=-flat*k;
    }
    for(const [h,d] of s.bows) h.rotation.z=-(s.gate===d?smooth(0,1,s.open):0)*1.48;
    const W=s.wake, end=s.ahead;
    W.visible=s.v>.6;
    if(W.visible) { W.material.uniforms.force.value=Math.min(1,s.v/6);W.position.set(end*(S.length*.42+S.length*1.3),.14,0);W.rotation.set(-Math.PI/2,0,end>0?0:Math.PI); }
  }

  // ---------- on board ----------
  // The gangway belongs to the floors while it is down
  function floor(s,x,z,y) {
    const S=s.S, {x:gx,y:gy,long,wide}=S.gate, d=s.gate, lx=x*d;   // measured from the bow that is open
    const f=maltaShips.floorAt(S,x,z,y);
    if(f!==null) return f;
    if(s.open>.9 && Math.abs(z)<wide/2-.1 && lx<gx+.6 && lx>gx-long-.5) return lerp(gy,s.landY-s.mesh.position.y,clamp((gx-lx)/long,0,1));
    return null;
  }
  const carrier=s=>s.carrier||={
    kind:"ship",get mesh() { return s.mesh; },seats:s.S.seats,box:null,far:s.S.far,top:s.S.top,pace:2.1,
    walk:(x,z,y)=>floor(s,x,z,y),
    blocks:(x,y,z)=>maltaShips.inWall(s.S,x,y,z),
    taken:q=>s.riders.some(w=>w.seat===q),
    motor:()=>SFX.motor("ship",s.v/s.l.speed),
    shake:()=>0,
    actText:()=>s.docked && s.open>.9?"Get off":"",
    act() { if(s.docked && s.open>.9) off(s); },
    moved(me) { const {x,long}=s.S.gate;if(s.open>.9 && me.x*s.gate<x-long-.25) off(s,true); },
    left() { mine=null;strip.hidden=true;s.hold=0; },
  };
  let mine=null, jumping=false;
  const strip=$("trip"), make=(tag,props={},...kids)=>{ const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e; };
  function on(s,x,z,y,ry) {
    detail(s);carry(s);
    mine=s;
    aboard.board(carrier(s),x,z,y);
    if(ry!==undefined) { aboard.me.a=ry;view.az=s.mesh.rotation.y+ry+Math.PI; }
    // It doesn't wait much longer for him
    if(s.docked && s.left>9) s.l.shift+=s.left-9;
    window.VISITS?.did("ferry-"+s.l.id);
    strip.replaceChildren(make("span",{},make("strong"),make("small",{textContent:s.l.name})),make("button",{type:"button",className:"key",textContent:"Skip ahead",onclick:()=>skip(s)}));
    strip.dataset.t="";strip.hidden=false;
  }
  const first=s=>{ const d=s.gate, {x,y}=s.S.gate;return s.S.kind==="gozo"?[d*-20,7.7,8.8,Math.PI/2*-1]:[(x+1.1)*d,0,y,Math.PI/2]; };
  function embark(s) { const [x,z,y,a]=first(s);on(s,x,z,y,a);camera(0,true); }
  function off(s,walks) {
    // A few steps away from the ship, where nothing stands, so that the view behind him is free
    const p=s.docked, [dx,dz]=dirOf(p), ground=groundH(p.land[0]+dx,p.land[1]+dz);
    const far=[7,5.5,4,2.5].find(d=>{ const q={x:p.land[0]+dx*d,z:p.land[1]+dz*d},y=groundH(q.x,q.z),{x,z}=q;
      if(Math.abs(y-ground)>1 || blocked(x,y+.81,z)) return false;
      pushOut(q,y,.4);return Math.hypot(q.x-x,q.z-z)<.01; }) || 1.2;
    const x=walks?RIG.position.x:p.land[0]+dx*far, z=walks?RIG.position.z:p.land[1]+dz*far, ry=walks?rotY:Math.atan2(dx,dz);
    aboard.leave(x,Math.max(groundH(x,z),floorAt(x,z,8)??-9)+.7,z,ry);
    if(!walks) { view.az=ry+Math.PI;camera(0,true); }
  }
  const fade=async f=>{ const e=$("fade");e.classList.add("on");await new Promise(r=>setTimeout(r,320));f();await new Promise(r=>setTimeout(r,120));e.classList.remove("on"); };
  // To the last minute of the crossing
  async function skip(s) {
    if(jumping || busy || mine!==s) return;
    if(s.docked) s.l.shift+=s.left+.5;
    update(s);
    const to=s.docked?null:s.to, me={...aboard.me}, seat=aboard.seat, turn=view.az-s.mesh.rotation.y;
    if(!to) return;
    jumping=true;
    try {
      if(s.left>24) {
        await journeys.visit(to.name,to.land[0],to.land[1]);
        s.l.shift+=Math.max(0,s.left-19);update(s);
        if(!s.mesh) build(s);
        place(s,0);on(s,me.x,me.z,me.y);
        if(seat) aboard.sit(seat);
        Object.assign(aboard.me,me);view.az=s.mesh.rotation.y+turn;camera(0,true);
      }
    } finally { jumping=false; }
  }

  // ---------- at the pier ----------
  const spotOf={x:0,z:0,r:3.4,first:true,label:"Take the ferry",when:()=>!!spotOf.pier && !DRIVE.now,run:()=>spotOf.ship?embark(spotOf.ship):choose(spotOf.pier)};
  const servedBy=p=>lines.filter(l=>l.a===p || l.b===p);
  function wait(l,k,p,t) { plan(l);const c=((t+l.shift+l.round*k/l.ships)%l.round+l.round)%l.round, due=p===l.a?0:l.sail+l.stay;return ((due-c)%l.round+l.round)%l.round; }
  function choose(p) {
    const all=servedBy(p), sheet=$("lines");
    const rows=all.map(l=>{ const to=l.a===p?l.b:l.a;
      return make("li",{},make("button",{type:"button",onclick() { sheet.close();call(l,p); }},make("span",{},make("strong",{textContent:to.name}),make("small",{textContent:l.name+", "+Math.round(plan(l).sail/60)+" min"})))); });
    sheet.replaceChildren(make("div",{className:"maphead"},make("h2",{id:"linesTitle",textContent:p.name}),make("button",{type:"button",className:"key",textContent:"Close",onclick:()=>sheet.close()})),make("p",{textContent:"Pick a ferry. It comes at once."}),make("ul",{},...rows));
    held.clear();sheet.showModal();
  }
  function call(l,p) {
    l.called=now();
    const t=now(), ks=Array.from({length:l.ships},(_,k)=>k), k=ks.reduce((a,b)=>wait(l,a,p,t)<wait(l,b,p,t)?a:b), w=wait(l,k,p,t);
    say2("The ferry is coming in.");
    SFX.horn?.();
    if(w>16) fade(()=>{ l.shift+=w-13;step(0); });
  }

  // ---------- every frame ----------
  function update(s) { where(s.l,s.k,now(),s);if(s.docked) s.landY=s.docked.y??=Math.max(groundH(...s.docked.land),floorAt(...s.docked.land,8)??-9); return s; }
  function fleet(l) {
    plan(l);
    for(let k=l.fleet.length;k<l.ships;k++) { const s={l,k,S:maltaShips.ship(l.ship),open:0,riders:[],x:0,z:0,ry:0,v:0,gate:1,ahead:-1};l.fleet.push(s);SHIPS.push(s); }
  }
  let timer=0, asleep=true;
  function step(dt) {
    const p=RIG.position;
    if(p.x<8000 || !ready) { if(!asleep) { asleep=true;for(const s of SHIPS) if(s.mesh) dispose(s);spotOf.pier=null; } return; }
    asleep=false;
    if((timer-=dt)<=0) {
      timer=.5;
      // The ways of a line are worked out when somebody comes within a few kilometres of it
      for(const l of lines) if(!l.fleet.length && [l.a,l.b,...l.way.map(q=>({at:q}))].some(q=>Math.hypot(q.at[0]-p.x,q.at[1]-p.z)<SIGHT+1200)) fleet(l);
      let pier=null,least=LOW?11:10;
      if(!flying && !swimming) for(const q of Object.values(PIERS)) { const d=Math.hypot(q.land[0]-p.x,q.land[1]-p.z);if(d<least) { least=d;pier=q; } }
      spotOf.pier=pier;
      for(const l of lines) if(l.shift && mine?.l!==l && !(now()-l.led<5) && l.fleet.every(s=>Math.hypot(s.x-p.x,s.z-p.z)>1500)) l.shift=0;
    }
    spotOf.ship=null;
    for(const s of SHIPS) {
      const was=s.docked;
      update(s);
      const d=Math.hypot(s.x-p.x,s.z-p.z)-s.S.length*.4;
      if(d>SIGHT) { if(s.mesh && mine!==s) dispose(s);continue; }
      if(!s.mesh) { build(s);s.open=s.docked && s.left>4?1:0; }
      place(s,dt);
      const close=d<CLOSE || mine===s;
      if(close) detail(s);
      s.near.visible=close;s.far.visible=!close;
      if(d<(LOW?30:60) || mine===s) { if(!s.riders.length) people_(s);carry(s); } else if(s.riders.length) s.riders=[];
      if(was && !s.docked && d<160 && s.S.length>20) SFX.horn?.();
      if(s.docked && s.docked===spotOf.pier && s.open>.9 && s.left>3) { spotOf.ship=s;spotOf.label="Board: "+(s.home?s.l.b:s.l.a).name; }
      // Whoever walks up the gangway, or lands on a deck, is a passenger
      if(!DRIVE.now && !busy && !jumping && d<8 && !swimming) boardIfOnDeck(s,p);
      if(mine===s) tell_(s);
    }
    if(!spotOf.ship) spotOf.label="Take the ferry";
    if(spotOf.pier) { spotOf.x=p.x;spotOf.z=p.z; }
  }
  const local=new THREE.Vector3();
  function boardIfOnDeck(s,p) {
    s.mesh.updateMatrix();
    local.copy(p).applyMatrix4(back.copy(s.mesh.matrix).invert());
    const f=floor(s,local.x,local.z,local.y+.2);
    if(f===null || local.y>f+.5 || local.y<f-.7) return;
    const g=s.S.gate;
    if(local.x*s.gate<g.x-g.long+.35) return;   // still on the quay
    const a=rotY;
    on(s,local.x,local.z,f);aboard.me.a=a-s.mesh.rotation.y;
  }
  const back=new THREE.Matrix4();
  function tell_(s) {
    const m=Math.ceil(s.left/60), text=s.docked?(s.open>.9?"Now: ":"Leaving ")+s.docked.name:"Next: "+s.to.name+(s.left<50?"":", "+m+" min");
    if(strip.dataset.t===text) return;
    strip.dataset.t=text;strip.querySelector("strong").textContent=text;
  }
  // ---------- with other players ----------
  // Whoever calls a ferry or skips ahead has a timetable of their own. The others nearby take it over: {at, since, who},
  // where `at` is the number of the line, and behind the point how far its round is.
  const lineOf=sail=>lines[Math.floor(sail.at)-1];
  const shiftOf=(l,sail)=>(((sail.at%1)*l.round-sail.since)%l.round+l.round)%l.round;
  function follow(sail) {
    const l=lineOf(sail), t=now();
    if(!l?.fleet.length || mine?.l===l || jumping || t-l.called<60 || t-l.led<5 && l.leader!==sail.who) return;
    l.leader=sail.who;l.led=t;
    const to=shiftOf(l,sail), d=Math.abs(to-(l.shift%l.round+l.round)%l.round);
    if(Math.min(d,l.round-d)>1.5) l.shift=to;
  }
  // Goes aboard the ship of another player
  async function join(o) {
    const l=lineOf(o.sail), near=q=>Math.hypot(q.at[0]-o.at.x,q.at[1]-o.at.z), pier=near(l.a)<near(l.b)?l.a:l.b;
    if(mine) aboard.leave(pier.land[0],9,pier.land[1],0);
    await journeys.visit(o.name,pier.land[0],pier.land[1]);
    if(!o.sail || Math.hypot(RIG.position.x-pier.land[0],RIG.position.z-pier.land[1])>200) return;
    fleet(l);l.shift=shiftOf(l,o.sail);
    const s=l.fleet.map(update).reduce((a,b)=>Math.hypot(a.x-o.at.x,a.z-o.at.z)<Math.hypot(b.x-o.at.x,b.z-o.at.z)?a:b);
    if(!s.mesh) build(s);
    place(s,0);embark(s);
  }
  // The height of the deck under somebody else who is on a ferry, or nothing when no ship of mine is there
  const under=new THREE.Vector3();
  function deck(p) {
    for(const s of SHIPS) if(s.mesh && Math.hypot(p.x-s.x,p.z-s.z)<s.S.length*.6) {
      s.mesh.worldToLocal(under.copy(p));
      const f=maltaShips.floorAt(s.S,under.x,under.z,under.y+.3);
      if(f!==null && Math.abs(f-under.y)<.9) return s.mesh.position.y+f;
    }
  }
  ON.before.push(step);
  ON.setup.push(()=>HOT.push(spotOf));
  return {PIERS,lines,ships:SHIPS,plan,where,call,embark,off,skip,choose,deck,follow,join,
    get sail() { const l=mine?.l;return l?+(l.n+1+Math.min(.99999,((now()+l.shift)%l.round+l.round)%l.round/l.round)).toFixed(5):0; },get mine() { return mine; }};
})();
