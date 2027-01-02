// The bus service: which buses are on the road near Emma, their passengers and doors, the stops and the sheet with the
// lines, and the ride. The way a bus takes is in malta/traffic.js, its body in bus-body.js.
"use strict";
const maltaTransit=(()=>{
  const SIGHT=LOW?17:30, make=(tag,props={},...kids)=>{ const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e; };
  const buses=[], point=new THREE.Vector3();
  const doorOf=c=>c.length/2-1.12;   // the middle of the front door, metres ahead of the middle of the bus
  let timer=0, stop=null, serial=0, jumping=false;
  // The N lines only run after dark
  const runs=line=>line.number[0]!=="N" || U.uNight.value>.3;
  const label=({line})=>line.number+" to "+maltaLines.towards(line);

  // ---------- the fleet ----------
  function typeFor(line) {
    const n=parseInt(line.number.replace(/\D/g,""),10), dice=hash2(++serial,line.id);
    return maltaBuses.TYPES[/^3\d\d/.test(line.number) || n>200 && n<260 || dice<.1?"vectio":dice<.6?"kent":"amigo"];
  }
  function send(line,s,free) {
    const type=typeFor(line), c=maltaTraffic.enterBus(line,s,maltaBuses.shape(type),free);
    if(!c) return null;
    const fleet=({kent:800,amigo:200,vectio:600})[type.name]+Math.floor(hash2(serial,7)*99);
    Object.assign(c,{type,seed:serial,dress:maltaBuses.dress(c,line.number,maltaLines.towards(line),fleet),doors:0,dwell:0,riders:[],gone:()=>{ buses.splice(buses.indexOf(c),1);if(c.carries) DRIVE.leave(); }});
    buses.push(c);
    return c;
  }
  // Another bus somewhere on a line that passes here, out of sight
  function another(first) {
    const p=RIG.position, near=maltaLines.near(p.x,p.z,110).filter(h=>runs(h.line) && !buses.some(c=>c.route.line===h.line));
    for(let i=0;i<6 && near.length;i++) {
      const {line,at}=near[Math.floor(Math.random()*near.length)], s=at-150+Math.random()*(first?230:120);
      if(s<12 || s>line.length-60) continue;
      maltaLines.at(maltaLines.unroll(line),s,point);
      const d=Math.hypot(point.x-p.x,point.z-p.z);
      if(d<(first?24:45) || d>190 || !first && d<RF*.9 && maltaTraffic.inView(point.x,groundH(point.x,point.z),point.z)) continue;
      if(send(line,s)) return;
    }
  }
  // Does this bus stop there? For Emma always; otherwise when somebody seems to want to
  const wants=(c,call)=>call.halt ??= call.i>=c.route.line.calls.length-1 || call.i===c.due || hash2(c.seed+call.i*13,3)<(c.carries?.22:.5);
  // The speed a bus may have because of its next stop. Called by malta/traffic.js for every picture
  function stopFor(c,dt,brake) {
    const call=c.calls[0], gap=call?call.d-c.at-doorOf(c):99;
    if(c.dwell>0) {
      c.polite=.6;
      c.dwell-=dt;
      if(c.visit && maltaLife.dwell(c)) c.dwell=Math.max(c.dwell,1.3);
      // It waits for Emma when he asked for it
      if(c.due===call?.i && !c.carries && c.waits>0) { c.waits-=dt;c.dwell=Math.max(c.dwell,1); }
      if(c.dwell<=0) { c.calls.shift();c.due=c.due===call?.i?undefined:c.due;if(c.keep && !c.carries) c.keep=false;if(Math.hypot(RIG.position.x-c.x,RIG.position.z-c.z)<20) SFX.doors(); }
      return 0;
    }
    if(c.doors>0) return 0;
    if(!call) return 99;
    if(gap<-4) { c.calls.shift();return 99; }
    if(gap>45) return 99;
    if(!call.checked) {
      call.checked=true;
      maltaLife.busStop(c,call);
    }
    if(!wants(c,call)) return 99;
    if(gap>.3) return Math.max(.35,brake(gap-.2,1.5));
    if(c.v<.1) arrive(c,call);
    return 0;
  }
  function arrive(c,call) {
    c.dwell=6+2*hash2(c.seed,call.i);c.at_=call;
    if(Math.hypot(RIG.position.x-c.x,RIG.position.z-c.z)<25) SFX.doors();
    if(!c.carries) return;
    c.rung=false;
    if(call.i>=c.route.line.calls.length-1) { say2("Last stop: "+call.stop.name+".");c.dwell=60; }
  }
  // The point on the pavement in front of the door, and the way out
  function atDoor(c,out=1.05) {
    const u=doorOf(c), v=c.shape.half+out;
    return {x:c.x+c.dx*u+c.dz*v,z:c.z+c.dz*u-c.dx*v,ry:Math.atan2(c.dz,-c.dx)};
  }

  // ---------- people on board ----------
  function fill(c) {
    const seats=c.type.seats, n=LOW?3:4+Math.floor(hash2(c.seed,5)*5), t=c.type;
    const driver=maltaPeople.passenger(c.seed*31+7), set=[[driver,{x:t.front+1.6,y:maltaBuses.FLOOR+.48,z:-.82}]];
    driver.look[1]=lin("#dfe6ea");driver.look[2]=lin("#22303c");
    for(let i=0,k=0;i<n && k<40;k++) {
      const s=seats[1+Math.floor(hash2(c.seed+k,11)*(seats.length-1))];
      if(set.some(([,o])=>o===s)) continue;
      set.push([maltaPeople.passenger(c.seed*17+k*101),s]);i++;
    }
    c.riders=set.map(([w,s])=>{ delete w.words;delete w.lines;return Object.assign(w,{still:[0,0,0],seated:true,keeper:true,rides:true,seat:s,left:.16*(hash2(w.w,2)-.5)}); });
  }
  function carry(c) {
    c.mesh.updateMatrix();
    for(const w of c.riders) {
      point.set(w.seat.x,w.seat.y,w.seat.z).applyMatrix4(c.mesh.matrix);
      w.still[0]=point.x;w.still[1]=point.z;w.still[2]=c.ry;w.top=point.y;w.ry=c.ry;
    }
  }

  // ---------- the sheet with the lines ----------
  const sheet=$("lines"), strip=$("trip");
  const badge=n=>make("b",{className:"line",textContent:n});
  function row(number,title,small,onclick) {
    const text=make("span",{},make("strong",{textContent:title}),make("small",{textContent:small}));
    return make("li",{},make("button",{type:"button",onclick},...(number?[badge(number)]:[]),text));
  }
  function showSheet(title,note,rows) {
    sheet.replaceChildren(
      make("div",{className:"maphead"},make("h2",{id:"linesTitle",textContent:title}),make("button",{type:"button",className:"key",textContent:"Close",onclick:()=>sheet.close()})),
      ...(note?[make("p",{textContent:note})]:[]),make("ul",{},...rows));
    held.clear();
    sheet.showModal();sheet.scrollTop=0;
  }
  sheet.addEventListener("click",e=>{ if(e.target===sheet) sheet.close(); });
  const nameOf=s=>s.place && !s.name.includes(maltaLines.plain(s.place))?s.name+", "+maltaLines.plain(s.place):s.name;
  function board(s) {
    const list=maltaLines.departures(s).filter(d=>runs(d.line));
    showSheet(s.name,list.length?"Pick a bus. It comes at once.":"Buses end here.",list.map(d=>{
      const via=[...new Set(d.line.raw.filter((_,i)=>i%2===0 && i/2>d.i).map(i=>maltaLines.plain(maltaLines.stops[i].place||"")))].filter(v=>v && v!==maltaLines.towards(d.line));
      return row(d.line.number,maltaLines.towards(d.line),via.length?"via "+via.slice(0,3).join(", "):"direct",()=>{ sheet.close();order(s,d); });
    }));
  }
  // The bus that Emma picked: one that is on its way already, or a new one round the corner
  function order(s,{line,i}) {
    maltaLines.unroll(line);
    const call=line.calls[i];
    let c=buses.find(b=>b.route.line===line && b.route.next<=i && call.at-b.route.s<200 && !b.carries);
    if(!c) for(const back of [95,130,70,160,50]) {
      const from=call.at-back;
      if(from<25) { c=send(line,Math.max(0,call.at-9),true);break; }
      if((c=send(line,from))) break;
    }
    if(!c) c=send(line,Math.max(0,call.at-9),true);
    for(const b of buses) if(b!==c && b.keep) b.keep=false;
    c.keep=true;c.due=i;c.waits=40;
    for(const q of c.calls) if(q.i===i) q.halt=true;
    say2("The "+label({line})+" is coming.");
  }

  // ---------- the ride ----------
  function getOn(c) {
    const t=c.type, f=t.front, next=()=>c.calls.find(q=>q.d>c.at+doorOf(c)+1) || (c.route.line.calls[c.route.next]);
    c.carries=true;c.keep=true;c.due=undefined;c.dwell=Math.min(c.dwell,2.2);
    const open=()=>c.doors>.8;
    aboard.board({
      kind:"bus",mesh:c.mesh,seats:t.seats,box:[f+.3,-f-.35,.75,2.6,-1.13,1.13],far:c.length+2,top:1.7,middle:0,pace:1.9,
      walk:(x,z)=>maltaBuses.walk(t,x,z),
      taken:s=>c.riders.some(w=>w.seat===s),
      motor:()=>SFX.motor("bus",c.v/12),
      shake:()=>c.v>1?Math.sin(U.uTime.value*9)*.0016*Math.min(1,c.v/8):0,
      actText:()=>open()?"Get off":c.rung?"":"Stop",
      act() {
        if(open()) return getOff(c);
        if(c.rung) return;
        // the next stop that it can still brake for
        const q=c.calls.find(q=>q.d-c.at-doorOf(c)>c.v*c.v/3+2);
        c.rung=true;c.due=q?q.i:c.route.next;if(q) q.halt=true;
        SFX.bell();
      },
      left() { c.carries=false;c.keep=false;c.due=undefined;strip.hidden=true; },
      next,
    },f+2.3,0,maltaBuses.FLOOR);
    aboard.me.a=Math.PI/2;view.az=c.mesh.rotation.y-Math.PI/2;view.el=.2;   // looking into the bus
    window.VISITS?.did("bus-"+c.route.line.number);
    strip.replaceChildren(badge(c.route.line.number),make("span",{},make("strong"),make("small",{textContent:"to "+maltaLines.towards(c.route.line)})),
      make("button",{type:"button",className:"key",textContent:"Skip ahead",onclick:()=>skipList(c)}));
    strip.hidden=false;
  }
  function getOff(c) {
    const {x,z,ry}=atDoor(c);
    aboard.leave(x,groundH(x,z)+.6,z,ry);
    view.az=Math.atan2(c.dz*.7-c.dx*.7,-c.dx*.7-c.dz*.7);view.el=.2;   // from the pavement, along the bus
    c.dwell=Math.min(Math.max(c.dwell,.1),2.5);
    camera(0,true);
  }
  // A long ride need not take long
  function skipList(c) {
    const {line}=c.route, from=c.route.next-(c.calls.length?c.calls.length:0);
    showSheet("Ride on to",null,line.calls.slice(Math.max(0,from)).map((q,k)=>{
      const i=Math.max(0,from)+k, km=(q.at-c.route.s)/1000;
      return row("",nameOf(q.stop),km<.05?"next stop":km.toFixed(1)+" km",()=>{ sheet.close();skip(c,i); });
    }));
  }
  async function skip(c,i) {
    if(jumping || busy) return;
    const {line}=c.route, call=line.calls[i], seat=aboard.seat, {stop:s}=call;
    jumping=true;
    try {
      await journeys.visit(s.name,s.x,s.z);
      const b=send(line,Math.max(0,call.at-34),true);
      b.type===c.type || (b.riders=[]);
      b.v=5;b.due=i;
      getOn(b);b.due=i;b.dwell=0;b.rung=true;
      for(const q of b.calls) if(q.i===i) q.halt=true;
      const place=b.type.seats.find(q=>seat && q.x===seat.x && q.z===seat.z) || b.type.seats[0];
      aboard.sit(place);Object.assign(aboard.me,{x:place.x,z:place.z,y:place.y-.43});
      view.az=b.ry+Math.PI;camera(0,true);
    } finally { jumping=false; }
  }

  // ---------- every frame ----------
  const wait={x:0,z:0,r:2.8,first:true,label:"Take a bus",when:()=>!!stop && !DRIVE.now && !buses.some(c=>c.due!==undefined && c.keep),run:()=>board(stop)};
  const enter={x:0,z:0,r:2,first:true,label:"Board",when:()=>!!enter.bus && !DRIVE.now,run:()=>getOn(enter.bus)};
  function step(dt) {
    const p=RIG.position;
    people.riders.length=0;   // malta/transit/ferries.js adds its own after this
    if(p.x<8000) { stop=null;return; }
    if(!maltaLines.ready) { if(ready && !busy && (timer-=dt)<0) { timer=20;maltaLines.load().then(()=>{ timer=0; }).catch(e=>console.warn("Bus lines",e.message)); } return; }
    enter.bus=null;
    for(const c of buses) {
      const d=Math.hypot(c.x-p.x,c.z-p.z), close=d<SIGHT+(c.open?3:0);
      c.open=close || !!c.carries;
      c.dress.cabin.visible=c.open;
      const to=c.dwell>.9?1:0;
      c.doors=to>c.doors?Math.min(to,c.doors+dt/1.1):Math.max(to,c.doors-dt/1.1);
      if(c.open) {
        c.dress.open(c.doors);
        const q=c.calls.find(q=>q.d>c.at+doorOf(c)-1) || c.route.line.calls[c.route.next], text=c.rung?" Stopping|"+(q?.stop.name||""):" Next|"+(q?.stop.name||"");
        if(text!==c.text) c.dress.say(c.text=text);
        if(!c.riders.length) fill(c);
        carry(c);people.riders.push(...c.riders);
      } else c.riders.length=0;
      if(c.carries) {
        const q=c.calls.find(q=>q.d>c.at+doorOf(c)-1) || c.route.line.calls[c.route.next], name=q?(c.dwell>0?"Now: ":"Next: ")+q.stop.name:"Last stop";
        if(strip.dataset.t!==name) { strip.dataset.t=name;strip.querySelector("strong").textContent=name; }
        if(c.end && c.v<.1 && !c.dwell) { c.dwell=60; }
      } else if(c.doors>.8 && d<9) { const q=atDoor(c,.75);if(Math.hypot(q.x-p.x,q.z-p.z)<4) { enter.bus=c;enter.label="Board the "+c.route.line.number;enter.x=(q.x+p.x)/2;enter.z=(q.z+p.z)/2; } }
    }
    timer-=dt;
    if(timer>0) return;
    timer=.6;
    const s=maltaLines.stopsNear(p.x,p.z,7)[0];
    stop=s && s.calls.length && !flying?s:null;
    if(stop) { wait.x=p.x;wait.z=p.z; }
    const goal=OPT.still || calm || !PICTURE.traffic?0:LOW?1:Math.round(1+2*PICTURE.traffic);
    if(!busy && !jumping && buses.length<goal) another(!step.begun);
    step.begun=true;
  }
  ON.put.push(()=>{ step.begun=false; });
  ON.before.push(step);
  ON.setup.push(()=>HOT.push(enter,wait));
  return {stopFor,buses,order,getOn,getOff,skip,board,get stop() { return stop; }};
})();
