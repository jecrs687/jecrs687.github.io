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
  const greetings=["Merħba! Have you been here before?","Bongu! Lovely day for a walk.","Ċaw! I’m just heading out for coffee.","Hi, Emma! I’m taking the long way home."];
  function local(seed,line,night=false) {
    const rand=mulberry32(seed+3593),pick=a=>a[Math.floor(rand()*a.length)];
    const name=names[seed%names.length], style=[seed%2?(rand()<.5?1:3):(rand()<.27?2:0),pick([0,0,2,3]),+(rand()<.18)];
    const F={name,style,skin:pick(skin),shirt:pick(shirts),pants:pick(trousers),hair:pick(hair),pitch:.87+rand()*.32};
    return {person:F,words:[name+" · "+line],lines:[line],look:[F.skin,F.shirt,F.pants,F.hair].map(lin),style,night,
      w:seed,s:.91+rand()*.21,p:rand()*TAU,phase:rand()*TAU,side:0,go:0,wave:0,glance:0,dir:1,v:.85+rand()*.54};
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
    // Small groups rest on the coping. The central plaza approaches
    // remain open, with a clear view between groups at the arrival.
    const seats=[[-1.19,2],[-.46,3],[.48,2],[1.78,2],[2.53,3],[3.56,2]];
    let seat=0;
    for(const [angle,count] of seats)for(let i=0;i<count;i++) {
      const a=angle+.057*i;
      const w=local(640+seat++,i?"The shade moves so fast here.":"We’re waiting for the bus after sunset.");
      w.seated=w.keeper=true;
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
  function clear(x,z) {
    if(malta.distance(x,z)<1.35) return false;
    const y=groundH(x,z), q={x,z};
    if(blocked(x,y+.81,z)) return false;
    pushOut(q,y,.37);
    return Math.abs(q.x-x)+Math.abs(q.z-z)<.001;
  }
  function place(w) {
    const p=w.stop;
    if(!p) return w.still;
    const ry=Math.atan2(p.tx-p.x,p.tz-p.z);
    for(let i=0;i<36;i++) {
      const a=ry+(i%2?1:-1)*(.61+(i%6)*.211), r=3.67+.61*Math.floor(i/4);
      const x=p.x+Math.sin(a)*r,z=p.z+Math.cos(a)*r;
      if(clear(x,z) && Math.abs(groundH(x,z)-groundH(p.x,p.z))<1.4 &&
        !walkers.some(v=>v.still && Math.hypot(v.still[0]-x,v.still[1]-z)<1.25)) return [x,z,a+Math.PI];
    }
  }
  function path(a,b) {
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]), n=Math.ceil(length/.7);
    let last;
    for(let i=0;i<=n;i++) {
      const x=lerp(a[0],b[0],i/n),z=lerp(a[1],b[1],i/n),y=groundH(x,z);
      if(!clear(x,z) || i && Math.abs(last-y)>.38 ||
        walkers.some(w=>w.still && Math.abs(w.still[0]-x)<.66 && Math.abs(w.still[1]-z)<.66)) return false;
      last=y;
    }
    return true;
  }
  // Sample routes once per streaming update, after walls and parking. Keep
  // distances for routes that survive a change of the local map origin.
  function refresh(x,z,features) {
    const previous=new Map(walkers.filter(w=>w.pts).map(w=>[w.key,w]));
    walkers.length=0;
    const near=(u,v,r=139)=>Math.abs(x-u)<r && Math.abs(z-v)<r;
    for(const w of fixed) {
      if(!near(...(w.stop?[w.stop.x,w.stop.z]:w.still.slice(0,2)))) continue;
      const q=place(w);
      if(!q || !w.pub && !w.seated && !clear(q[0],q[1])) continue;
      w.still=q;w.nap=0;walkers.push(w);
    }
    let routes=0;
    function add(a,b,seed,line) {
      if(!path(a,b)) return false;
      const key=a.join(",")+"/"+b.join(",");
      let w=previous.get(key);
      if(!w) {
        w=local(Math.abs(seed|0),line);w.key=key;w.pts=[a,b];w.len=route(w.pts);
        w.d=hash2(seed,11)*w.len[2];
      }
      w.nap=0;walkers.push(w);routes++;return true;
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
      for(let i=0;i<18 && count<5;i++) {
        const a=angle+i*2.4, d=5+(i%5)*2.4, u=p.x+d*Math.sin(a),v=p.z+d*Math.cos(a);
        const dx=3.9*Math.cos(a),dz=-3.9*Math.sin(a);
        const line=i%3===0?"I like this spot. "+p.about.split(" · ").pop():greetings[(index+i)%4];
        if(add([u-dx,v+dz],[u+dx,v-dz],index*31+i,line)) count++;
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
        for(let j=busy?1.5:4;j<len-3 && routes<54;j+=busy?11:20) {
          const span=Math.min(busy?9:15,len-j-1);
          for(const d of [offset,-offset]) {
            const cx=u+j*dx-d*dz,cz=v+j*dz+d*dx;
            if(!near(cx,cz,115)||paceville.inLane(cx,cz)) continue;
            const id=seed+Math.floor(j)+(busy && d<0?17:0);
            if(add([cx,cz],[cx+span*dx,cz+span*dz],id,greetings[id%4]) && !busy) break;
          }
        }
      }
    }
    visitors.length=0;
    lastX=Infinity;
  }
  let lastX=0,lastZ=0,night=false;
  function select() {
    const p=RIG.position,late=U.uNight.value>.48;
    if(late===night && Math.abs(p.x-lastX)+Math.abs(p.z-lastZ)<4) return visitors;
    lastX=p.x;lastZ=p.z;night=late;
    visitors.length=0;
    for(const w of walkers) {
      if(w.night && !late) continue;
      const [x,z]=w.still || w.pts[0];
      w.distance=Math.hypot(p.x-x,p.z-z);
      if(w.distance<RF*.55+19) visitors.push(w);
    }
    visitors.sort((a,b)=>(!!b.friend-!!a.friend)||a.distance-b.distance);
    visitors.length=Math.min(visitors.length,Math.round(MAXP*PICTURE.people));
    return visitors;
  }
  function canTalk(w) {
    const p=RIG.position;
    if(!w || w.nap>0 || !visitors.includes(w) || Math.abs(w.y-p.y)>1.4 || Math.hypot(w.x-p.x,w.z-p.z)>2.2) return false;
    if(!!w.pub !== (room?.name==="Beggars Inn Pub")) return false;
    return !blocked((p.x+w.x)/2,p.y+.84,(p.z+w.z)/2);
  }
  function interact(w) {
    if(!canTalk(w)) return;
    const f=w.person;
    TALK.open({name:f.name,face:faceOf(f),pitch:f.pitch,x:w.x,z:w.z,walker:w},w.lines);
  }
  function actionFor(w) {
    if(canTalk(w)) return w.action ||= {label:"Talk to "+w.person.name,run:()=>interact(w)};
  }
  return {init,refresh,select,canTalk,actionFor,visitors,walkers,fixed};
})();
