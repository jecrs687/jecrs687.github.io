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
    ["baystreet","Bay Street",40502.8,19493.6,40490.6,19480.3,-.37],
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
      const show=!value || (value==="guide" ? !!p.area : value==="paceville" ? p.local || ["beggars","paceville","mercury","georges"].includes(p.id) : value==="other" ? !p.area && !p.local : p.area===value);
      el.hidden=!show || (el.parentElement===pins && !onMap(p));
    }
    list.scrollTop=0;
  }
  areas.onchange=()=>{
    filterArea();
    const first=[...list.children].find(el=>!el.hidden);
    if(first) choose(first.place);
  };
  let region=0, chosen, coasts, highways, homeTexture, italyBuilt=false, loading=false;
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
    choose({id:"malta",name:"My location",x,z,wild:true,about:"Tap a street to zoom and drop a pin. The arrow on the small map follows your view."});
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
    const credits=$("atlasCredits");
    credits.innerHTML=n===1 ? '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a> · Microsoft · Mapzen / USGS · <a href="/world/malta/credits.txt" target="_blank" rel="noopener">Data & licences</a>' : "Pompei and the Somma–Vesuvius massif · compressed scale";
    draw();
    if (n===1 && !coasts) Promise.all(["coasts","routes"].map(file=>
      fetch("/world/malta/"+file+".json").then(r=>r.json()))).then(([rings,roads])=>{
      coasts=rings; highways=roads; if (region===1) draw();
    }).catch(()=>{ if (region===1) $("atlasStory").textContent="Map preview unavailable. Choose a destination below."; });
    const current=choices.find(p=>p.id===here?.id);
    choose(current||choices[0]);
    list.scrollTop=0; map.scrollTop=0;
  }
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
      await malta.load();
      const arrivals = {
        beggars:malta.beggars,
        ursula:[p.x,p.z,-.9076], valletta:[p.x,p.z,2.233], swieqi:[p.x,p.z,2.269]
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
      $("atlasStory").textContent=e.message==="No land at this point"?"Choose a point closer to land.":"Couldn’t load this region. Check your connection and try again.";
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
    homeTexture ||= U.uSplat.value;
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
      U.uSplat.value=homeTexture;
      U.uBox.value.set(BOUND.x0,BOUND.z0,BOUND.w,BOUND.d);
    }
    cam.far=x>700?5000:420; cam.updateProjectionMatrix();
    document.body.classList.toggle("exploring",x>700);
    horizon(x,z);
  }
  ON.step.push(()=>{
    const {x,z}=RIG.position;
    if(x>700) { ENERGY.now=ENERGY.max; horizon(x,z); }
  });
  let far, lastX=0,lastZ=0;
  // A low resolution terrain skirt keeps the opposite shore and the Somma
  // skyline visible beyond the working set of fully detailed 20 m chunks.
  function horizon(x,z) {
    if(x<700) { if(far) {scene.remove(far); far.geometry.dispose(); far.material.dispose(); far=null;} return; }
    if(far && far.visible && Math.hypot(lastX-x,lastZ-z)<160) return;
    lastX=x;lastZ=z;
    if(far) { scene.remove(far); far.geometry.dispose(); far.material.dispose(); }
    const mt=x>8000, b=new Builder(), step=mt?28:20, n=mt?136:200;
    // Grow the cell spacing gradually across bays. An abrupt 8 to 60 metre
    // transition turned the opposite headland into a row of triangular teeth.
    const grid=i=>{
      const u=i-n/2, q=Math.abs(u);
      const t=Math.max(0,(q-22)/(n/2-22));
      return Math.sign(u)*(q*7+(step-7)*n/2*t**4);
    };
    b.room((n+1)**2,n*n*6);
    for(let j=0;j<=n;j++) for(let i=0;i<=n;i++){
      const u=mt?x+grid(i):1000+i*step, v=mt?z+grid(j):-2000+j*step;
      const y=mt?malta.height(u,v):vesuvio.height(u,v);
      const patch=mt?noise(u*.037,v*.037):0;
      const c=mt?[159+32*patch,149+21*patch,99+13*patch]:vesuvio.color(u,v,y);
      // Keep submerged corners stone-coloured on land triangles. Blue
      // corners used to bleed across the visible face of a steep shore.
      b.v(u,y<0?-.65:y-1,v,...(!mt && y<0?[48,126,156]:c));
      if (i && j) { const a=j*(n+1)+i; b.t(a-n-2,a-1,a-n-1); b.t(a-n-1,a-1,a); }
    }
    if (mt) malta.skyline(b,x,z);
    const mat=new THREE.ShaderMaterial({transparent:true,extensions:{derivatives:true},
      uniforms:{sun:U.uSun,haze:MAT_SIGN.uniforms.fogColor,limit:MAT_SIGN.uniforms.fogFar,day:U.uDay,grain:U.uGrain,regionBox:U.uBox},
      vertexShader:`attribute vec4 col; varying vec3 color0, point0, hillside; varying float wall;
        void main(){ color0=col.rgb; wall=col.a; hillside=normal; point0=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
      fragmentShader:`uniform vec3 sun,haze; uniform vec4 regionBox; uniform float day,limit; uniform sampler2D grain;
        varying vec3 color0, point0, hillside; varying float wall;
        void main(){ float d=point0.x>8000.?distance(point0.xz,cameraPosition.xz):distance(point0,cameraPosition);
          float a=smoothstep(.72*limit,limit,d);
          if(abs(wall-40./255.)<.001 && point0.x>8000.) {
            vec2 edge=abs(point0.xz-regionBox.xy-.5*regionBox.zw);
            a*=smoothstep(.5*regionBox.z-17.,.5*regionBox.z+11.,max(edge.x,edge.y));
          }
          if (a<.01) discard;
          vec3 normal=normalize(cross(dFdx(point0),dFdy(point0)));
          bool land=point0.x>8000. && wall==0.;
          if(land) normal=normalize(hillside);
          vec3 c=color0*day*(.57+.56*max(0.,dot(normal,sun)));
          if(land) {
            float rock=1.-smoothstep(.48,.93,normal.y);
            // Reuse the grain texture at scrub and boulder scale. Project
            // uphill too, so patches don't stretch down vertical faces.
            vec2 p=point0.xz;
            vec3 weight=normal*normal;
            float scrub=dot(weight,vec3(texture2D(grain,point0.zy/845.).b,
                texture2D(grain,p/845.).b,texture2D(grain,point0.xy/845.).b));
            float chips=texture2D(grain,p/207.).b-.5;
            float fine=1.-smoothstep(.6,2.3,length(fwidth(p)));
            vec3 soil=mix(vec3(.55,.69,.57),vec3(1.08,.99,.97),smoothstep(.23,.67,scrub));
            c*=mix(soil,vec3(1.14,1.06,1.23),rock)*(1.+.29*chips*fine);
            c=mix(vec3(.18,.47,.57)*day,c,smoothstep(-.56,.12,point0.y));
          }
          // Keep the distant blocks legible through gaps between near buildings.
          if(wall>.0 && abs(normal.y)<.5 && d<480.) {
            float side=abs(normal.x)>.5 ? point0.z : point0.x;
            vec2 uv=vec2(side/3.18,point0.y/3.24);
            vec2 footprint=max(vec2(.012),fwidth(uv));
            vec2 inset=abs(fract(uv)-.5);
            vec2 pane=1.-smoothstep(vec2(.19,.26)-footprint,vec2(.19,.26)+footprint,inset);
            float band=smoothstep(.414,.49,inset.y);
            float fade=1.-smoothstep(135.,455.,d);
            c=mix(c,vec3(.109,.152,.185)*day,pane.x*pane.y*fade*.85);
            c*=1.-.24*band*fade;
          }
          gl_FragColor=vec4(mix(c,haze,.32+.68*smoothstep(620.,3400.,d)),a); }`});
    const geometry=b.geometry();
    if(mt) geometry.computeVertexNormals();
    else mat.defaultAttributeValues.normal=[0,1,0];
    far=new THREE.Mesh(geometry,mat); far.renderOrder=-5; scene.add(far);
  }
  return {bounds,activate,initial,show:layer=>selectRegion(home()||layer?0:RIG.position.x>8000?1:2,layer),
    resize:()=>{if(!region && home()) islandGuide.show(true);}};
})();
