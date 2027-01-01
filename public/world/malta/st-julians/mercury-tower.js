// Mercury Tower, from the square to the roof. Two blocks stand on the same
// middle, the upper one turned twelve degrees. Its place and its piers come
// from the official floor plans laid over the 2018 aerial photo, its heights
// and the run of every rib from photographs of 2023 to 2026 (docs/MERCURY.md).
"use strict";
const mercuryTower=(()=>{
  const both=[-1,1];
  // The middle of the tower, the height of its foot, and the two directions.
  const X=40599.2,Z=19657.3,FOOT=26, LOW_TURN=.6196, TURN=.829;
  // Heights above the foot: the top of the lower block, the foot of the upper one, the roof.
  const LO=41, HI=52, TOP=122, FLOOR=3.49, ROLL=1.9;
  const DEEP=10, LOW_LONG=23.05, LONG=24.9;            // half sizes
  const S0=40.84, U0=55.04;                            // the highest slab of the lower block, the lowest of the upper one
  const TERRACE=44.3;                                  // floor of the open terrace with the pool
  const white="#e4e0d6",side="#cdc8bd",edge="#a19da3",dark="#15191d",slat="#3a4046",glass="#2f5570",clear="#a9bfc6",pane="#c9d8dc";

  // ---------- a point on the skin of the tower ----------
  // Faces run 0 south-east (the square), 1 north-east (Mercury House),
  // 2 north-west (the bank), 3 south-west (the hotel). `u` is the distance
  // from the middle of the face, to the right as seen from outside; `o` the
  // distance out of it. Between the blocks every point moves from one to the
  // other, so each face leans in at one end and out at the other.
  const turned=[LOW_TURN,TURN].map(a=>[Math.cos(a),Math.sin(a)]);
  const halves=[[LOW_LONG,DEEP],[LONG,DEEP]];
  const beta=y=>{ const t=clamp((y-LO)/(HI-LO),0,1);return lerp(t,smooth(0,1,t),.35); };
  const half=(c,y)=>lerp(halves[0][c%2],halves[1][c%2],beta(y));
  function flat(k,c,u,o) {
    const [L,D]=halves[k],[a,b]=turned[k],[x,z]=c===0?[u,D+o]:c===1?[L+o,-u]:c===2?[-u,-D-o]:[-L-o,u];
    return [a*x+b*z,-b*x+a*z];
  }
  // `s` runs from -1 to 1 across the face and `add` is a distance on top of
  // it. Above TOP-ROLL the skin rolls over the edge of the roof.
  function at(c,s,y,o,add=0) {
    const a=(y-TOP+ROLL)/ROLL;
    let h=y;
    if(a>0) { const t=Math.min(a,Math.PI/2);h=TOP-ROLL+(ROLL+o)*Math.sin(t);o=-ROLL+(ROLL+o)*Math.cos(t); }
    const t=beta(y),p=flat(0,c,s*halves[0][c%2]+add,o),q=flat(1,c,s*halves[1][c%2]+add,o);
    return [lerp(p[0],q[0],t),h,lerp(p[1],q[1],t)];
  }
  const OVER=TOP-ROLL+ROLL*Math.PI/2;   // the `y` at which the skin lies flat on the roof

  // Rows of points joined into a skin. Each row runs left to right and the
  // rows rise, seen from outside.
  function skin(m,rows,color,tag=24) {
    const k=m.n,size=rows[0].length,rgb=rgbOf(color);
    m.room(rows.length*size,6*rows.length*size);
    for(const row of rows) for(const p of row) m.v(p[0],p[1],p[2],...rgb,tag);
    for(let i=1;i<rows.length;i++) for(let j=1;j<size;j++) {
      const d=k+i*size+j,c=d-1,b=d-size,a=b-1;
      m.t(a,b,d);m.t(a,d,c);
    }
  }
  const quad=(m,c,s0,s1,y0,y1,o,color,tag)=>skin(m,[[at(c,s0,y0,o),at(c,s1,y0,o)],[at(c,s0,y1,o),at(c,s1,y1,o)]],color,tag);

  // ---------- white bands ----------
  // A band is two raised lips with a groove between them. It follows a path
  // of [s, y, half width, lift] that climbs, whatever way it leans.
  const lips=[[-1,-1.75],[-1,.26],[-.86,.4],[-.2,.4],[-.13,.2],[.13,.2],[.2,.4],[.86,.4],[1,.26],[1,-1.75]];
  const plain=[[-1,-1.2],[-1,.4],[1,.4],[1,-1.2]];
  function band(m,c,path,near,{color=white,shape=near?lips:plain,tag=24}={}) {
    skin(m,path.map(([s,y,w,lift=0],i)=>{
      const [a,b]=path[Math.max(0,i-1)],[d,e]=path[Math.min(path.length-1,i+1)],h=half(c,y),x=(d-a)*h,v=e-b,l=Math.hypot(x,v)||1;
      return shape.map(([t,o])=>at(c,s,y-t*w*x/l,o+(o>0?lift:0),t*w*v/l));
    }),color,tag);
  }
  // A line of light lies in each groove after dark.
  const lit=(m,c,path)=>band(m,c,path.map(([s,y,w,lift])=>[s,y,Math.min(.07,w*.3),lift]),true,{shape:[[-1,.23],[1,.23]],color:"#f4efe2",tag:NIGHT});
  // The open joints between the cladding panels, one to a floor.
  function joints(m,c,s,w,y0,y1) {
    for(let y=y0;y<y1;y+=FLOOR) skin(m,[[at(c,s,y,.415,-w*.84),at(c,s,y,.415,w*.84)],[at(c,s,y+.045,.415,-w*.84),at(c,s,y+.045,.415,w*.84)]],"#8b867c",0);
  }
  const mirror=path=>path.map(([s,y,w])=>[-s,LO+HI+.9-y,w]).reverse();

  // The ribs of one block, in parts of the face. The lower fan is the upper one turned half a circle.
  const ribs=c=>c%2?{up:[-2,-1,0,1,2].map(j=>j*.325),low:[-2,-1,0,1,2].map(j=>j*.325),w:.98,wide:DEEP,pitch:3.25,node:[.8,44.6]}
    :{up:[-2,-1,0,1,2].map(j=>j*7.89/LONG),low:[-1.5,-.5,.5,1.5].map(j=>j*8.58/LOW_LONG),w:.72,wide:24,pitch:8.2,node:[.87,45.1]};
  function fan(s,{node,w,wide,pitch},steps) {
    // Down the rib, round the bend and along to the node where all ribs meet.
    // The closer they come, the thinner they get: a third of the way to the next one.
    const [n,v]=node,out=[],bend=[s,52.1],far=[lerp(s,n,.4),lerp(bend[1],v,.4)];
    for(let i=0;i<=steps;i++) {
      const t=i/steps,r=1-t,q=k=>r*r*[s,56.5][k]+2*r*t*bend[k]+t*t*far[k];
      out.push([q(0),q(1)]);
    }
    out.push([lerp(s,n,.7),lerp(bend[1],v,.7)],[n,v]);
    return out.map(([x,y],i)=>{
      const [a,b]=out[Math.max(0,i-1)],[c,d]=out[Math.min(out.length-1,i+1)],steep=(b-d)/Math.hypot((c-a)*wide,b-d);
      return [x,y,clamp(.33*pitch*(n-x)/(n-s)*steep,.11,w)];
    }).reverse();
  }
  // The sweep: from the upper left corner down across the face into the lower right corner.
  const slope=s=>46.5-5.05*s;
  function sweep(c,n) {
    const e=c%2?.93:.955,w=c%2?1.05:1.2,tip=c%2?.5:.72,out=[[-e,62,w*tip],[-e,57,w*(tip+.06)]];
    for(let i=0;i<=n;i++) { const t=i/n,r=1-t;out.push([-e*r*r+2*r*t*-e+t*t*-.5,54.6*r*r+2*r*t*(slope(-.9)+.25)+t*t*slope(-.5),lerp(w*.78,w,t)]); }
    for(let i=0;i<=n;i++) { const t=i/n,r=1-t;out.push([r*r*.5+2*r*t*e+t*t*e,slope(.5)*r*r+2*r*t*(slope(.9)-.25)+t*t*38.4,lerp(w,w*.78,t)]); }
    out.push([e,36,w*(tip+.06)],[e,31,w*tip]);
    // It rises out of the corners, so that it has no edge at its ends.
    return out.map(([s,y,w],i)=>[s,y,w,i && i<out.length-1?.12:-.08]).reverse();
  }

  // ---------- between the blocks ----------
  // What is behind a fan: fine dark louvres, and blue glass towards the node.
  function behind(m,c,near,upper) {
    const e=.93,flip=v=>upper?[-v[0],LO+HI+.9-v[1]]:v,o=c%2?-.4:-1.25;
    const run=(y0,y1)=>{
      const right=y=>clamp((46.5-y)/5.05,-e,e),n=6,row=y=>Array.from({length:n+1},(_,i)=>flip([lerp(-e,right(y),i/n),y])),r=[row(y0),row(y1)];
      return upper?r.map(q=>q.reverse()).reverse():r;
    };
    const lay=(y0,y1,out,color,tag)=>skin(m,run(y0,y1).map(r=>r.map(([s,y])=>at(c,s,y,out))),color,tag);
    const from=LO-.2,mid=46.1,top=51.2,n=near?6:2;
    for(let i=0;i<n;i++) {
      const louvre=c%2 || i/n<(mid-from)/(top-from)-.01;
      lay(lerp(from,top,i/n),lerp(from,top,(i+1)/n),o,louvre?dark:glass,louvre?0:2);
    }
    if(near) for(let y=from+.15;y<(c%2?top-.3:mid);y+=.34) lay(y,y+.11,o+.12,slat,0);
  }
  // The open terrace on the square's side: a deck with a pool under the upper
  // block, behind the sweep, with a slanted wall of blue glass.
  function terrace(m,near) {
    const c=0,top=HI-.95,row=(y,o,a=-.52,b=.95,n=8)=>Array.from({length:n+1},(_,i)=>at(c,lerp(a,b,i/n),y,o));
    skin(m,[row(TERRACE,-.3),row(TERRACE,-7)],"#bdb5a6",24);           // floor
    skin(m,[row(top,-7),row(top,.1)],"#3b3f43",24);                    // ceiling
    skin(m,[row(TERRACE,-6.9),row(top,-6.9)],"#23282d",0);             // back wall
    // Blue glass from the tip of the opening, leaning outwards, to the lounge.
    skin(m,[[at(c,-.55,slope(-.55),-.6),at(c,-.2,slope(-.2)-.4,-.7),at(c,.17,TERRACE,-1.5),at(c,.2,TERRACE,-6.8)],
      [at(c,-.55,top,-.25),at(c,-.2,top,-.25),at(c,.19,top,-.5),at(c,.24,top,-6.8)]],"#2c4f74",2);
    skin(m,[[at(c,.945,TERRACE,-.2),at(c,.945,TERRACE,-7)],[at(c,.945,top,-.2),at(c,.945,top,-7)]].map(r=>r.reverse()),side,24);
    const pool=(y,o0,o1,color,tag)=>skin(m,[[at(c,.4,y,o0),at(c,.84,y,o0)],[at(c,.4,y,o1),at(c,.84,y,o1)]],color,tag);
    pool(TERRACE+.05,-.5,-3.9,"#efece4",24);pool(TERRACE+.08,-.75,-3.65,"#3aa9d8",4);
    skin(m,[[at(c,.3,TERRACE,.05),at(c,.93,TERRACE,.05)],[at(c,.3,TERRACE+1.2,.05),at(c,.93,TERRACE+1.2,.05)]],clear,2);
    if(!near) return;
    for(let i=0;i<4;i++) {
      const a=at(c,.3+.15*i,TERRACE,-5.6),b=at(c,.34+.15*i,TERRACE,-5.6);
      m.beam([a[0],a[1]+.25,a[2]],[b[0],b[1]+.25,b[2]],.28,"#d8d2c4");
      const l=at(c,.32+.15*i,top-.06,-3.4);m.blob(.12,.05,.12,"#ffe3b0",...l,{glow:NIGHT,rough:0});
    }
    for(let i=0;i<7;i++) m.beam(at(c,lerp(-.48,.16,i/6),slope(lerp(-.48,.16,i/6)),-.55),at(c,lerp(-.46,.18,i/6),top,-.2),.035,"#16202a");
  }

  // ---------- corners ----------
  // Broad faceted white corners: two flat lips and a groove on each side of a rounded edge.
  function corner(m,c,near) {
    const next=(c+1)%4,wide=(k,y)=>k%2?1.22:lerp(2.5,2.2,beta(y)),r=1.5,n=near?5:2;
    const row=y=>{
      const a=wide(c,y),b=wide(next,y),out=[];
      const left=(d,o)=>out.push(at(c,1,y,o,-d)),right=(d,o)=>out.push(at(next,-1,y,o,d));
      left(a,-1.75);left(a,.26);left(a-.14,.4);
      if(near && !(c%2)) { left(a*.66,.4);left(a*.66-.08,.22);left(a*.66-.2,.22);left(a*.66-.28,.4); }
      for(let j=0;j<=n;j++) {
        // Both faces know this arc; halfway round it goes over from one to the other.
        const t=j/n*Math.PI/2;
        if(t<Math.PI/4+.01) left(r-(r+.4)*Math.sin(t),-r+(r+.4)*Math.cos(t));
        else right(r-(r+.4)*Math.cos(t),-r+(r+.4)*Math.sin(t));
      }
      if(near && next%2===0) { right(b*.66-.28,.4);right(b*.66-.2,.22);right(b*.66-.08,.22);right(b*.66,.4); }
      right(b-.14,.4);right(b,.26);right(b,-1.75);
      return out;
    };
    const ys=[-1,LO-3];
    for(let i=0,k=near?8:4;i<=k;i++) ys.push(lerp(LO,HI,i/k));
    ys.push(TOP-ROLL);
    for(let i=1,k=near?4:1;i<=k;i++) ys.push(lerp(TOP-ROLL,OVER,i/k));
    skin(m,ys.map(row),white);
    if(!near) return;
    for(const [y0,y1] of [[3,LO-2],[HI+3,TOP-3]]) for(let y=y0;y<y1;y+=FLOOR) for(const [k,s,d] of [[c,1,-1],[next,-1,1]]) {
      if(k%2) continue;   // rounded from end to end
      const w=wide(k,y);
      skin(m,[y,y+.045].map(v=>{ const r=[at(k,s,v,.415,d*(w-.16)),at(k,s,v,.415,d*1.52)];return d<0?r:r.reverse(); }),"#8b867c",0);
    }
  }

  // ---------- the long sides: balconies ----------
  const bays=(list,e)=>[-e,...list].map((s,i)=>[s,[...list,e][i]]);
  function balconies(m,c,near) {
    const {up,low}=ribs(c);
    // The profile of a slab: a rounded, lilac-grey edge.
    const nose=near?[[0,-1.9],[0,-.2],[.12,-.04],[.34,.02],[.56,-.06],[.62,-.2],[.62,-1.9]]:[[0,-1.6],[0,0],[.62,0],[.62,-1.6]];
    const slab=(s0,s1,y)=>skin(m,nose.map(([h,o])=>[at(c,s0,y+h,o),at(c,s1,y+h,o)]),edge);
    const floors=(list,e,count,base,block)=>bays(list,e).forEach(([a,b],i)=>{
      const k=block?1:0,[L]=halves[k],wall=-1.85,w=(b-a)*L;
      if(!near) quad(m,c,a,b,block?HI-.4:base,block?TOP-3.4:LO+.4,-1.2,i%2?"#34485a":"#3b5163",2);
      for(let j=0;j<count;j++) {
        const y=base+FLOOR*j;
        slab(a,b,y);
        if(!near) continue;
        // Floor to ceiling windows, four to a bay, each its own room.
        m.at(X,FOOT,Z,(block?TURN:LOW_TURN)+(c?Math.PI:0));
        const n=4,hh=j===count-1&&block?3.35:FLOOR-.68;
        for(let q=0;q<n;q++) {
          const u=(a+(q+.5)*(b-a)/n)*L,night=hash2(j*13+q+i*5,c+k*3)<.2;
          m.pane(w/n-.09,hh,night?"#cdb68c":q%3?"#5b7883":"#4c6672",u,y+.64,DEEP+wall,{trim:5,glow:night?NIGHT:0});
          m.box(.07,hh,.08,"#22272b",u-w/n/2,y+.64,DEEP+wall+.05);
        }
        m.at(X,FOOT,Z,0);
        skin(m,[[at(c,a,y+.6,-.16),at(c,b,y+.6,-.16)],[at(c,a,y+1.62,-.16),at(c,b,y+1.62,-.16)]],"#9db4bf",2);
        for(let q=1;q<5;q++) { const s=lerp(a,b,q/5);skin(m,[y+.62,y+1.6].map(v=>[at(c,s,v,-.15,-.012),at(c,s,v,-.15,.012)]),"#e3e8e8",0); }
      }
    });
    floors(up,.93,18,U0,true);
    if(near) for(const [a,b] of bays(up,.93)) quad(m,c,a,b,HI-.3,U0,-1.7,"#41596a",2);   // one window row below the lowest slab
    floors(low,.92,7,S0-7*FLOOR,false);
    for(const [a,b] of bays(low,.92)) slab(a,b,S0);
    // Under the roof: a tall row of glass, then white fins that roll over a dark louvre.
    const t=U0+17*FLOOR+4;
    for(const [a,b] of bays(up,.93)) {
      skin(m,(near?[t-.25,t+1.6,TOP-ROLL,TOP-ROLL*.45,OVER-.1]:[t-.25,TOP-ROLL,OVER-.1]).map(y=>[at(c,a,y,-.5),at(c,b,y,-.5)]),dark,0);
      for(let q=1;q<=4;q++) {
        const s=lerp(a,b,q/5);
        if(near) band(m,c,[t-.15,t+.2,TOP-ROLL,TOP-ROLL*.66,TOP-ROLL*.33,TOP,OVER].map((y,i)=>[s,y,i?.19:.1]),near,{shape:[[-1,-.5],[-1,.16],[-.4,.3],[.4,.3],[1,.16],[1,-.5]]});
        else skin(m,[t,TOP-ROLL,TOP-ROLL*.5,OVER].map(y=>[at(c,s-.01,y,.2),at(c,s+.01,y,.2)]),white,0);
      }
    }
  }
  // ---------- the foot on the long sides ----------
  // Glass floors between the legs with bands of louvres. On the square the
  // glass draws back behind the legs in a curve.
  const inset=c=>c?[[0,-1.9],[4.1,-1.9],[16.5,-1.2]]:[[0,-2.9],[4.1,-2.9],[7.4,-2.8],[9.4,-2.2],[11.4,-1.5],[13.6,-.95],[16.5,-.8]];
  const PASS=[-4.2,4.2];   // the way through under the tower, along the long side
  function foot(m,c,near) {
    const {low}=ribs(c),curve=inset(c);
    const out=y=>{ let i=1;while(i<curve.length-1 && y>curve[i][0]) i++;const [a,p]=curve[i-1],[b,q]=curve[i];return lerp(p,q,clamp((y-a)/(b-a),0,1)); };
    bays(low,.92).forEach(([a,b],i)=>{
      const ys=curve.map(p=>p[0]).filter(y=>i!==2||y>=4.1);
      skin(m,ys.map(y=>[at(c,a,y,out(y)),at(c,b,y,out(y))]),["#2c4450","#345060","#2f4956","#375463","#2b424e"][i],2);
      if(near) for(let q=1;q<5;q++) { const s=lerp(a,b,q/5);for(let j=1;j<ys.length;j++) m.beam(at(c,s,ys[j-1],out(ys[j-1])+.03),at(c,s,ys[j],out(ys[j])+.03),.035,"#14181b"); }
      for(const [y0,y1] of [[3.9,4.7],[9.6,10.6],[15.4,16.5]]) {
        const o=Math.max(out(y0),out(y1))+.1;
        skin(m,[[at(c,a,y0,o),at(c,b,y0,o)],[at(c,a,y1,o),at(c,b,y1,o)]],dark,0);
        if(near) for(let y=y0+.1;y<y1-.05;y+=.19) skin(m,[y,y+.07].map(v=>[at(c,a,v,o+.05),at(c,b,v,o+.05)]),slat,0);
      }
    });
  }
  // ---------- the short sides: strips of blue glass between broad ribs ----------
  function strips(m,c,near) {
    const gaps=bays(ribs(c).up,.95).map(([a,b])=>(a+b)/2);
    for(const [y0,y1] of [[-1,LO+.6],[HI-.2,TOP-1.2]]) for(const s of near?gaps:[0]) {
      const w=near?.075:.9;
      quad(m,c,s-w,s+w,y0,y1,-.12,near?"#24507f":"#3f638a",2);
      if(near) for(let y=y0+1.2;y<y1;y+=FLOOR/2) quad(m,c,s-w,s+w,y,y+.07,-.08,"#121a24",0);
    }
    // The flat top of the short sides.
    skin(m,[[TOP-1.25,-1],[TOP-1.25,.3],[TOP-ROLL+.9,.3],[OVER,.3]].map(([y,o])=>[at(c,-.93,y,o),at(c,.93,y,o)]),white);
  }

  function shell(m,near) {
    m.at(X,FOOT,Z,0);
    const k=near?6:3;
    for(let c=0;c<4;c++) {
      const kind=ribs(c),{up,low,w}=kind,square=c===0;
      if(c%2) strips(m,c,near);else { balconies(m,c,near);foot(m,c,near); }
      behind(m,c,near,false);
      if(square) terrace(m,near);else behind(m,c,near,true);
      for(const s of up) {
        const head=c%2?[[s,TOP-.9,w]]:[[s,TOP-ROLL,w],[s,TOP-ROLL*.66,w],[s,TOP-ROLL*.3,w],[s,OVER,w]];
        const path=square?[[s,HI-.4,w],...head]:[...fan(s,kind,k),...head];
        band(m,c,path,near);
        if(near) { joints(m,c,s,w,HI+4.4,TOP-3);lit(m,c,path); }
      }
      for(const s of low) {
        const path=[[s,-1,w],...mirror(fan(-s,kind,k))];
        band(m,c,path,near);
        if(near) { joints(m,c,s,w,2.4,LO-4);lit(m,c,path); }
      }
      if(square) {
        // The level beam over the terrace.
        const row=(y,o)=>Array.from({length:7},(_,i)=>at(c,lerp(-.86,.95,i/6),y,o));
        skin(m,[row(HI-1,-1),row(HI-1,.3),row(HI-.9,.42),row(HI-.1,.42),row(HI,.3),row(HI,-1.7)],white);
      }
      const path=sweep(c,near?9:4);
      band(m,c,path,near);
      if(near) lit(m,c,path);
      corner(m,c,near);
    }
    // The floor over the way through, and the dark glass of the two feet beside it.
    m.at(X,FOOT,Z,LOW_TURN);
    m.box(43,.5,16.8,"#c9c4ba",0,4.1,-1.2,{trim:3});
    for(const [u,r] of [[PASS[0],1],[PASS[1],-1]]) {
      m.pane(17.2,4.1,"#33454e",u,0,-1.6,{ry:r*Math.PI/2,glow:2});
      for(let i=0;near&&i<8;i++) m.box(.1,4.1,.08,"#14181b",u+r*.04,0,-9.6+i*2.3);
    }
    for(let i=0;i<5;i++) m.box(.16,.05,1.3,"#fff1cf",0,4.04,-8+i*3.3,{glow:NIGHT});
    // Inner columns behind the legs on the square.
    for(const s of ribs(0).low) m.box(1,4.4,1,white,s*LOW_LONG,-.6,DEEP-2.5,{trim:3});
  }

  // ---------- the roof ----------
  // Plan of the roof: u towards Mercury House, v towards the square.
  const house={u:.4,v:-.1,w:18.2,d:3.7,h:4.1}, platform={u:LONG-1.4,v:4.3,out:4.7,r:3.9};
  function roof(m,near) {
    m.at(X,FOOT+TOP,Z,TURN);
    const {u,v,w,d,h}=house;
    m.floor(2*LONG-3.4,2*DEEP-3.4,"#d6d1c6",0,.02,0,{trim:3});
    // A long white house with scalloped ends, whose roof is a sun deck.
    const cut=1.5,scallops=e=>near?Array.from({length:9},(_,i)=>[e*(w-.22*Math.abs(Math.sin(i*Math.PI/2))),e*lerp(d-cut,-d+cut,(i+1)/10)]):[];
    const plan=(y,o)=>[[-w+cut,d+o],[w-cut,d+o],[w+o,d-cut],...scallops(1).map(([a,b])=>[a+o,b]),[w+o,-d+cut],[w-cut,-d-o],[-w+cut,-d-o],[-w-o,-d+cut],
      ...scallops(-1).map(([a,b])=>[a-o,b]),[-w-o,d-cut],[-w+cut,d+o]].map(([a,b])=>[u+a,y,v+b]);
    skin(m,[plan(0,0),plan(h-.5,0),plan(h-.12,-.14),plan(h,-.5)],white);
    m.floor(2*w-1.2,2*d-.9,"#cfc7ba",u,h-.02,v,{trim:3});
    for(const e of both) {
      // A long window on each side, narrower at the top.
      const k=m.n,rgb=rgbOf("#3c5f6c"),a=e>0?11.6:8.5,x=e>0?u-.6:u+2;
      m.room(4,6);
      for(const [p,y] of [[-a,.1],[a,.1],[a-2.6,2.9],[2.6-a,2.9]]) m.v(x+e*p,y,v+e*(d+.05),...rgb,2);
      m.t(k,k+1,k+2);m.t(k,k+2,k+3);
      if(near) for(let j=-9;j<=9;j++) { const p=j*a/10;m.box(.05,Math.min(2.8,(a-Math.abs(p))*1.05),.06,"#1b2125",x+p,.1,v+e*(d+.08)); }
      // Glass guards behind the rolled edges.
      m.box(2*LONG-5,1.08,.03,pane,0,.04,e*(DEEP-1.95));m.box(2*LONG-5,.05,.06,"#dfe3e3",0,1.12,e*(DEEP-1.95));
    }
    for(const [x,q] of [[-LONG+1.9,2*DEEP-4],[LONG-1.9,8.4]]) m.box(.03,1.08,q,pane,x,.04,x<0?0:-4);
    // The long pool towards the square, curved on its inner side.
    const P=[[-15.5,7.5],[9.5,7.5],[10.2,7.1],[9.6,6.5],[3,5.3],[-6,5],[-13,5.3],[-15.5,5.9]];
    for(const [grow,y,c,tag] of [[.22,.1,"#efece4",24],[0,.13,"#2b86ae",4]]) {
      const k=m.n,rgb=rgbOf(c);
      m.room(P.length,18);
      for(const [a,b] of P) m.v(a+Math.sign(a+3)*grow,y,b+(b>6.3?grow:-grow),...rgb,tag);
      for(let i=1;i<P.length-1;i++) m.t(k,k+i,k+i+1);
    }
    // The viewing platform: a glass floor in a dark rim, out over the corner above Mercury House.
    const {u:pu,v:pv,out,r}=platform,n=near?14:7,ring=(o,y)=>Array.from({length:n+1},(_,i)=>{ const t=Math.PI/2-i*Math.PI/n;return [pu+(out+o)*Math.cos(t),y,pv+(r+o)*Math.sin(t)]; });
    skin(m,[ring(0,-.42),ring(.16,-.3),ring(.16,-.02),ring(0,.07),ring(-.3,.07)],"#2a2426",30);
    skin(m,[ring(-.3,-.36),ring(0,-.42)],"#2a2426",30);
    skin(m,[ring(.02,.05),ring(.02,1.25)],pane,0);skin(m,[ring(0,.05),ring(0,1.25)].map(q=>q.slice().reverse()),pane,0);
    const f=m.n,rgb=rgbOf("#9fc0cc"),rim=ring(-.28,-.02);
    m.room(rim.length,rim.length*6);
    for(const p of rim) m.v(...p,...rgb,2);
    for(let i=1;i<n;i++) { m.t(f,f+i,f+i+1);m.t(f,f+i+1,f+i); }
    for(let i=1;i<4;i++) m.beam([pu,-.12,pv-r+i*r/2],[pu+out*Math.sqrt(1-(i/2-1)**2),-.12,pv-r+i*r/2],.07,"#2a2426");
    // The dark slot with a bar along the same end.
    m.box(1.3,.95,8.6,"#2d2f31",LONG-3.1,0,-3.6,{trim:3});m.box(1.5,.06,8.8,white,LONG-3.1,.95,-3.6);
    if(!near) {
      for(let j=0;j<4;j++) m.box(2.6,.25,2.6,"#d9ccb2",-2+j*4.5,2.5,-6.1,{tx:.1,tz:.1});
      return;
    }
    // Sun beds in pairs, a glass hatch and thin aerials on the sun deck.
    for(let j=0;j<6;j++) for(const e of [0,1]) {
      const x=u-14.6+j*3.7+e*1.05,z=v+.9;
      m.box(.72,.28,1.9,"#ebe7de",x,h,z,{trim:3});m.box(.72,.5,.5,"#ebe7de",x,h+.25,z-.85,{tz:.3,trim:3});
      if(!e) m.cyl(.2,.2,.3,8,"#8d8b87",x+.52,h,z-.8);
    }
    m.box(4.4,.5,2.2,"#2a2f33",u+12,h,v,{trim:3});m.floor(4,1.9,"#7f9fb0",u+12,h+.52,v,{glow:2});
    for(const x of [-16.5,1.2,15.6]) m.cyl(.03,.02,3.6,5,"#d6d7d5",u+x,h,v-2.6);
    for(const e of both) m.box(2*w-2.6,1.05,.03,pane,u,h,v+e*(d-.55));
    // The terrace towards the bank: square parasols, closed ones, tables and planters.
    for(let j=0;j<8;j++) {
      const x=-15.5+j*4.5,z=-6.1,wide=j>2&&j<7;
      m.cyl(.04,.04,2.5,6,"#e5e1d8",x,0,z);
      if(wide) m.box(2.9,.5,2.9,"#d9ccb2",x,2.35,z,{tx:.06,tz:.06,trim:3});else m.cyl(.16,.05,1.7,7,"#cbbd9f",x,1,z);
      for(const e of both) {
        m.box(.85,.05,.85,"#2e3133",x+e*1.1,.72,z);m.cyl(.05,.05,.72,6,"#2e3133",x+e*1.1,0,z);
        for(const q of both) { m.box(.46,.07,.46,"#4b4d4c",x+e*1.1,.42,z+q*.72);m.box(.46,.45,.05,"#4b4d4c",x+e*1.1,.46,z+q*.95); }
      }
    }
    for(const [x,z] of [[21.3,-6.9],[20.4,7],[-21.5,6.6],[-21.5,-6.4],[17.6,6.9]]) {
      m.box(.9,.6,.9,"#c9c4ba",x,0,z,{trim:3});
      for(let i=0;i<3;i++) m.blob(.4,.45,.4,i%2?"#5f7a45":"#6f8650",x+.2*Math.cos(i*2.4),.95,z+.2*Math.sin(i*2.4),{glow:6});
    }
    for(const [x,z] of [[19.4,5.6],[17.3,5.5]]) { m.cyl(.9,.8,.42,14,"#ece8de",x,0,z);m.cyl(.4,.4,.5,10,"#d9ccb2",x,.1,z); }
  }
  function draw(m,near) {
    const before=[m.x+m.ox,m.y,m.z+m.oz,m.ry];
    shell(m,near);roof(m,near);
    m.at(...before);
  }

  // ---------- what stops and carries people ----------
  // The outline on the map is the lower block; its foot leaves the way through open.
  const spot=(k,u,v)=>{ const [a,b]=turned[k];return [X+a*u+b*v,Z-b*u+a*v]; };
  const outline=[[-LOW_LONG,DEEP],[LOW_LONG,DEEP],[LOW_LONG,-DEEP],[-LOW_LONG,-DEEP]].map(p=>spot(0,...p));
  const solids=(()=>{
    const list=[];
    const box=(a,u,v,w,d,y0,y1,more={})=>{ const c=Math.cos(a),s=Math.sin(a);list.push({x:X+c*u+s*v,z:Z-s*u+c*v,w,d,c,s,y0:FOOT+y0,y1:FOOT+y1,cam:true,...more}); };
    for(const [a,b] of [[-LOW_LONG,PASS[0]],[PASS[1],LOW_LONG]]) box(LOW_TURN,(a+b)/2,(7.1-DEEP)/2,(b-a)/2,(7.1+DEEP)/2,-3,4.2);
    for(const s of ribs(0).low) for(const e of both) box(LOW_TURN,s*LOW_LONG,e*(DEEP-.6),.75,1,-3,4.2);
    for(const s of both) box(LOW_TURN,s*(LOW_LONG-1.3),DEEP-1.3,1.5,1.5,-3,4.2);
    box(LOW_TURN,0,-1.2,4.4,8.6,4.05,4.5);                    // the ceiling of the way through
    box(LOW_TURN,0,0,LOW_LONG+.2,DEEP+.2,4.1,TERRACE,{turns:true});
    // The blocks turn in small steps without an underside (`turns`), so whoever
    // flies up along the wall slides round. The terrace on the square stays open.
    const steps=14,rise=i=>lerp(TERRACE,HI-.9,i/steps);
    for(let i=0;i<steps;i++) {
      const t=beta(rise(i)),a=lerp(LOW_TURN,TURN,t),L=lerp(LOW_LONG,LONG,t);
      box(a,0,-3.4,L,6.6,rise(i),rise(i+1),{turns:true});
      box(a,-L*.63,0,L*.37,DEEP+.2,rise(i),rise(i+1),{turns:true});
    }
    box(TURN,6,6.5,18,3.5,HI-.9,HI-.4);                           // the ceiling of the terrace
    box(LOW_TURN,6.5,DEEP-.5,15.8,.1,TERRACE,TERRACE+1.2,{cam:false});
    box(TURN,0,0,LONG+.2,DEEP+.2,HI-.9,TOP,{turns:true});
    box(TURN,house.u,house.v,house.w,house.d,TOP,TOP+house.h);
    box(TURN,platform.u+platform.out/2-.3,platform.v,platform.out/2+.2,platform.r-.5,TOP-.4,TOP+.03);
    for(const e of both) box(TURN,0,e*(DEEP-1.95),LONG-2.5,.04,TOP,TOP+1.1,{cam:false});
    box(TURN,platform.u+platform.out,platform.v,.06,platform.r-.8,TOP,TOP+1.25,{cam:false});
    for(const e of both) box(TURN,platform.u+2.4,platform.v+e*(platform.r-.35),1.9,.05,TOP,TOP+1.25,{cam:false});
    box(TURN,LONG-3.1,-3.6,.7,4.3,TOP,TOP+1,{cam:false});
    return list;
  })();
  // The map data has the tower and its neighbours some metres out of place, traced at their leaning roofs.
  // These are their walls on the ground, by the `site` of the outline they replace.
  const near=list=>list.map(([x,z])=>[40600+x,19500+z]);
  const outlines={mercury:outline,
    house:near([[-8.2,120.8],[7.2,115.5],[8.3,119.3],[16,116.6],[19.2,117.3],[20.4,119.6],[19.7,121.4],[18.4,122.6],[23.4,139.4],[25.6,138.3],[27.7,140],[27.9,142.2],[26.8,144],[20.6,146.6],[12,135.7],[5.2,140.6],[1.5,131],[-4,133]]),
    podium:near([[-43.9,128.3],[-11.4,106.7],[-8.4,119.1],[-6.1,130],[-13.9,140.6],[-40.2,148.6]])};
  return {draw,outlines,solids,x:X,z:Z,turn:TURN,top:FOOT+TOP,foot:FOOT,spot};
})();
