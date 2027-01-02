// Reuse the island actors and their clothing meshes. Only the local crowd is
// simulated in Malta. Island mission positions and save progress stay intact.
"use strict";
const maltaPeople=(()=>{
  const cast=[
    ["daniela","paceville","You made it! I saved you a place by the dancers. Two steps left, then spin!"],
    ["camilo","paceville","See the lights down Santa Rita? I’m counting the steps back up."],
    ["ryo","paceville","I said one more dance. That was four dances ago."],
    ["dion","point","They put a football pitch on top of the mall. Fancy a game?"],
    ["eric","mercury","Stand here and look straight up. See where the tower twists?"],
    ["dani","georges","I’ve got sand in both shoes. Even the one I left in my bag."],
    ["alessandro","portomaso","Ciao! Pistachio, with cream on top. I’d share it, but you know me."],
    ["olivia","spinola","I’m waiting for the water to go still. Then the letters will make sense."],
    ["yesir","triton","Stand by the bottom step, Emma. I can fit all three Tritons in the photo from here."],
    ["samuel","citygate","My backpack’s full of pastizzi. We’ve got enough for the whole walk."],
    ["diana","lower","Let’s sit by the fountain. I can see the ships between the palms."],
    ["epaminondas","birgu","That’s Valletta across the harbour. I always look back at the fort from the ferry."],
    ["tome","mdina","Follow your nose, Emma. I’m looking for a bakery."],
    ["nico","point","I’ve been window-shopping. My stall back home could use lights like these."],
    ["ivo","golden","I’m keeping an eye on our towels. Go on, the water looks lovely."],
    ["dudu","balluta","Race you along the promenade! First one there picks the ice cream."],
    ["pina","upper","The best view is through the arches. Look down at the guns."],
    ["mino","marsaxlokk","I came to count the fishing boats. They keep moving."],
    ["rosa","valletta","I’ll get the coffees. Find us a table in the square."],
    ["ada","aquarium","I’m trying to sketch that roof. It curves in two directions at once."],
    ["theo","gozo","The bells are keeping better time than me today."],
    ["kenji","paceville","Watch the crowd when the lights come on. That’s my cue."],
    ["hana","paceville","Ryo promised a duet, then went off dancing. Have you seen him?"],
    ["mika","ramla","This sand is almost the colour of my favourite sunset."],
    ["zeca","mellieha","If we mark the goal with our sandals, we can play right here."],
  ];
  const names=["Joseph","Marija","Matthew","Nicole","George","Sarah","Luca","Francesca",
    "Paul","Rita","Mark","Martina","Karl","Jessica","David","Giulia","Jean","Maria",
    "Anthony","Claire","Andrew","Charlene","Ryan","Elena","Luke","Rachel","Michael","Daniela Marie",
    "James","Mary","Jonathan","Anthea","Peter","Leanne","Simon","Gabriella"];
  const shirts=["#c74742","#28768c","#edd8a3","#b64778","#63885c","#faeee3","#6852ba","#2c3853"];
  const trousers=["#253957","#565056","#5682a1","#342e39","#bc8757"];
  const hair=["#302421","#5e3f30","#201816","#a87043","#4b2f21","#ab9990"];
  const skin=["#dfa477","#e7ac88","#d09a73","#f2c7a7","#a66a46","#8d573f"];
  const fixed=[],walkers=[],visitors=[];
  const street=(u,v)=>[40575.4+(u-v)*Math.SQRT1_2,19524.3+(u+v)*Math.SQRT1_2];
  const clubLines=["We’re all meeting at the steps!","Found the others! Come dance with us.","One more before we walk down to the bay?","I’ve been practising this move all week."];
  const seatLines=["I could sit here all day.","My feet needed this.","There’s room if you want to sit down.",
    "Five more minutes, then we’ll walk on."];
  const greetings=["Merħba! Have you been here before?","Bongu! Lovely day for a walk.","Ċaw! I’m just heading out for coffee.","Hi, Emma! I’m taking the long way home."];
  function local(seed,line,night=false) {
    const rand=mulberry32(seed+3593),pick=a=>a[Math.floor(rand()*a.length)];
    const name=names[seed%names.length], style=[seed%2?(rand()<.5?1:3):(rand()<.27?2:0),pick([0,0,2,3]),+(rand()<.18)];
    const F={name,style,skin:pick(skin),shirt:pick(shirts),pants:pick(trousers),hair:pick(hair),pitch:.87+rand()*.32};
    return {person:F,temper:seed%5,words:[name+" · "+line],lines:[line],look:[F.skin,F.shirt,F.pants,F.hair].map(lin),style,night,
      w:seed,s:.91+rand()*.21,p:rand()*TAU,phase:rand()*TAU,side:0,dodge:0,go:0,wave:0,glance:0,dir:1,v:.72+rand()*.42,
      early:hash2(seed,47)};                             // how soon after dark this one goes home
  }
  // Somebody who isn't dressed like the people beside them.
  function stranger(seed,line,beside) {
    let w;
    do w=local(seed++,line); while(beside.some(v=>v.person.shirt===w.person.shirt));
    return w;
  }
  function guest(id,still,line,pub=false) {
    const F=FRIENDS[id], w=local(fixed.length,line);
    Object.assign(w,{person:F,still,friend:id,pub,detail:F.w?.detail||makePeople(F),style:F.w?.style||people.styles[id],
      s:F.scale||1,width:GUEST_LOOK[id]?.width||1,look:[F.skin,F.shirt,F.pants,F.hair].map(lin),
      detailRange:LOW?12:22,gestureTime:0,right:0,left:0,words:[F.name+" · "+line]});
    fixed.push(w);
  }
  function init() {
    // Pub offsets are in the threshold frame used by buildBeggars.
    const [x,z,ry]=malta.pub;
    for(const [id,u,v,heading,line] of [
      ["glenn",-.61,-3.38,1.05,"Emma! Cheers! I saved you a spot here at the bar."],
      ["keith",1.06,-4.8,-.93,"Merħba! Or, as I tell Ryo, ようこそ! Glenn bet I couldn’t teach him Japanese in one evening."]
    ]) {
      const [a,b]=turn(u,v,ry);
      guest(id,[x+a,z+b,ry+heading],line,true);
    }
    for(const [id,stop,line] of cast) {
      const p=maltaGuide.find(s=>s.id===stop);
      const [u,v]=stop==="paceville"?street(...({daniela:[7,1.28],camilo:[12,-1.56],ryo:[20,1.49],kenji:[32,-1.65],hana:[33,-1.63]})[id]):[p.x,p.z];
      guest(id,[u,v,Math.atan2(p.x-u,p.z-v)],line);
      if(stop!=="paceville") fixed.at(-1).stop=p;
    }
    maltaStreets.populate((x,z,ry,words,style)=>{
      const w=local(fixed.length,words[0]);
      fixed.push(Object.assign(w,style,{still:[x,z,ry]}));
    });
    // The sellers of the market on Pjazza Tritoni, each behind a counter.
    for(const [i,[x,z,ry,line,stall]] of tritonSquare.sellers().entries())
      fixed.push(Object.assign(local(720+i,line),{stall,keeper:true,still:[x,z,ry]}));
    // Small groups rest on the coping. The central plaza approaches
    // remain open, with a clear view between groups at the arrival.
    const seats=[[-1.19,2],[-.46,3],[.48,2],[1.78,2],[2.53,3],[3.56,2]];
    let seat=0;
    for(const [angle,count] of seats)for(let i=0;i<count;i++) {
      const a=angle+.057*i;
      const w=local(640+seat++,i?"The shade moves so fast here.":"We’re waiting for the bus after sunset.");
      w.seated=w.keeper=w.ledge=true;
      w.still=[42316.3+Math.sin(a)*16.456,22686.4+Math.cos(a)*16.456,a+(i?-.16:.16)];
      fixed.push(w);
    }
    for(let j=0;j<9;j++) {
      const side=j%2?1:-1,u=9.6+j*6.5;
      for(const s of [-1,1]) {
        const w=local(106+2*j+(s+1)/2,clubLines[(j+(s+1)/2)%4],true);
        w.still=[...street(u+s*.55,side*(1.43+s*.21)),(s<0?.25:1.25)*Math.PI];
        fixed.push(w);
      }
    }
  }
  function clear(x,z,y=groundH(x,z)) {
    if(malta.distance(x,z)<1.35 || seats.some(s=>Math.abs(s.x-x)<2.5 && Math.abs(s.z-z)<2.5 && Math.abs(s.y-y)<1.2 &&
      s.at.some(([a,b])=>Math.hypot(a-x,b-z)<.5))) return false;
    const q={x,z};
    if(blocked(x,y+.81,z)) return false;
    pushOut(q,y,.37);
    return Math.abs(q.x-x)+Math.abs(q.z-z)<.001;
  }
  // Is something drawn here that nobody bumps into, like a clump of thyme? See `berth` in W3D.put.
  function littered(x,z) {
    for(const u of [x-3,x+3]) for(const v of [z-3,z+3])
      if(cellAt(u,v)?.cmds.some(o=>Math.hypot(o.x-x,o.z-z)<o.berth)) return true;
    return false;
  }
  // Is there a step or a terrace above the feet but below the head? Then somebody here would stand inside it.
  function buried(x,z,y) {
    return !!cellAt(x,z)?.plats.some(p=>{
      if(p.top<=y+.42 || p.top>y+2.2) return false;
      const dx=x-p.x,dz=z-p.z;
      return Math.abs(p.c*dx-p.s*dz)<=p.w && Math.abs(p.s*dx+p.c*dz)<=p.d;
    });
  }
  // The floor for somebody who comes from the open ground, or nothing where that floor is covered or under water.
  function footing(x,z) {
    const y=floorAt(x,z,groundH(x,z)+.3);
    return y<SEA_Y+.2 || buried(x,z,y)?undefined:y;
  }
  // Roads with cars on them. The pavement beside its own road is outside that road's width.
  let streets;
  function onRoad(x,z) {
    return !!streets.get(keyOf(x,z))?.some(e=>{
      const f=e.road;
      if(!maltaTraffic.drivable(f)) return false;
      const t=clamp(((x-e.a)*e.dx+(z-e.b)*e.dz)/(e.len*e.len),0,1), u=e.a+t*e.dx, v=e.b+t*e.dz;
      if(Math.hypot(x-u,z-v)>f.val*.5+.3) return false;    // with room for the shoulder of whoever walks along it
      // A street with steps has them on both sides of this spot. Steps that only end here leave it to the cars.
      return ![-2,2].every(d=>maltaTraffic.carFree(u+d*e.dx/e.len,v+d*e.dz/e.len));
    });
  }
  // ---------- people who sit or stand together ----------
  // The seats of this part of the map: those a drawing names (W3D.seats) and the benches along the streets.
  let seats=[];
  function findSeats(x,z) {
    seats=[];
    for(let i=-6;i<=6;i++) for(let j=-6;j<=6;j++) {
      const u=x+i*CH, v=z+j*CH, here=keyOf(u,v);
      seats.push(...cellAt(u,v)?.seats||[]);
      for(const b of malta.solids.get(here)||[]) {
        if(!b.bench || keyOf(b.x,b.z)!==here) continue;
        const look=Math.atan2(-b.s,-b.c);
        seats.push({x:b.x,z:b.z,y:b.y1,at:[-.42,.42].map(e=>[b.x+e*b.c+.05*b.s,b.z-e*b.s+.05*b.c,look])});
      }
    }
  }
  // It is always the same person in the same place, so nobody changes when the map moves on.
  const regulars=new Map();
  function regular(x,z,ry,line,more) {
    const key="stays "+x.toFixed(1)+","+z.toFixed(1);
    let w=regulars.get(key);
    if(!w) {
      const beside=walkers.filter(v=>v.still && !v.friend && Math.hypot(v.still[0]-x,v.still[1]-z)<2.2);
      w=Object.assign(stranger(Math.floor(1e5*hash2(x*10,z*10)),line,beside),{key,still:[x,z,ry]},more);
      regulars.set(key,w);
    }
    w.nap=0;
    walkers.push(w);
    return w;
  }
  function takeSeats() {
    // Room for the knees: another bench may stand right in front.
    const room=(s,x,z)=>!seats.some(o=>o!==s && o.at.some(([a,b])=>Math.hypot(a-x,b-z)<.5));
    for(const s of seats) if(hash2(s.x,s.z)<.42) s.at.forEach(([x,z,ry],i)=>{
      if(i && hash2(z*10,x*10)<.3 || !room(s,x+.7*Math.sin(ry),z+.7*Math.cos(ry))) return; // some sit alone
      regular(x,z,ry,seatLines[(i+Math.floor(s.x))%4],{seated:true,keeper:true,top:s.y,...(s.sun && {early:1})});
    });
  }
  // Two or three who have met and talk. They stand in a small circle and need level ground.
  function gather(x,z,seed,line) {
    const n=hash2(seed,3)<.6?2:3, turn0=hash2(seed,4)*TAU, r=n===2?.46:.54, y=footing(x,z), spots=[];
    if(y===undefined || walkers.some(w=>w.still && Math.hypot(w.still[0]-x,w.still[1]-z)<2.2)) return false;
    for(let i=0;i<n;i++) {
      const a=turn0+i*TAU/n, u=x+r*Math.sin(a), v=z+r*Math.cos(a), h=footing(u,v);
      if(h===undefined || Math.abs(h-y)>.12 || onRoad(u,v) || littered(u,v) || !clear(u,v,h)) return false;
      spots.push([u,v,a+Math.PI]);
    }
    maltaLife.meet(spots.map(([u,v,ry])=>regular(u,v,ry,line,{chat:true,early:hash2(seed,47)})),seed);
    return true;
  }
  function place(w) {
    const p=w.stop;
    if(!p) return w.still;
    const ry=Math.atan2(p.tx-p.x,p.tz-p.z);
    for(let i=0;i<36;i++) {
      const a=ry+(i%2?1:-1)*(.61+(i%6)*.211), r=3.67+.61*Math.floor(i/4);
      const x=p.x+Math.sin(a)*r,z=p.z+Math.cos(a)*r;
      const y=footing(x,z);
      if(y!==undefined && clear(x,z,y) && Math.abs(groundH(x,z)-groundH(p.x,p.z))<1.4 &&
        !walkers.some(v=>v.still && Math.hypot(v.still[0]-x,v.still[1]-z)<1.25)) return [x,z,a+Math.PI];
    }
  }
  // Does another walk end here? Two people would rest on the same spot.
  function resting([x,z],beside) {
    return walkers.some(w=>!beside.includes(w) && w.pts?.some(p=>Math.hypot(p[0]-x,p[1]-z)<1));
  }
  // The heights along a walk, carried on from its first step so that stairs and terraces count,
  // or nothing if walls, cars, a high step or somebody who stands there are in the way.
  function path(a,b,beside) {
    const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.35), heights=new Float32Array(n+1);
    let y=footing(...a);
    if(y===undefined || resting(a,beside) || resting(b,beside)) return;
    const standing=walkers.filter(w=>w.still && Math.hypot(w.still[0]-(a[0]+b[0])/2,w.still[1]-(a[1]+b[1])/2)<n*.18+1);
    for(let i=0;i<=n;i++) {
      const x=lerp(a[0],b[0],i/n),z=lerp(a[1],b[1],i/n),next=floorAt(x,z,y);
      if(Math.abs(next-y)>.38 || i>1 && Math.abs(next-heights[i-2])>.52 || buried(x,z,next) || onRoad(x,z) ||
        i%2===0 && littered(x,z) || !clear(x,z,next) ||
        standing.some(w=>Math.abs(w.still[0]-x)<.8 && Math.abs(w.still[1]-z)<.8)) return;
      heights[i]=y=next;
    }
    return heights;
  }
  // Sample routes once per streaming update, after walls and parking. Keep
  // distances for routes that survive a change of the local map origin.
  function refresh(x,z,features,index) {
    streets=index;
    findSeats(x,z);
    const previous=new Map(walkers.filter(w=>w.pts).map(w=>[w.key,w]));
    walkers.length=0;
    const near=(u,v,r=139)=>Math.abs(x-u)<r && Math.abs(z-v)<r;
    for(const w of fixed) {
      if(!near(...(w.stop?[w.stop.x,w.stop.z]:w.still.slice(0,2)))) continue;
      if(w.ledge) w.top=groundH(42316.3,22686.4)+.806;   // not before the map is there: a height asked for too early is wrong
      const q=place(w);
      if(!q || !w.pub && !w.seated && !clear(q[0],q[1],footing(...q))) continue;
      w.still=q;w.nap=0;walkers.push(w);
    }
    takeSeats();
    maltaLife.refresh(x,z,index,{walkers,local,clear,footing,onRoad,littered});
    for(const [i,p] of maltaGuide.entries()) {
      if(!near(p.x,p.z,107) || p.id==="paceville") continue;
      const ahead=Math.atan2(p.tx-p.x,p.tz-p.z);
      // To the left and to the right of what there is to see, never in front of it nor where the camera arrives.
      for(const side of [-1,1]) for(let k=0;k<12;k++) {
        const a=ahead+side*(.7+.35*(k%4)), d=5.4+2.3*(k%3)+1.1*Math.floor(k/4);
        if(gather(p.x+d*Math.sin(a),p.z+d*Math.cos(a),i*37+side+k*5,greetings[(i+k)%4])) break;
      }
    }
    let routes=0;
    const taken=new Set();
    // Where the camera stands when Emma arrives at a stop. Nobody walks through the middle of that picture.
    const arrivals=maltaGuide.filter(p=>near(p.x,p.z) && p.id!=="paceville").map(p=>{
      const a=Math.atan2(p.tx-p.x,p.tz-p.z);
      return [p.x-4.6*Math.sin(a),p.z-4.6*Math.cos(a)];
    });
    function walker(a,b,seed,line,beside=[]) {
      const key=a.join(",")+"/"+b.join(","), old=previous.get(key), heights=!taken.has(key) && !old?.lost &&
        !arrivals.some(q=>segDist(...q,a,b)<1.5) && path(a,b,beside);
      if(!heights) return null;
      taken.add(key);
      const w=old || Object.assign(stranger(Math.abs(seed|0),line,beside),{key,pts:[a,b],len:route([a,b])});
      if(!old) w.d=hash2(seed,11)*w.len[2];
      w.ys=heights;w.nap=0;w.mate=w.gap=w.late=w.haste=null;walkers.push(w);routes++;return w;
    }
    // Every fourth walker has company, on the side away from the road (side 1 is to the right of the way from a to b).
    function add(a,b,seed,line,sides=[1,-1]) {
      const w=walker(a,b,seed,line);
      if(!w) return false;
      if(!w.character) maltaLife.personality(w);
      const len=w.len[1], dx=.68*(b[0]-a[0])/len, dz=.68*(b[1]-a[1])/len;
      if(hash2(seed,5)<.28) for(const e of sides) {
        const m=walker([a[0]-e*dz,a[1]+e*dx],[b[0]-e*dz,b[1]+e*dx],seed+401,line,[w]);
        if(!m) continue;
        if(!m.character) maltaLife.personality(m);
        Object.assign(m,{mate:w,gap:.68*e,late:0,v:w.v,d:w.d,dir:w.dir,leg:w.leg,pause:w.pause,early:w.early});
        w.mate=m;
        maltaLife.meet([w,m],seed);
        break;
      }
      return true;
    }
    // Leave a central lane for the player between the two streams.
    if(near(40602,19552,160)) for(let i=0;i<6;i++) for(const s of [-1,1]) {
      const u=3+11*i;
      add(street(u,.52*s),street(u+10.4,.52*s),84+2*i+(s+1)/2,clubLines[i%4]);
    }
    // Short chords along the pedestrian apron keep walkers out of the pool.
    if(near(42316.3,22686.4,122))for(let i=0;i<16;i++) {
      const a=i*TAU/16,r=22.5+3.9*hash2(i,27);
      const pt=t=>[42316.3+r*Math.sin(t),22686.4+r*Math.cos(t)];
      add(pt(a-.17),pt(a+.17),710+i,greetings[i%4]);
    }
    for(const [index,p] of maltaGuide.entries()) {
      if(!near(p.x,p.z,107) || p.id==="paceville") continue;
      const angle=Math.atan2(p.tx-p.x,p.tz-p.z);
      let count=0;
      for(let i=0;i<18 && count<4;i++) {
        const a=angle+i*2.4, d=5+(i%5)*2.4, u=p.x+d*Math.sin(a),v=p.z+d*Math.cos(a);
        const line=i%3===0?"I like this spot. "+p.about.split(" · ").pop():greetings[(index+i)%4];
        // Right across the square if nothing is in the way, else a few steps.
        if([9,3.9].some(l=>add([u-l*Math.cos(a),v-l*Math.sin(a)],[u+l*Math.cos(a),v+l*Math.sin(a)],index*31+i,line))) count++;
      }
    }
    // Fill streets nearest the player before reaching the route budget.
    // Otherwise a long feature near the edge can displace a whole square.
    const roads=features.filter(f=>f.type===100 && !(f.val>=8 && (f.flags&32)));
    const distance=f=>Math.max(0,f.x0-x,x-f.x1)**2+Math.max(0,f.z0-z,z-f.z1)**2;
    roads.sort((a,b)=>distance(a)-distance(b));
    for(const f of roads) {
      if(routes>=54) break;
      for(let i=1;i<f.pts.length && routes<54;i++) {
        const [u,v]=f.pts[i-1],[a,b]=f.pts[i],len=Math.hypot(u-a,v-b);
        if(len<8) continue;
        const dx=(a-u)/len,dz=(b-v)/len,seed=f.id+i;
        // Pedestrians use the pavement. If the route crosses a wall or
        // garage, test the opposite pavement instead of walking in traffic.
        const edge=f.walk?Math.max(.38,f.val*.28):f.val*.5+(f.shoulder?-.41:.68);
        const offset=seed%2?edge:-edge;
        const busy=f.walk && f.street && f.val>=2.5 && distance(f)<55**2;
        for(let j=busy?1.5:4;j<len-3 && routes<54;j+=busy?11:21) {
          const spans=[busy?9:19,busy?6:12].map(s=>Math.min(s,len-j-1));
          for(let d of [offset,-offset]) {
            if(f.spots) {      // where the road makes room for a house, the pavement is narrow
              const [left,right]=maltaCarriageways.through(f,i,j/len,(j+spans[0])/len);
              if(right-left<f.val-.1) d=d>0 ? right+.45 : left-.45;
            }
            const cx=u+j*dx-d*dz,cz=v+j*dz+d*dx;
            if(!near(cx,cz,115)||paceville.inLane(cx,cz)) continue;
            const id=seed+Math.floor(j)+(busy && d<0?17:0), sides=f.walk?[1,-1]:[Math.sign(d)];
            if(busy && hash2(id,8)<.12 && gather(cx+.5*spans[0]*dx,cz+.5*spans[0]*dz,id,greetings[id%4])) { routes+=2;continue; }
            if(spans.some(s=>add([cx,cz],[cx+s*dx,cz+s*dz],id,greetings[id%4],sides)) && !busy) break;
          }
        }
      }
    }
    visitors.length=0;
    lastX=Infinity;
  }
  // After dark most people are at home, except where the bars are.
  function atHome(w) {
    if(w.friend || w.night || w.trip) return false;
    const [x,z]=w.still || w.pts[0];
    return w.early>(Math.hypot(x-40602,z-19552)<330 ? .9 : Math.hypot(x-40716,z-20030)<260 ? .7 : .4);
  }
  // Scrub, rocks and single trees come with the ground around Emma, after the routes were chosen. So each route is
  // looked at once more when it comes near. Undefined: not all of its ground is there yet.
  function overgrown({pts:[a,b],ys}) {
    for(let i=0;i<ys.length;i++) {
      const t=i/(ys.length-1),x=lerp(a[0],b[0],t),z=lerp(a[1],b[1],t),wild=chunkAt(x,z)?.wild;
      if(!wild) return undefined;
      if(wild.cmds.some(o=>o.seed===undefined && Math.hypot(o.x-x,o.z-z)<o.berth) || !clear(x,z,ys[i])) return true;
    }
    return false;
  }
  let lastX=0,lastZ=0,night=false,open=false;            // open: some routes still wait for their ground
  function select(dt) {
    if(maltaLife.tick(dt)) lastX=Infinity;
    const p=RIG.position,late=U.uNight.value>.48;
    if(late===night && !(open && people.frame%40===0) && Math.abs(p.x-lastX)+Math.abs(p.z-lastZ)<4) return visitors;
    lastX=p.x;lastZ=p.z;night=late;open=false;
    for(const w of walkers) w.here=visitors.includes(w);
    visitors.length=0;
    for(const w of walkers) {
      const [x,z]=w.still || w.pts[0];
      w.distance=Math.hypot(p.x-x,p.z-z);
      // Nobody leaves for the night while Emma stands beside them.
      if(w.trip && w.trip.hidden || w.night && !late || late && atHome(w) && !(w.here && w.distance<28)) continue;
      if(w.pts && w.lost===undefined && w.distance<70) {
        w.lost=overgrown(w);
        if(w.lost===undefined) open=true;
      }
      if(!w.lost && !w.mate?.lost && w.distance<RF*.55+19) visitors.push(w);
    }
    visitors.sort((a,b)=>(!!b.friend-!!a.friend)||a.distance-b.distance);
    visitors.length=Math.min(visitors.length,Math.round(MAXP*PICTURE.people));
    const all=visitors.filter(w=>!w.mate || visitors.includes(w.mate)); // a couple comes and goes together
    visitors.length=0;
    visitors.push(...all);
    return visitors;
  }
  function canTalk(w) {
    const p=RIG.position;
    if(!w || w.trip?.hidden || w.trip?.busy || w.nap>0 || !visitors.includes(w) || Math.abs(w.y-p.y)>1.4 || Math.hypot(w.x-p.x,w.z-p.z)>2.2) return false;
    if(!!w.pub !== (room?.name==="Beggars Inn Pub")) return false;
    return !blocked((p.x+w.x)/2,p.y+.84,(p.z+w.z)/2);
  }
  function interact(w) {
    if(!canTalk(w)) return;
    const f=w.person;
    TALK.open({name:f.name,face:faceOf(f),pitch:f.pitch,x:w.x,z:w.z,walker:w},maltaLife.reply(w));
  }
  function actionFor(w) {
    if(canTalk(w)) return w.action ||= {label:"Talk to "+w.person.name,run:()=>interact(w)};
  }
  return {init,refresh,select,passenger:seed=>local(seed,""),canTalk,actionFor,visitors,walkers,fixed};
})();
