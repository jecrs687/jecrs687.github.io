// Short local journeys. Only actors close to the current map window exist.
// The crowd renderer gets their real feet and heading, including while vehicles stop.
"use strict";
const maltaLife = (() => {
  const profiles = [
    [1.22, "My shift starts soon. I can just make the next bus.", "I walk this way every morning. The bakery opens first."],
    [.83, "See the little brass knockers? I collect sketches of them.", "I’m waiting for the light to catch those windows."],
    [1.08, "I said I’d save my sister a seat. She’s always late.", "If you hear someone calling me, tell them I’m on my way!"],
    [.92, "Two pastizzi for the road. Peas for me, ricotta for Mum.", "I know a place that sells them straight from the oven."],
    [1.15, "I’m learning the steps for tonight. Left, right… I’ve lost it.", "My friends are meeting at the Piazza after dark."],
  ];
  const scenes = [
    ["You brought the cards?", "I thought you had them!", "Then we’re playing charades again."],
    ["What time’s the last ferry?", "Plenty of time for one coffee.", "That’s what you said last time."],
    ["Peas or ricotta?", "One of each. We’ll split them.", "You always take the bigger half."],
    ["Hear the band rehearsing?", "My brother’s the one on trumpet.", "I thought I recognised that wrong note."],
    ["Same place tonight?", "By the steps. Bring your dancing shoes.", "I’m wearing them!"],
  ];
  let actors=[], crossings=[], stops=[], groups=[], clock=0, world, changed=false, current;
  function personality(w) {
    w.character=profiles[w.temper];
    w.v*=w.character[0];
  }
  function meet(group,seed) {
    groups.push({group,seed:Math.abs(seed|0)});
  }
  function reply(w) {
    if(w.trip) return [w.trip.line];
    if(!w.character) return w.lines;
    const visits=w.visits||0;
    w.visits=visits+1;
    return [visits%3===2 ? w.lines[0] : w.character[1+visits%2]];
  }
  const greeting=w=>w.person.name+" · "+(w.trip?.line||w.character?.[1]||w.lines[0]);
  function gesture(w,t) {
    if(OPT.still || calm) return 0;
    if(w.trip?.state==="eat") return .32+.27*Math.cos(t*3.1);
    if(w.trip?.state==="signal") return .74;
    return current?.speaker===w || w.trip?.state==="order" || w.handUntil>clock ? .29+.15*Math.sin(t*5+w.phase) : 0;
  }
  // A short exchange uses the existing bubble. Stick with one group until they
  // finish, and yield immediately to a quest, a greeting or direct conversation.
  function overhear() {
    if(!current || !current.text || TALK.on || dance.on || busy || race.on || fete.on || room) return;
    const w=current.speaker;
    if(!people.awake.includes(w) || w.away>9 || w.seen<.55) return;
    tmp.set(w.x,w.y+1.65,w.z).project(cam);
    if(tmp.z>1 || tmp.z< -1 || Math.abs(tmp.x)>.84 || Math.abs(tmp.y)>.75 || blocked((w.x+RIG.position.x)/2,w.y+.9,(w.z+RIG.position.z)/2)) return;
    const say=$("say");
    say.textContent=w.person.name+" · "+current.text;
    say.style.transform="translate("+clamp((tmp.x+1)*VW/2,118,VW-118)+"px,"+clamp((1-tmp.y)*VH/2,92,VH*.72)+"px) translate(-50%,-100%)";
    say.classList.add("on");
  }
  function chat() {
    if(current && clock<current.until) return;
    if(current?.exchange && current.part<2) {
      const {exchange,lines}=current, part=current.part+1;
      const speaker=exchange.group[part%exchange.group.length];
      if(speaker.away<9 && people.awake.includes(speaker)) {
        current={exchange,lines,part,speaker,text:lines[part],until:clock+2.8};
        return;
      }
    }
    current=null;
    if(TALK.on || dance.on || race.on || fete.on || room) return;
    let nearest;
    for(const g of groups) {
      const first=g.group[0];
      if(g.next>clock || first.away>=9 || nearest && nearest.group[0].away<=first.away) continue;
      if(g.group.every(w=>w.away<9 && w.seen>.55 && people.awake.includes(w) &&
          Math.hypot(w.x-first.x,w.z-first.z)<2)) nearest=g;
    }
    if(!nearest) return;
    nearest.next=clock+20+nearest.seed%7;
    const lines=scenes[nearest.seed++%scenes.length];
    current={exchange:nearest,lines,part:0,speaker:nearest.group[0],text:lines[0],until:clock+2.8};
  }
  const at=(o,a,b=0)=>[o.x+a*o.dx+b*o.dz,o.z+a*o.dz-b*o.dx];
  const dist=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
  function valid(a,b,road=false,door=false) {
    const n=Math.max(1,Math.ceil(dist(a,b)/.32));
    let y=world.footing(...a);
    if(y===undefined) return false;
    for(let i=0;i<=n;i++) {
      const x=lerp(a[0],b[0],i/n),z=lerp(a[1],b[1],i/n),h=world.footing(x,z);
      if(h===undefined || Math.abs(h-y)>.38 || !world.clear(x,z,h) || !road && world.onRoad(x,z) || !door && world.littered(x,z)) return false;
      y=h;
    }
    return true;
  }
  function state(w,key,line,time=0) {
    const j=w.trip;
    Object.assign(j,{state:key,line,time,target:null,busy:false});
    w.words[0]=w.person.name+" · "+line;
  }
  function walk(w,key,line,target,busy=false) {
    state(w,key,line);
    w.trip.target=target;
    w.trip.busy=busy;
  }
  const face=(w,p)=>w.still[2]=Math.atan2(p[0]-w.still[0],p[1]-w.still[1]);
  let previous;
  function actor(kind,seed,a,b,line) {
    const id=kind+":"+a.map(x=>x.toFixed(1)).join();
    let w=previous.get(id);
    if(!w) {
      w=world.local(Math.abs(seed|0)+8100,line);
      w.still=[...a,0]; w.keeper=true;
      w.trip={id,kind,a,b};
      face(w,b);
      state(w,"rest",line,hash2(seed,3)*4);
    }
    actors.push(w);world.walkers.push(w);
    return w;
  }
  function refresh(x,z,index,ctx) {
    world=ctx;
    previous=new Map(actors.filter(w=>!w.trip.vehicle && w.trip.kind!=="driver").map(w=>[w.trip.id,w]));
    actors=[];crossings=[];groups=[];current=null;stops=[];
    const near=(u,v)=>Math.hypot(x-u,z-v)<120;
    for(const {u,v,c,s,half,id} of index.zebras||[]) {
      if(half>7 || !near(u,v) || actors.length>10) continue;
      for(const e of [.76,-.76]) {
        const p=d=>[u+c*e-s*d,v+s*e+c*d], a=p(-half-.86),b=p(half+.86);
        if(world.onRoad(...a)||world.onRoad(...b)||!valid(a,b,true)) continue;
        const w=actor("crossing",id,a,b,"I’ll wait here until the cars stop.");
        crossings.push(w);
        w.trip.to??=id%2?a:b;
        if(!previous.has(w.trip.id) && w.trip.to===a) w.still.splice(0,2,...b);
        break;
      }
    }
    for(const stop of index.stops||[]) {
      if(!near(stop.x,stop.z) || stops.length>=6) continue;
      for(const e of [-.93,1.05,-1.65]) {
        const a=at(stop,e,.15),b=at(stop,e-.3,-.18);
        if(!valid(a,a) || !valid(a,b,true)) continue;
        const w=actor("bus",stop.id,a,b,"I’m keeping an eye out for the bus.");
        w.trip.stop=stop;
        stop.queue=w;
        stops.push(stop);
        break;
      }
    }
    for(const seller of world.walkers.filter(w=>w.stall && w.stall!=="SOUVENIRS")) {
      const [u,v,r]=seller.still;
      const p=(d,side)=>[u+Math.sin(r)*d+Math.cos(r)*side,v+Math.cos(r)*d-Math.sin(r)*side];
      const b=p(1.68,0), food=({SNACKS:"ftira",FRUIT:"prickly pear",PASTIZZI:"pastizz",NOUGAT:"qubbajt"})[seller.stall]||seller.stall.toLowerCase();
      for(const side of [-2.4,2.4,0]) {
        const a=p(5.8,side);
        if(!valid(a,b)) continue;
        Object.assign(actor("food",seller.w,a,b,"Let’s see what’s fresh today.").trip,{seller,food});
        break;
      }
    }
    // Walk beneath Bay Street's bridge into the shopping arcade.
    if(near(40482,19476)) for(const shift of [0,1,-1,2]) {
      const a=[40487,19476+shift],b=[40461,19472+shift];
      if(!valid(a,b,false,true)) continue;
      actor("shopping",514,a,b,"I’m looking for a present for my brother.");
      break;
    }
    const [px,pz,r]=malta.pub;
    if(near(px,pz)) {
      const p=d=>[px+Math.sin(r)*d,pz+Math.cos(r)*d];
      for(const d of [1.35,.82]) {
        const a=p(d),b=p(-2.45);
        if(!valid(a,b,true,true)) continue;
        actor("pub",970,a,b,"I’m meeting Glenn and Keith inside.");
        break;
      }
    }
    previous.clear();
    // Active vehicles outlive the street window. Keep the same passenger or driver.
    for(const c of maltaTraffic.cars) for(const w of [c.passenger,c.visit?.person]) {
      if(!w || actors.includes(w)) continue;
      const other=actors.find(o=>o.trip.id===w.trip.id);
      if(other) {
        if(other.trip.stop) {
          w.trip.stop=other.trip.stop;
          w.trip.stop.queue=w;
          if(c.visit?.person===w) c.visit.stop=w.trip.stop;
        }
        world.walkers.splice(world.walkers.indexOf(other),1);
        actors.splice(actors.indexOf(other),1);
      }
      actors.push(w);world.walkers.push(w);
    }
  }
  // Walk to an exact target, stopping for Emma and turning before setting off.
  function advance(w,dt) {
    const j=w.trip, p=RIG.position;
    w.go=0;
    if(TALK.on && talk.who.walker===w) return;
    if(j.target) {
      const d=dist(w.still,j.target);
      face(w,j.target);
      if(d>.015) {
        const f=Math.min(1,w.v*dt/d);
        if(!j.busy && (people.awake.includes(w) && Math.abs(turnTo(w.ry??w.still[2],w.still[2]))>.9 ||
          Math.hypot(w.still[0]-p.x,w.still[1]-p.z)<.9 && dist([p.x,p.z],j.target)<d)) return;
        for(let i=0;i<2;i++) w.still[i]=lerp(w.still[i],j.target[i],f);
        w.go=1;
        if(j.kind==="pub") w.pub=dist(w.still,j.b)<2.45;
        return;
      }
      j.target=null;
    }
    if((j.time-=dt)>0) return;
    const {a,b,state:s}=j;
    if(j.kind==="crossing") {
      if(s==="cross") {
        j.to=j.to===a?b:a;
        state(w,"rest","I’ll catch my breath here.",8+w.temper*3);
      } else if(s==="rest") {
        state(w,"look","I’ll let that car go first.",1.5);
        face(w,j.to);
      } else {
        const clear=maltaTraffic.cars.every(c=>{
          const dx=(a[0]+b[0])*.5-c.x,dz=(a[1]+b[1])*.5-c.z;
          const ahead=dx*c.dx+dz*c.dz, side=dx*c.dz-dz*c.dx;
          const gap=ahead-c.length*.5;
          return Math.abs(side)>dist(a,b)*.5 || ahead< -c.length*.5-.6 || gap>(c.v<.1?1.1:1.7+c.v*1.1);
        });
        if(clear) walk(w,"cross","Across we go.",j.to,true);
      }
    } else if(j.kind==="food") {
      if(s==="rest" && U.uNight.value>.7) return;
      if(s==="rest") walk(w,"approach","I’m after some "+j.food+".",b);
      else if(s==="approach") {
        face(w,j.seller.still);
        j.seller.handUntil=clock+3;
        state(w,"order","One "+j.food+", please!",1.6);
        current={speaker:w,text:j.line,until:clock+1.6};
      } else if(s==="order") {
        state(w,"collect","Grazzi!",1.8);
        current={speaker:j.seller,text:"Here you go. Enjoy!",until:clock+1.8};
      } else if(s==="collect") {
        state(w,"eat","That was worth the walk!",3.1);
      } else if(s==="eat") walk(w,"return","I’ll bring some home next time.",a);
      else state(w,"rest","I like watching the square from here.",22+w.temper*4);
    } else if(j.kind==="shopping") {
      if(s==="rest") walk(w,"browse","They had his size in the window.",b);
      else if(s==="browse") {
        w.still[2]=Math.PI;
        state(w,"choose","Blue or green? He’s got three blue ones.",7);
      } else if(s==="choose") walk(w,"out","Green it is. I hope it fits!",a);
      else state(w,"rest","I’m waiting for a friend outside.",14);
    } else if(j.kind==="pub") {
      if(s==="rest") walk(w,"enter","I’m meeting my friends inside.",b);
      else if(s==="enter") {
        const friend=world.walkers.find(o=>o.friend==="glenn");
        if(friend) face(w,friend.still);
        state(w,"visit","It’s my round. What’s everyone having?",10);
      } else if(s==="visit") walk(w,"exit","See you tomorrow, Keith!",a);
      else state(w,"rest","Now where did I leave my keys?",13);
    } else if(j.kind==="bus") {
      if(s==="board") {
        j.hidden=changed=true;
        state(w,"ride","Next stop, please!");
      } else if(s==="ride") return;
      else if(s==="alight") state(w,"rest","Just made it in time.",18);
      else if(s!=="signal") {
        face(w,at(j.stop,-5,-1));
        state(w,"wait","I hope I haven’t missed the bus.",3);
      }
    } else if(j.kind==="driver") {
      if(s==="leave") state(w,"errand","I’ll only be a minute.",6+w.temper);
      else if(s==="errand") walk(w,"return","Time to head back.",a,true);
      else { j.hidden=changed=true;state(w,"drive","All set."); }
    }
  }
  function tick(dt) {
    if(busy || calm || OPT.still) {
      current=null;
      for(const w of actors) {
        w.go=0;
        // Nobody stays on the road when less motion is switched on halfway across
        if(!busy && w.trip.state==="cross") { w.still.splice(0,2,...w.trip.to);w.trip.target=null;advance(w,0); }
      }
    } else {
      clock+=dt;
      for(const w of actors) if(!w.trip.hidden) advance(w,Math.min(.1,dt));
      chat();
    }
    const dirty=changed;changed=false;
    return dirty;
  }
  function yieldAt(c,x,z) {
    if(calm || OPT.still) return false;
    for(const w of crossings) {
      const {state,a,b}=w.trip;
      if(state!=="look" && state!=="cross" || Math.abs(x-a[0])>18 || Math.abs(z-a[1])>18) continue;
      // Let a vehicle already over the stop line finish clearing the crossing.
      if(state==="look" && ((a[0]+b[0])*.5-c.x)*c.dx+((a[1]+b[1])*.5-c.z)*c.dz<c.length*.5+1.2) continue;
      if(segDist(x,z,a,b)<1.55) return true;
    }
    return false;
  }
  // Match a drawn bus pole on the left to the next call on this actual line.
  // The transit controller owns braking, the open doors and Emma's boarding.
  function busStop(c,call) {
    if(calm || OPT.still || c.visit || !stops.length || call.i===c.route.line.calls.length-1) return;
    const {line}=c.route;
    const a=maltaLines.at(line,call.at-2), b=maltaLines.at(line,call.at+2);
    let nearest, gap=6;
    for(const stop of stops) {
      const person=stop.queue;
      if(person.trip.vehicle || person.trip.state==="alight" || TALK.on && talk.who.walker===person) continue;
      if((b.x-a.x)*stop.dx+(b.z-a.z)*stop.dz<2) continue;
      const d=Math.hypot(stop.x-call.stop.x,stop.z-call.stop.z);
      if(d<gap) { gap=d; nearest=stop; }
    }
    if(!nearest) return;
    const person=nearest.queue;
    c.visit={stop:nearest,person};
    call.halt=true;
    person.trip.vehicle=c;
    state(person,"signal","That’s my bus, the "+line.number+"!");
    person.trip.busy=true;
  }
  function dwell(c) {
    const v=c.visit;
    if(!v) return false;
    // With less motion nobody walks, so there is nobody to wait for
    if(calm || OPT.still) { release(c);c.visit=c.passenger=null;return false; }
    if(!v.stop && v.at-c.at>.06 || c.v>.12) return false;
    c.polite=1;
    if(v.stop) {
      if(c.doors<.85) return true;
      const w=v.person;
      if(!v.started) {
        v.started=true;
        const door=at(c,c.length/2-1.12,c.shape.half+.06);
        const [start,end]=c.type.doors[1], rear=c.length/2-(start+end)/2;
        if(dist(w.still,door)>6 || !valid(w.still,door,true)) {
          w.trip.vehicle=null;
          state(w,"wait","I’ll get the next one.");
          c.visit=null;
          return false;
        }
        // A bus that entered this window can already have someone aboard.
        if(!c.passenger && !c.lastStop) {
          const seat=at(c,rear,c.shape.half+.16);
          c.passenger=actor("bus",v.stop.id+69,seat,at(v.stop,-2,.25),"This is my stop.");
        }
        if(c.passenger) {
          const rider=c.passenger;
          const p=at(c,rear,c.shape.half+.16);
          rider.still.splice(0,2,...p);
          Object.assign(rider.trip,{hidden:false,vehicle:null,stop:v.stop,id:w.trip.id,a:w.trip.a,b:w.trip.b});
          const aim=at(v.stop,-2.1,.25);
          walk(rider,"alight","Grazzi!",valid(p,aim,true)?aim:v.person.trip.a,true);
          v.stop.queue=rider;
          changed=true;
        }
        w.trip.id="riding:"+v.stop.id;
        c.passenger=w;
        walk(w,"board","One ticket, please.",door,true);
      }
      if(!w.trip.hidden || v.stop.queue.trip.state==="alight") return true;
      c.lastStop=v.stop.id;
    } else {
      if(!v.person) {
        const a=at(c,.32,c.shape.half+.24), b=at(c,.32,1.72);
        if(!valid(a,b,true)) { c.visit=null;return false; }
        let destination=b;
        for(const d of [4,-4,2,-2]) {
          const p=at(c,.32+d,1.72);
          if(valid(a,p,true)) { destination=p;break; }
        }
        const w=v.person=actor("driver",Math.floor(c.x+c.z),a,b,"I’ll be right back.");
        w.trip.vehicle=c;
        walk(w,"leave","I’ve got one last errand.",destination,true);
        changed=true;
      }
      if(!v.person.trip.hidden) return true;
      // Wait for passing cars to clear the space needed to pull out.
      if(maltaTraffic.cars.some(o=>{
        if(c===o) return false;
        const x=o.x-c.x,z=o.z-c.z,d=x*c.dx+z*c.dz,side=x*c.dz-z*c.dx;
        return side<-.95 && side> -3.25 && d> -4-o.v*1.4 && d<6;
      })) return true;
      retire(v.person);
    }
    c.visit=null;
    return false;
  }
  function retire(w) {
    w.trip.hidden=changed=true;
    for(const list of [actors,world.walkers]) if(list.includes(w)) list.splice(list.indexOf(w),1);
  }
  function release(c) {
    if(c.passenger) {
      const stop=stops.find(s=>s.queue===c.passenger);
      if(stop) {
        const w=c.passenger;
        w.still.splice(0,2,...w.trip.a);
        w.trip.vehicle=null;w.trip.hidden=false;
        w.trip.id="bus:"+w.trip.a.map(x=>x.toFixed(1)).join();
        state(w,"wait","I’ll take the next bus.");
        changed=true;
      } else retire(c.passenger);
    }
    const w=c.visit?.person;
    if(!w || w===c.passenger) return;
    if(!c.visit.stop) return retire(w);
    w.trip.vehicle=null;
    state(w,"wait","I’ll get the next one.");
  }
  return {refresh,meet,personality,reply,greeting,gesture,overhear,tick,yieldAt,busStop,dwell,release,
    get stops(){return stops;},get actors(){return actors;}};
})();
