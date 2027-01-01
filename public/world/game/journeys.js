// Home keeps the original mission map and save position. The two regions
// share movement and streaming with it, and can also be opened by URL.
"use strict";
const journeys = (() => {
  const naples = {x0:1000,z0:-2000,w:4000,d:4000};
  const bounds = x => x>8000 ? malta.bounds : x>700 ? naples : BOUND;
  const localStops = [
    ["beggars","Beggars Inn",14.4914148,35.9229977,"Triq Schreiber · Paceville. Meet Glenn and Keith inside, by the bar."],
    ["swieqi","Swieqi",14.4834623,35.9197982,"Triq is-Swieqi · Follow the garden walls and apartment terraces towards Paceville."],
    ["sliema","Sliema",14.5052,35.9087,"The seafront across the harbour from Valletta."],
    ["bugibba","Buġibba",14.4147,35.952,"Walk the promenade around St Paul’s Bay."],
    ["cominotto","Cominotto",14.32,36.0135,"A small island across the lagoon.",true],
    ["paul","St Paul’s Islands",14.4031,35.9656,"Rocky islets off the north coast.",true],
    ["filfla","Filfla",14.41,35.7874,"A virtual visit to the protected islet south of Malta.",true],
    ["filflett","Filflett",14.40736,35.78647,"A small outcrop just southwest of Filfla.",true],
    ["halfa","Ġebla tal-Ħalfa",14.3315,36.0293,"An offshore rock on the southeast coast of Gozo.",true],
    ["fungus","Fungus Rock",14.1887,36.0476,"A limestone stack in Dwejra Bay.",true],
  ].map(([id,name,lon,lat,about,wild])=>{
    const [x,z]=malta.project(lon,lat);
    return {id,name,x,z,about,wild};
  });
  const nearbyStops=[
    ["steps","Santa Rita Steps",40519.26,19485.21,40578,19526,.047],
    ["baystreet","Bay Street",40502.8,19493.6,40487,19482,-.37],
    ["piazza","Paceville Piazza",40630,19579,40590,19539,-.089],
    ["havana","Havana",40588,19537,40585,19543,-.24],
    ["footloose","Footloose",40602,19550,40597,19555,-.22]
  ].map(([id,name,x,z,tx,tz,el])=>({id,name,x,z,tx,tz,el,local:true,about:"Paceville · Set a walking waypoint or travel here."}));
  const arterialStops=[
    {id:"msida",name:"Triq Mikiel Anton Vassalli · Msida",x:40511.45,z:22592,tx:40516,tz:22557,about:"Follow the cutting north past the palm-lined median."},
    {id:"lija",name:"Triq Il-Mosta · Lija",x:36889,z:21649.92,tx:36932,tz:21659,about:"Follow the tree-lined road towards the cemetery."}
  ];
  const stops=[...maltaGuide,...nearbyStops,...arterialStops,...localStops];
  const italy = vesuvio.places.map((p,i)=>({...p,id:["pompei","via","anfiteatro","vesuvio","somma"][i]}));
  const map=$("map"), sheet=$("atlasMap"), pins=$("atlasPins"), list=$("atlasStops"), depart=$("depart");
  const areas=tag("select","atlasAreas");
  areas.setAttribute("aria-label","Filter Maltese destinations by area");
  for(const [value,title] of [["","All destinations"],["guide","50 highlights"],["paceville","Around Paceville"],
      ...Array.from(new Set(maltaGuide.map(p=>p.area)),area=>[area,area]),["other","Other stops"]])
    areas.add(new Option(title,value));
  const streets=tag("select","atlasAreas");
  streets.setAttribute("aria-label","Travel by street in St Julian’s, Swieqi or Valletta");
  streets.hidden=true;
  list.before(areas,streets);
  function showStreets() {
    streets.hidden=region!==1 || !maltaDistricts.streets.length;
    if(streets.hidden || streets.options.length) return;
    streets.add(new Option("Find a street…",""));
    let group;
    for(const p of maltaDistricts.streets) {
      if(group?.label!==p.town) {
        group=document.createElement("optgroup");
        group.label=p.town;
        streets.append(group);
      }
      group.append(new Option(p.name,p.id));
    }
  }
  streets.onchange=async()=>{
    const p=maltaDistricts.streets.find(p=>p.id===streets.value);
    if(!p || region!==1) return;
    try { await malta.load(); }
    catch { $("atlasStory").textContent="Street map unavailable. Try again."; streets.value=""; return; }
    if(streets.value!==p.id || region!==1) return;
    areas.value="";
    zoom=zoomScale.length-1;
    choose(p);
  };
  function filterArea() {
    const value=areas.value;
    for(const el of [...list.children,...pins.children]) if(el.place?.id && el.dataset.stop) {
      const p=el.place;
      const show=!value || (value==="guide" ? !!p.area :
        value==="paceville" ? p.local || ["beggars","paceville","mercury","georges"].includes(p.id) :
        value==="other" ? !p.area && !p.local : p.area===value);
      el.hidden=!show || (el.parentElement===pins && !onMap(p));
    }
    list.scrollTop=0;
  }
  areas.onchange=()=>{
    filterArea();
    const first=[...list.children].find(el=>!el.hidden);
    if(first) choose(first.place);
  };
  let region=0, chosen, coasts, highways, italyBuilt=false, loading=false;
  const home = () => RIG.position.x<700;
  function button(label,click) {
    const el=tag("button","key",label); el.type="button"; el.onclick=click; return el;
  }
  const tabs = ["Emma’s island","Malta","Pompei & Vesuvio"].map((label,i)=>{
    const b=button(label,()=>selectRegion(i)); $("regions").append(b); return b;
  });
  const zoomScale=[1,4,16,64,128,256];
  let zoom=0, viewport;
  const panelBounds = () => region===1 ? viewport : naples;
  const tools=tag("div","atlasZoom");
  $("atlasSheet").append(tools);
  const minus=button("−",()=>magnify(-1)), plus=button("+",()=>magnify(1));
  minus.setAttribute("aria-label","Zoom out"); plus.setAttribute("aria-label","Zoom in on selection");
  const walk=button("Set waypoint",()=>{
    // Snap arbitrary pins to an accessible landing just as travel does.
    let target=chosen;
    if(chosen.wild || chosen.id==="malta") {
      try {
        const [x,z]=malta.landing(chosen.x,chosen.z,false);
        target={...chosen,x,z};
      } catch {
        $("atlasStory").textContent="Choose a point closer to land.";
        return;
      }
    }
    localMap.setMarker(target);
    map.close();
    tell("Follow the pink marker to "+chosen.name);
  });
  const clear=button("Clear waypoint",()=>{
    localMap.setMarker(null);clear.hidden=true;
  });
  const actions=tag("div","walkActions");
  actions.append(walk,clear);depart.after(actions);
  const locate=button("Locate",()=>{
    const {x,z}=RIG.position;
    zoom=4;
    choose({id:"malta",name:"My location",x,z,wild:true,
      about:"Tap a street to zoom and drop a pin. The arrow on the small map follows your view."});
  });
  tools.append(locate,minus,plus);
  $("miniMap").onclick=()=>{
    openMap();
    if(!map.open || region!==1) return;
    areas.value=Math.hypot(RIG.position.x-40578,RIG.position.z-19527)<310?"paceville":"";
    locate.click();
  };
  function center(p) {
    const b=malta.bounds, w=b.w/zoomScale[zoom], d=b.d/zoomScale[zoom];
    viewport={x0:clamp(p.x-w/2,b.x0,b.x0+b.w-w),z0:clamp(p.z-d/2,b.z0,b.z0+b.d-d),w,d};
    minus.disabled=!zoom; plus.disabled=zoom===zoomScale.length-1;
    for (const el of [...pins.children]) pin(el,el.place);
    filterArea(); draw();
  }
  async function magnify(step) {
    const n=clamp(zoom+step,0,zoomScale.length-1);
    if (n>=2 && step>0) {
      plus.disabled=true;
      try { await malta.load(); }
      catch { $("atlasStory").textContent="Street map unavailable. Try again."; plus.disabled=false; return; }
      if (region!==1 || zoom!==n-1) return;
    }
    zoom=n; center(chosen);
  }
  function onMap(p) {
    const b=panelBounds();
    return p.x>=b.x0 && p.z>=b.z0 && p.x<=b.x0+b.w && p.z<=b.z0+b.d;
  }
  function pin(el,p) {
    const b=panelBounds();
    el.place=p;
    el.hidden=p.x<b.x0 || p.z<b.z0 || p.x>b.x0+b.w || p.z>b.z0+b.d;
    el.style.left=(p.x-b.x0)*100/b.w+"%";
    el.style.top=(p.z-b.z0)*100/b.d+"%";
    pins.append(el);
  }
  function choose(p) {
    chosen=p;
    streets.value=p.town?p.id:"";
    actions.hidden=region!==1 || RIG.position.x<8000;
    walk.hidden=Math.hypot(p.x-RIG.position.x,p.z-RIG.position.z)<4;
    clear.hidden=!localMap.marker;
    if(walk.hidden && clear.hidden) actions.hidden=true;
    depart.hidden=region===1 && p.name==="My location";
    if(region===1 && zoom) center(p);
    $("atlasName").textContent=p.name;
    $("atlasStory").textContent=p.about;
    depart.textContent="Travel to "+p.name;
    for(const b of [...pins.children,...list.children]) if(b.dataset.stop)
      b.setAttribute("aria-pressed",String(b.dataset.stop===p.id));
    pins.querySelector(".crosshair")?.remove();
    pin(tag("i","crosshair"),p);
  }
  function draw() {
    const g=sheet.getContext("2d"), b=panelBounds(), w=sheet.width, h=sheet.height;
    g.fillStyle="#347e90"; g.fillRect(0,0,w,h);
    if(region===1 && zoom>=3) {
      localMap.paint(g,b.x0+b.w/2,b.z0+b.d/2,b.w,b.d,false);
    } else if (region===1) {
      const X=x=>(x-b.x0)*w/b.w, Z=z=>(z-b.z0)*h/b.d;
      for (const ring of coasts||[]) {
        g.beginPath();
        for(const [x,z] of ring) g.lineTo(X(x),Z(z));
        g.closePath(); g.strokeStyle="#60b9bb"; g.lineWidth=13; g.stroke();
        g.strokeStyle="#f4e8b8"; g.lineWidth=5; g.stroke();
        g.fillStyle="#bacb86"; g.fill();
      }
      g.lineWidth=2; g.strokeStyle="#f7ecc1"; g.beginPath();
      for (const road of highways||[]) {
        g.moveTo(X(road[0][0]),Z(road[0][1]));
        for(const [x,z] of road) g.lineTo(X(x),Z(z));
      }
      g.stroke();
      g.fillStyle="#faf7da"; g.font="bold 33px sans-serif";
      if (!zoom) {
        g.fillText("GOZO",120,52); g.fillText("COMINO",415,176); g.fillText("MALTA",260,520);
      }
      if (zoom>=2) {
        const features=malta.nearby(b.x0+b.w/2,b.z0+b.d/2,b.w/2);
        g.fillStyle="#ba875e"; g.strokeStyle="#fff9db";
        for(const f of features) {
          if (f.type>100) continue;
          g.beginPath();
          for (const [x,z] of f.pts) g.lineTo(X(x),Z(z));
          if (f.type===100) { g.lineWidth=Math.max(1,w*f.val/b.w); g.stroke(); }
          else g.fill();
        }
      }
    } else {
      for (let j=0;j<h;j+=5) for(let i=0;i<w;i+=5) {
        const x=b.x0+i*b.w/w,z=b.z0+j*b.d/h,y=vesuvio.height(x,z);
        if (y>0) {
          const k=clamp(.98+(vesuvio.height(x+15,z+15)-y)*.025,.55,1.28);
          g.fillStyle="rgb("+vesuvio.color(x,z,y).map(v=>v*k).join(",")+")";
          g.fillRect(i,j,5,5);
        }
      }
    }
    g.fillStyle="white"; g.font="bold 27px sans-serif"; g.fillText("↑ N",w-75,50);
    const metres=region===1?[5000,1000,250,50,25,10][zoom]:500;
    g.fillStyle="#173c49ca";g.fillRect(20,h-91,165,65);
    g.fillStyle="#fff";g.fillRect(34,h-46,metres*w/b.w,5);
    g.fillText(metres>=1000?metres/1000+" km":metres+" m",34,h-60);
  }
  function selectRegion(n,layer) {
    areas.hidden=n!==1; areas.value="";
    region=n; zoom=0; viewport=malta.bounds;
    showStreets();
    if(n===1 && streets.hidden) malta.loadDistricts().then(showStreets);
    locate.hidden=RIG.position.x<=8000; tools.hidden=n!==1; minus.disabled=true; plus.disabled=false;
    map.classList.toggle("abroad",!!n);
    $("atlasPanel").hidden=!n;
    tabs.forEach((b,i)=>b.setAttribute("aria-pressed",String(i===n)));
    if (!n) {
      if (!home()) {
        map.classList.add("abroad");
        $("atlasPanel").hidden=false;
        $("atlasSheet").hidden=true;
        $("atlasStops").replaceChildren();
        $("atlasCredits").textContent="";
        choose({id:"hills",name:"Emma’s island",about:"Return to the village to continue the festa and your missions.",x:0,z:0});
        return;
      }
      islandGuide.show(false,layer);
      return;
    }
    $("atlasSheet").hidden=false;
    pins.replaceChildren(); list.replaceChildren();
    const choices=region===1?stops:italy;
    for (const p of choices) {
      const el=button(p.name,()=>choose(p)); el.dataset.stop=p.id; el.place=p; list.append(el);
      const dot=button("",()=>choose(p)); dot.title=p.name; dot.setAttribute("aria-label",p.name);
      dot.dataset.stop=p.id; pin(dot,p);
    }
    if (bounds(RIG.position.x)===panelBounds()) pin(tag("i","traveller"),RIG.position);
    mates();
    const credits=$("atlasCredits");
    credits.innerHTML=n===1 ?
      '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>' +
      ' · Microsoft · Mapzen / USGS · <a href="/world/malta/credits.txt" target="_blank" rel="noopener">Data & licences</a>' :
      "Pompei and the Somma–Vesuvius massif · compressed scale";
    draw();
    if (n===1 && !coasts) Promise.all(["coasts","routes"].map(file=>
      fetch("/world/malta/"+file+".json").then(r=>r.json()))).then(([rings,roads])=>{
      coasts=rings; highways=roads; if (region===1) draw();
    }).catch(()=>{ if (region===1) $("atlasStory").textContent="Map preview unavailable. Choose a destination below."; });
    const current=choices.find(p=>p.id===here?.id);
    choose(current||choices[0]);
    list.scrollTop=0; map.scrollTop=0;
  }
  // The other players on whichever map is open, brought up to date while it stays open
  function mates() {
    map.querySelectorAll(".mate-dot").forEach(dot=>dot.remove());
    const named=[];
    for (const o of together.list) {
      if (bounds(o.at.x)!==[BOUND,malta.bounds,naples][region]) continue;
      const dot=tag("i",region?"traveller mate-dot":"mate-dot"), name=tag("b","",o.name);
      dot.style.background=together.shirt(o);
      if (region) pin(dot,{x:o.at.x,z:o.at.z});
      else if (home()) $("pins").append(putPin(dot,o.at.x,o.at.z));
      if (dot.hidden) continue;
      // people close together share the space for one name
      const at=[parseFloat(dot.style.left),parseFloat(dot.style.top)];
      if (named.every(([x,y])=>Math.abs(x-at[0])>18 || Math.abs(y-at[1])>6)) { named.push(at); dot.append(name); }
    }
  }
  const near=(x,z)=>x>700
    ? (x>8000?stops:italy).reduce((a,b)=>Math.hypot(b.x-x,b.z-z)<Math.hypot(a.x-x,a.z-z)?b:a).name
    : "Emma’s island";
  // The id of the stop somebody is at, or the part of the world
  const stop=(x,z)=>{
    if (x<=700) return PLACES.find(p=>rectDist(x,z,p)<=0)?.id || "island";
    const p=(x>8000?stops:italy).reduce((a,b)=>Math.hypot(b.x-x,b.z-z)<Math.hypot(a.x-x,a.z-z)?b:a);
    return Math.hypot(p.x-x,p.z-z)<350 ? p.id : x>8000 ? "malta-elsewhere" : "naples-elsewhere";
  };
  sheet.onclick=e=>{
    if (region!==1 || loading) return;
    const b=panelBounds(), rect=sheet.getBoundingClientRect();
    const x=b.x0+(e.clientX-rect.left)*b.w/rect.width,z=b.z0+(e.clientY-rect.top)*b.d/rect.height;
    if(zoom>=3 && zoom<zoomScale.length-1) zoom++;
    choose({id:"malta",name:"Map pin",x,z,wild:true,about:"Find open ground within 125 m of this point."});
  };
  function arrivalHeading(p,at) {
    // A portrait screen crops off the left half of the mall when aimed
    // between the two towers. Bias it towards the lettering on that side.
    const angle=Math.atan2(p.tx-at[0],p.tz-at[1]);
    return p.id==="baystreet" && innerWidth<innerHeight ? angle+.34 : angle;
  }
  async function resolve(p) {
    let at=[p.x,p.z,p.yaw];
    if (p.x>8000) {
      await malta.open(p.x,p.z);
      const arrivals = {
        beggars:malta.beggars,
        ursula:[p.x,p.z,-.9076], valletta:[p.x,p.z,2.233], swieqi:[p.x+10.3,p.z-14.4,2.269]
      };
      at=arrivals[p.id] || malta.landing(p.x,p.z,!p.wild && !p.area && !p.local);
      if(p.area || p.local || p.town || arterialStops.includes(p)) at[2]=arrivalHeading(p,at);
    } else if (!italyBuilt) {
      vesuvio.build(); italyBuilt=true; ATLAS.tex.needsUpdate=true;
    }
    const id=p.id==="malta" ? "malta/"+Math.round(at[0])+"/"+Math.round(at[1]) : p.id;
    return {...p,id,at,line:p.about,fact:{title:"Explore",chips:["Fly","Open Map to travel"]}};
  }
  depart.onclick=async()=>{
    if (loading || busy) return;
    loading=true; depart.disabled=true; depart.textContent="Loading…";
    const destination=chosen;
    try {
      if (destination.id==="hills") return await travel(PLACES[0]);
      const place=await resolve(destination);
      if (map.open && chosen===destination && region) await travel(place);
    } catch(e) {
      $("atlasStory").textContent=e.message==="No land at this point" ? "Choose a point closer to land." :
        "Couldn’t load this region. Check your connection and try again.";
      console.warn("Regional travel",e);
    } finally {
      loading=false; depart.disabled=false; depart.textContent="Travel to "+chosen.name;
    }
  };
  async function initial(fallback) {
    // A fresh link may name a destination. Reloading a URL written by
    // arrive() restarts in Paceville, independent of the saved home position.
    const raw=location.hash.slice(1);
    const hash=!raw || history.state?.worldStop===raw ? "paceville" : raw;
    let p=hash==="malta"?stops.find(p=>p.id==="valletta"):[...stops,...italy].find(d=>d.id===hash);
    const pin=/^malta\/(\d{5})\/(\d{4,5})$/.exec(hash);
    if(pin) {
      const x=Number(pin[1]), z=Number(pin[2]), b=malta.bounds;
      if(x>=b.x0 && x<=b.x0+b.w && z>=b.z0 && z<=b.z0+b.d)
        p={id:"malta",name:"Map pin",x,z,wild:true,about:"Explore the Maltese Islands."};
    }
    try {
      if(/^street-[a-z]+-\d+$/.test(hash)) {
        await malta.load();
        p=maltaDistricts.streets.find(d=>d.id===hash);
      }
      return p ? await resolve(p) : fallback;
    }
    catch(e) { console.warn("Opening the home island",e); return fallback; }
  }
  function activate(P) {
    localMap.setMarker(null);
    const [x,z]=P.at;
    if (x>8000) {
      malta.update(x,z);
      // Check arbitrary pins again once the new tile's parking is indexed.
      const directed=P.area || P.local || P.town || arterialStops.some(s=>s.id===P.id);
      if (P.id.startsWith("malta/") || directed) {
        const next=malta.landing(x,z,false);
        if(directed) next[2]=arrivalHeading(P,next);
        P.at=next;
      }
    }
    else {
      malta.leave();
      U.uSplat.value=homeGround();
      U.uBox.value.set(BOUND.x0,BOUND.z0,BOUND.w,BOUND.d);
    }
    cam.far=x>8000?60000:x>700?5000:420; cam.updateProjectionMatrix();
    document.body.classList.toggle("exploring",x>700);
    horizon(x);
  }
  ON.step.push(()=>{
    const {x}=RIG.position;
    if(x>700) { ENERGY.now=ENERGY.max; horizon(x); }
  });
  let far;
  // A plain copy of the bay and the Somma skyline, beyond the working set of
  // detailed 20 m chunks. Malta has malta/far-city.js instead.
  function horizon(x) {
    const italy=x>700 && x<8000;
    if(!italy===!far) return;
    if(far) { scene.remove(far); far.geometry.dispose(); far=null; return; }
    const b=new Builder(), step=20, n=200;
    b.room((n+1)**2,n*n*6);
    for(let j=0;j<=n;j++) for(let i=0;i<=n;i++) {
      const u=1000+i*step, v=-2000+j*step, y=vesuvio.height(u,v);
      b.v(u,y<0?-.65:y-1,v,...(y<0?[48,126,156]:vesuvio.color(u,v,y)));
      if(i && j) { const a=j*(n+1)+i; b.t(a-n-2,a-1,a-n-1); b.t(a-n-1,a-1,a); }
    }
    far=new THREE.Mesh(b.geometry(),horizonMaterial); far.renderOrder=-5; scene.add(far);
  }
  const horizonMaterial=new THREE.ShaderMaterial({transparent:true,extensions:{derivatives:true},
    uniforms:{sun:U.uSun,haze:MAT_SIGN.uniforms.fogColor,limit:MAT_SIGN.uniforms.fogFar,day:U.uDay},
    vertexShader:`attribute vec4 col; varying vec3 color0, point0;
      void main(){ color0=col.rgb; point0=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
    fragmentShader:`uniform vec3 sun,haze; uniform float day,limit;
      varying vec3 color0, point0;
      void main() {
        float d=distance(point0,cameraPosition), a=smoothstep(.72*limit,limit,d);
        if(a<.01) discard;
        vec3 normal=normalize(cross(dFdx(point0),dFdy(point0)));
        vec3 c=color0*day*(.57+.56*max(0.,dot(normal,sun)));
        gl_FragColor=vec4(mix(c,haze,.32+.68*smoothstep(620.,3400.,d)),a);
      }`});
  // To somebody else in the world: the nearest open ground
  async function visit(name,x,z) {
    if(loading || busy) return;
    loading=true;
    try {
      const about="Say hello to "+name+".", id=x>8000?"malta":x>700?"via":"hills";
      let place=await resolve({id,name:"Near "+name,x,z,yaw:0,wild:true,about});
      if(x<=700) place={...PLACES.reduce((a,b)=>rectDist(x,z,b)<rectDist(x,z,a)?b:a),at:[x+1.1,z+1.1,Math.atan2(-1.1,-1.1)]};
      await travel(place);
    } finally { loading=false; }
  }
  // To one of the stops, without the map. Says whether the trip took place
  async function go(id) {
    if(loading || busy) return false;
    loading=true;
    try {
      await travel(await resolve(stops.find(p=>p.id===id)));
      return true;
    } finally { loading=false; }
  }
  return {bounds,activate,initial,visit,go,near,stop,mates,show:layer=>selectRegion(home()||layer?0:RIG.position.x>8000?1:2,layer),
    resize:()=>{if(!region && home()) islandGuide.show(true);}};
})();
