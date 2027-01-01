// The junction at the top of Paceville as it stood in December 2026.
// Local plan coordinates are metres from (40600,19500), read from
// OpenStreetMap. malta/st-julians/paceville.js owns the lots and calls the façades here.
"use strict";
const piazza=(()=>{
  const X=40600,Z=19500, both=[-1,1];
  const cream="#d3c4a3",ochre="#a8895a",frame="#e6e3da",tile="#24262b",iron="#25282c",steel="#8d9499";
  const render="#c0c4c6",band="#73797d",concrete="#a5a29a",stone="#d2ab6c",pale="#ead2a0",green="#27343a";
  // The setts, from the mapped pedestrian area.
  const setts=[[25.9,66.2],[31.8,65.4],[32.7,63.6],[37.3,66.7],[42.8,70.6],[43.9,79.3],[44.3,82.9],[37.9,90.7],
    [31.8,92.5],[27.1,93.9],[25.2,88.4],[20.4,86.3],[18.3,83],[15.4,78.4],[15.8,71.3],[19.3,68.3],[23.9,64.2]];
  // How far inside the outline is this point? Negative outside.
  function edge(poly,x,z) {
    let best=99;
    for(let i=0;i<poly.length;i++) best=Math.min(best,segDist(x,z,poly[i],poly[(i+1)%poly.length]));
    return inPoly(poly,x,z)?best:-best;
  }
  // A flat shape facing +z, given as a loop of points.
  function shape(m,points,z,col,tag=0) {
    const k=m.n,rgb=rgbOf(col);
    m.room(points.length,points.length*3);
    for(const [x,y] of points) m.v(x,y,z,...rgb,tag);
    for(let i=2;i<points.length;i++) m.t(k,k+i-1,k+i);
  }
  const disc=(m,x,y,z,r,col,n=20)=>shape(m,Array.from({length:n},(_,i)=>[x+r*Math.cos(i*TAU/n),y+r*Math.sin(i*TAU/n)]),z,col);
  const text=(words,w,h,{bg="#1b1b1e",fg="#eee",font="bold 40px Arial",glow=0,border}={})=>paintSign(w,h,g=>{
    g.fillStyle=bg;g.fillRect(0,0,w,h);
    if(border){g.strokeStyle=border;g.lineWidth=4;g.strokeRect(3,3,w-6,h-6);}
    g.fillStyle=fg;g.textAlign="center";g.textBaseline="middle";g.font=font;
    words.forEach((line,i)=>g.fillText(line,w/2,h*(i+.55)/words.length,w*.92));
  },glow);

  // ---------- Seaview Apartments: the evacuated block over the old Burger King ----------
  const curtains=["#cfc6b4","#8e625b","#8093a8","#d8d4ca","#b9a688","#70788c"];
  function seaview(m,w,h,near,part,seed) {
    const g=4.2,p=(h-g)/4,bays=[];
    if(part==="front") {
      for(let i=0;i<3;i++) bays.push([-w/2+1.72+i*3.1,2.74,false]);
      bays.push([-w/2+11.1,2.5,true]);
    } else if(w>4) {
      const n=Math.floor((w-.7)/3.15),step=(w-.7)/n;
      for(let i=0;i<n;i++) bays.push([(i-(n-1)/2)*step,step-.42,i%4===(part==="wilga"?3:2)]);
    }
    m.box(w,h-g,.2,"#c3b393",0,g,0,{trim:3});
    for(let j=0;j<4;j++) {
      const y=g+j*p;
      m.box(w,1.03,.34,cream,0,y,.1,{trim:3});
      m.box(w,p-2.33,.36,ochre,0,y+2.33,.1,{trim:3});
      let last=-w/2;
      for(const [x,b] of [...bays,[w/2+.2,.4]]) {
        const from=last,to=Math.min(w/2,x-b/2);
        if(to-from>.05) m.box(to-from,1.32,.33,cream,(from+to)/2,y+1.02,.1,{trim:3});
        last=x+b/2;
      }
      bays.forEach(([x,b,door],i)=>{
        const low=door?.17:1.05,tall=2.31-low,n=door?3:4,q=b/n,home=hash2(seed+i*7,j);
        if(door) m.box(b,.95,.36,"#bfae8b",x,y+.07,.09,{trim:3});
        for(let k=0;k<n;k++) {
          const u=x+(k-(n-1)/2)*q,v=hash2(seed+i*11+k,j*5+2);
          // The flats have stood empty since August: some curtains stay.
          if(v<.42 && near) {
            const c=curtains[Math.floor(home*6)];
            m.pane(q-.05,tall,c,u,y+low,.292);
            for(let f=0;f<3;f++) m.box(.03,tall-.06,.012,rgbHex(c,.78),u+(f-1)*q*.29,y+low+.03,.298);
          } else m.pane(q-.05,tall,v>.8?"#1f2326":"#4a555c",u,y+low,.292,{trim:5});
          if(near) m.box(.05,tall,.06,frame,u-q/2+.025,y+low,.31);
        }
        if(near) {
          m.box(.05,tall,.06,frame,x+b/2-.025,y+low,.31);
          for(const e of [low,2.27]) m.box(b,.05,.07,frame,x,y+e,.31);
          if(!door) m.box(b+.1,.06,.2,"#d9cfb8",x,y+.98,.33);
        }
        if(!door) return;
        m.box(b+.36,.16,1.12,"#beb196",x,y+.02,.76,{trim:3});
        const Y=y+.18;
        m.box(b+.3,.05,.05,iron,x,Y+1.02,1.27);
        for(const e of both) m.box(.05,.05,1,iron,x+e*(b/2+.13),Y+1.02,.78);
        if(near) {
          m.box(b+.3,.04,.04,iron,x,Y+.1,1.27);
          for(let k=0;k<=14;k++) m.box(.025,1,.025,iron,x+(k/14-.5)*(b+.26),Y+.05,1.27);
          for(const e of both) for(let k=0;k<5;k++) m.box(.025,1,.025,iron,x+e*(b/2+.13),Y+.05,.42+k*.18);
        }
      });
      if(!near) continue;
      // Rust and rain run down from the sills; the odd patch of bare render.
      for(let i=0;i<w*.8;i++) {
        const u=(hash2(seed+i,j+40)-.5)*(w-.4),l=.25+.65*hash2(i,j+seed);
        m.box(.03+.09*hash2(j,i),l,.006,i%4?"#b5a27c":"#94703f",u,y+1-l,.273);
      }
      if(j%2) m.box(.9,.5,.008,"#b9b2a4",(hash2(seed,j)-.5)*w*.7,y+.3,.273,{trim:3});
    }
    m.box(w+.1,.3,.95,"#cbbd9c",0,h-.12,.22,{trim:3});
    m.box(w+.04,.62,.24,cream,0,h+.18,.05,{trim:3});
    if(near) {
      // Outdoor units and slack black cables, where the photograph has them.
      for(const [t,j] of part==="front"?[[.1,1.05],[.61,.12]]:[[.24,.1],[.7,1.1],[.45,2.1]]) {
        const x=(t-.5)*w,y=g+Math.floor(j)*p+.18;
        m.box(.82,.58,.34,"#dcd8cc",x,y,.5);
        m.cyl(.02,.02,.01,4,iron,x,y,.68);
        disc(m,x-.1,y+.29,.675,.23,"#5b5a57",14);disc(m,x-.1,y+.29,.68,.07,"#a7a49c",8);
        for(const e of both) m.beam([x+e*.3,y-.02,.28],[x+e*.3,y-.02,.68],.018,"#8b6a48");
      }
      for(const [y0,sag] of [[g+.75,.16],[g+p+.12,.1],[g+p*2+.9,.07]]) for(let k=0;k<12;k++) {
        const q=t=>[(t-.5)*w,y0+.1*Math.sin(t*9+seed)-sag*Math.sin(t*Math.PI*3)**2,.31];
        m.beam(q(k/12),q((k+1)/12),.016,iron);
      }
    }
    if(part==="front") front(m,w,h,near);
    else {
      m.box(w,g,.22,tile,0,0,.02);
      m.box(w,.3,.5,"#8f887a",0,g-.26,.18,{trim:3});
      if(w<4) return;
      const n=Math.max(2,Math.floor(w/4.6)),q=w/n;
      for(let i=0;i<n;i++) shutter(m,near,(i-(n-1)/2)*q,q-.8,3.2,.17,i%3===1?"#7c7f80":"#8f9294");
    }
  }
  const rgbHex=(col,k)=>"#"+rgbOf(col).map(v=>Math.round(v*k).toString(16).padStart(2,"0")).join("");
  function shutter(m,near,x,w,h,z,col) {
    m.box(w,h,.08,col,x,-.2,z);
    if(near) for(let y=.05;y<h-.3;y+=.14) m.box(w-.04,.022,.02,rgbHex(col,.72),x,y,z+.045);
    m.box(w+.16,.28,.24,rgbHex(col,.6),x,h-.24,z+.06);
    for(const s of both) m.box(.08,h,.14,rgbHex(col,.6),x+s*w/2,-.2,z+.03);
  }
  // The shop has been stripped since January: a bare black box where the
  // sign hung, a closed shutter, and steel props under the first floor.
  function front(m,w,h,near) {
    const L=-w/2,d=1.02;
    m.box(w,4.2,.2,"#17181b",0,0,-.02);
    m.box(w,.24,1.3,"#9b9282",0,3.98,.5,{trim:3});
    // Tiled base with pale tiles above, left and right of the doorway.
    for(const [x,q] of [[L+.95,1.5],[L+7.9,2.1],[L+10.6,2.3]]) {
      m.box(q,1.6,.18,tile,x,-.3,d-.3);m.box(q,1.72,.16,"#d9d5c8",x,1.3,d-.3);m.box(q,.28,.18,"#64262a",x,3.02,d-.3);
      if(near) {
        for(let y=.02;y<1.3;y+=.32) m.box(q,.012,.01,"#54575c",x,y,d-.205);
        for(let u=-q/2+.3;u<q/2;u+=.6) m.box(.012,1.58,.01,"#54575c",x+u,-.28,d-.205);
        for(let y=1.6;y<3;y+=.3) m.box(q,.01,.01,"#b3ae9f",x,y,d-.215);
      }
    }
    for(const x of [L+.12,L+6.5,L+9.2,L+11.95]) {
      m.box(.5,4.2,.55,tile,x,-.3,d-.18);
      if(near) for(let y=.02;y<3.9;y+=.32) m.box(.51,.012,.56,"#54575c",x,y,d-.18);
    }
    shutter(m,near,L+4.05,4.3,3.05,.3,"#85888a");
    for(let i=0;i<4;i++) m.box(4.5,.17,.36,"#2d2f34",L+4.05,-.1+i*.15,d+.72-i*.33);
    // Boarded picture window.
    m.box(1.72,2.1,.07,"#a98a5d",L+10.6,.98,d-.17,{trim:2});
    if(near) for(const x of [-.43,0,.43]) m.box(.012,2.08,.01,"#7c6240",L+10.6+x,.99,d-.13);
    // Projecting fascia: its lettering is gone and the panel has faded.
    m.box(6.5,1.24,1.18,"#1c1d20",L+3.3,3.02,d+.36);
    m.box(4.25,1.22,.72,"#1c1d20",L+8.55,3.02,d+.1,{ry:-.06});
    m.box(5.6,.92,.03,"#6f2f2d",L+3.3,3.18,d+.965,{trim:3});
    if(near) for(let i=0;i<11;i++) m.box(.05+.2*hash2(i,3),.03+.5*hash2(i,5),.008,i%2?"#7f4540":"#5b2826",L+.9+i*.47,3.3+.1*hash2(i,6),d+.985);
    // Green iron door with an obscured fanlight.
    m.box(1.72,2.62,.1,"#24473a",L+13,-.2,.18);
    m.pane(1.7,1.4,"#646863",L+13,2.5,.2,{trim:3});
    if(near) {
      m.box(.03,2.6,.06,"#14291f",L+13,-.2,.23);
      for(const e of both) for(const y of [.2,1.1]) m.box(.62,.78,.04,"#2f5a49",L+13+e*.42,y,.22);
      m.box(.05,1.4,.08,"#8e8f8a",L+13,2.5,.22);
    }
    for(const x of [L+1.6,L+3.2,L+4.9,L+6]) prop(m,x,-.2,d+1.08,3.22);
    for(const x of [L+9.9,L+12.2]) prop(m,x,-.2,1.05,4.38);
    if(!near) return;
    // The crack runs from the shop up to the roof.
    let u=L+6.36,y=4.25;
    for(let i=0;y<h-.1;i++) {
      const v=L+6.36+.13*(hash2(i,81)-.5),t=Math.min(h,y+.24+.3*hash2(i,82));
      m.beam([u,y,.29],[v,t,.29],.008+.012*hash2(i,83),"#3a322a");u=v;y=t;
    }
  }
  function prop(m,x,y,z,h) {
    m.box(.2,.02,.2,steel,x,y,z);m.cyl(.034,.034,h*.6,6,"#a6452f",x,y,z);
    m.cyl(.026,.026,h*.42,6,steel,x,y+h*.58,z);m.box(.2,.02,.2,steel,x,y+h-.02,z);
    m.cyl(.055,.055,.07,6,steel,x,y+h*.58,z);
  }

  // ---------- the grey two-storey corner between Dragunara and Wilġa ----------
  let signs;
  function lettering() {
    return signs??={
      mint:text(["Peppermint Park"],256,48,{bg:"#131315",fg:"#d0302f",font:"italic bold 33px 'Brush Script MT','Snell Roundhand',cursive",glow:.7}),
      hostel:text(["PV HOSTEL"],128,44,{bg:"#e2b53a",fg:"#1f1d1a",font:"bold 20px Arial",glow:.3}),
      way:text(["My Way"],128,44,{bg:"#a3231f",fg:"#fff4d8",font:"italic bold 28px Georgia",glow:.75}),
      luke:text(["LUKE'S KEBAB"],160,44,{bg:"#1d3d2c",fg:"#f4d469",font:"bold 20px Arial",glow:.7}),
      danger:text(["PERIKLU","KEEP OUT"],80,48,{bg:"#f2c21a",fg:"#161616",font:"bold 15px Arial",border:"#161616"}),
      closed:text(["ROAD CLOSED","TRIQ MAGĦLUQA"],144,48,{bg:"#c5201f",fg:"#fff",font:"bold 15px Arial",border:"#fff"}),
      tow:text(["NO PARKING","EXCEPT POLICE","VEHICLES"],64,48,{bg:"#eceae3",fg:"#26334f",font:"bold 9px Arial"})
    };
  }
  function corner(m,w,h,near,side) {
    const low=3.35,L=-w/2;
    m.box(w,h-low,.3,render,0,low,.02,{trim:3});
    m.box(w+.16,.3,.52,band,0,h-1.55,.1,{trim:3});m.box(w+.08,.14,.4,"#8d9396",0,h-1.75,.08,{trim:3});
    m.box(w+.12,.16,.42,"#969c9f",0,h-.12,.06,{trim:3});
    m.box(w,low+.6,.24,"#1d1e21",0,-.6,.04);
    // Continuous flat canopy, black, a little deeper over the doors.
    m.box(w+.5,.42,1.5,"#151618",0,low-.2,.78);
    if(near) m.box(w+.5,.03,1.52,"#3a3c40",0,low+.2,.78);
    const n=Math.max(2,Math.round(w/3.1)),q=w/n;
    if(side==="chamfer") {
      // Glazed terrace over the entrance and the old bar's lettering.
      for(let i=0;i<3;i++) {
        m.box(2.05,1.02,.03,"#a9bdbb",(i-1)*2.12,low+.26,1.42);
        if(near) for(const e of both) m.box(.05,1.12,.06,"#3b4044",(i-1)*2.12+e*1.04,low+.22,1.42);
      }
      m.box(6.4,.05,.07,"#3b4044",0,low+1.28,1.42);
      m.box(2.1,1.9,.05,"#7b8184",0,low+1.35,.19,{trim:3});
      if(near) for(let k=0;k<4;k++) m.box(.09,.09,.16,"#2a2c2f",-.9+k*.6,low+3.1,.24);
    } else {
      // Blocked openings, a small window and downpipes on the long sides.
      for(let i=0;i<n;i++) {
        const x=(i-(n-1)/2)*q,v=hash2(i,side==="wilga"?5:9);
        if(v<.45) m.box(1.1,2.3,.05,"#a2a8ab",x,low+.75,.18,{trim:3});
        else if(v<.8) { m.pane(.75,1.35,"#3c464d",x,low+1.2,.2,{trim:5});m.box(.95,.1,.2,"#d5d8d8",x,low+1.1,.22); }
        if(near && i%2) m.cyl(.045,.045,h-low-1.7,6,"#c9cccc",x+q*.42,low+.2,.26);
      }
      if(near) for(let k=0;k<10;k++) {
        const y=t=>h-2.05-.14*Math.sin(t*Math.PI*5)**2;
        m.beam([L+w*k/10,y(k/10),.24],[L+w*(k+1)/10,y((k+1)/10),.24],.014,iron);
      }
    }
    for(let i=0;i<n;i++) {
      const x=(i-(n-1)/2)*q,open=i%3!==1;
      if(side==="wilga" && x>L+w*.62) {
        // Take-away counters: lit fascia, menu boards and a steel counter.
        m.pane(q-.3,1.75,"#f0c987",x,.98,.2,{trim:5,glow:NIGHT});
        m.box(q-.2,.98,.5,"#b9bdc0",x,-.05,.32);m.box(q-.12,.06,.66,"#d9dcdd",x,.93,.38);
        for(let k=0;k<3&&near;k++) m.box(.62,.42,.03,["#d3542f","#e7b13d","#efe6d2"][k],x+(k-1)*.74,2.3,.26,{glow:NIGHT});
        continue;
      }
      if(open) {
        m.pane(q-.5,2.5,"#2b3136",x,.1,.18,{trim:5});
        if(near) for(const e of [-.5,0,.5]) m.box(.05,2.5,.06,"#0f1012",x+e*(q-.5),.1,.2);
      } else for(let k=0;k<6;k++) m.box(q-.5,.24,.05,k%2?"#a3a6a8":"#4b4e52",x,.2+k*.44,.18);
    }
  }
  function cornerRoof(m,near,top) {
    m.at(X+52.4,top,Z+66.8,-.12);
    m.box(9,2.9,8,"#dccdb0",3,0,-1,{trim:3});m.box(5,2.1,5,"#d9bfae",-4,0,2.4,{trim:3});
    m.box(9.3,.2,8.3,"#e9dfc8",3,2.9,-1,{trim:3});
    for(const [x,z,c] of [[5,-2,"#3a6fb0"],[3.6,-2,"#3a6fb0"],[-4.4,2,"#c9cbc9"]]) { m.cyl(.55,.5,1.15,near?10:6,c,x,x>0?3.5:2.5,z);m.box(1.2,.5,1.2,"#9b978d",x,x>0?3:2.1,z); }
    if(near) for(let i=0;i<4;i++) m.box(.85,.62,.36,"#d8d8d2",-6+i*1.2,.1,-2.3);
  }

  // ---------- Mercury House, 1903 ----------
  function opening(m,near,x,y,w,h,arched,shut) {
    const r=w/2,z=.17;
    if(arched) {
      const arc=(q,k)=>Array.from({length:k+1},(_,i)=>[x+q*Math.cos(i*Math.PI/k),y+h+q*Math.sin(i*Math.PI/k)]);
      m.pane(w,h,"#33454a",x,y,z,{trim:5});shape(m,arc(r,near?12:6),z,"#33454a");
      const p=arc(r+.13,near?12:6);
      for(let i=1;i<p.length;i++) m.beam([...p[i-1],z+.04],[...p[i],z+.04],.095,pale);
      m.box(.26,.44,.24,pale,x,y+h+r-.02,z+.03,{trim:3});
      for(const e of both) m.box(.2,h,.16,pale,x+e*(r+.12),y,z+.02,{trim:3});
      if(near) {
        for(const e of both) m.box(.07,h+r*.5,.05,green,x+e*r*.93,y,z+.03);
        m.box(.07,h+r,.05,green,x,y,z+.03);
        for(let k=1;k<5;k++) m.box(w,.035,.04,green,x,y+h*k/4-.02,z+.03);
      }
    } else {
      m.pane(w,h,"#33454a",x,y,z,{trim:5});
      m.box(w+.4,.16,.2,pale,x,y+h,z+.02,{trim:3});
      for(const e of both) {
        m.box(.17,h,.15,pale,x+e*(r+.09),y,z+.01,{trim:3});
        if(shut) {
          m.box(r*.96,h,.06,green,x+e*(r*1.5+.08),y,z+.13);
          if(near) for(let k=1;k<13;k++) m.box(r*.8,.02,.02,"#1f392f",x+e*(r*1.5+.08),y+h*k/13,z+.165);
        }
      }
      if(near) { m.box(.06,h,.05,green,x,y,z+.03);m.box(w,.05,.05,green,x,y+h*.68,z+.03); }
    }
    m.box(w+.55,.14,.36,pale,x,y-.14,z+.05,{trim:3});
  }
  function balustrade(m,near,w,y,z) {
    m.box(w,.16,.34,pale,0,y,z,{trim:3});m.box(w+.06,.13,.36,pale,0,y+.73,z,{trim:3});
    for(const e of both) m.box(.34,.86,.36,pale,e*(w/2-.1),y,z,{trim:3});
    if(!near) { m.box(w,.6,.08,"#c9ad7c",0,y+.14,z);return; }
    const n=Math.max(2,Math.round((w-.5)/.27));
    for(let i=0;i<n;i++) {
      const x=(i+.5)*(w-.5)/n-(w-.5)/2;
      m.cyl(.05,.085,.24,6,pale,x,y+.16,z,{cap:false});m.cyl(.085,.045,.34,6,pale,x,y+.4,z,{cap:false});
    }
  }
  function house(f,m,near,base,top) {
    const before=[m.x+m.ox,m.y,m.z+m.oz,m.ry],p=f.pts,round=new Set([3,4,5,6,8,9,10,11]);
    const faces=THREE.ShapeUtils.triangulateShape(p.map(([x,z])=>new THREE.Vector2(x,z)),[]);
    const area=p.reduce((a,[x,z],i)=>a+x*p[(i+1)%p.length][1]-z*p[(i+1)%p.length][0],0),way=area<0?1:-1;
    const floor=Math.min(...p.map(q=>groundH(...q))),deck=top-f.parapet,H=deck-floor,mid=H*.51;
    m.at(p[0][0],deck,p[0][1],0);
    const k=m.n;
    m.room(p.length,faces.length*3);
    for(const [x,z] of p) m.v(x-p[0][0],0,z-p[0][1],...rgbOf("#8898a3"),12);
    for(const [a,b,c] of faces) m.t(k+a,k+c,k+b);
    for(let i=0;i<p.length;i++) {
      const [a,b]=p[i],[c,d]=p[(i+1)%p.length],w=Math.hypot(c-a,d-b);
      m.at((a+c)/2,floor,(b+d)/2,Math.atan2(way*(b-d),way*(c-a)));
      m.box(w+.04,H+1.2,.26,stone,0,-1.2,0,{trim:1});
      m.box(w+.16,.5,.4,"#bf985c",0,-.1,.02,{trim:1});
      m.box(w+.16,.2,.44,pale,0,mid-.1,.03,{trim:3});
      m.box(w+.24,.2,.5,pale,0,H-.42,.06,{trim:3});m.box(w+.44,.2,.74,pale,0,H-.2,.1,{trim:3});
      balustrade(m,near,w,H,.06);
      if(near && i<9) m.box(w-.3,1.25,.04,"#a9bfc6",0,H+.1,-1.1,{glow:2});   // the glass guard of the roof terrace
      if(i===0) lounge(m,near,H);
      if(round.has(i)) {
        const q=Math.min(1.2,w*.44);
        for(const y of [1.05,mid+.95]) opening(m,near,0,y,q,1.85,true,false);
      } else if(i===7) porch(m,near,w,mid);
      else if(w>4.5) {
        const n=i===12?1:Math.max(1,Math.floor(w/4.9)),s=w/n;
        for(let j=0;j<n;j++) for(const y of [1,mid+.95]) opening(m,near,(j-(n-1)/2)*s,y,1.02,2.05,false,i===12||(j+i)%3===0&&y>2);
      }
    }
    m.at(...before);
    return true;
  }
  // The dark grey bar on the roof, under a long arch of pierced metal.
  function lounge(m,near,y) {
    const n=near?16:7,top=t=>.5+2.5*Math.pow(Math.max(0,1-Math.abs(t*1.04-.1)**2.6),.75);
    for(let i=0;i<n;i++) {
      const a=i/n*2-1,b=(i+1)/n*2-1,k=m.n,rgb=rgbOf("#6b727a"),dim=rgbOf("#454b52");
      m.room(12,18);
      for(const [t,h,z,c] of [[a,0,-1.9,dim],[b,0,-1.9,dim],[b,top(b)*.62,-1.75,dim],[a,top(a)*.62,-1.75,dim],[a,top(a)*.62,-1.65,rgb],[b,top(b)*.62,-1.65,rgb],[b,top(b),-2.1,rgb],[a,top(a),-2.1,rgb],[b,top(b)*.9,-8,rgb],[a,top(a)*.9,-8,rgb]])
        m.v(t*7.3,y+h,z,...c,c===rgb?30:2);
      for(const q of [0,4]) { m.t(k+q,k+q+1,k+q+2);m.t(k+q,k+q+2,k+q+3); }
      m.t(k+7,k+6,k+8);m.t(k+7,k+8,k+9);
    }
    m.box(14,.12,.12,"#9aa2a9",0,y+.02,-1.7);
  }
  // Four columns carry a flat balcony between the two octagonal bays.
  function porch(m,near,w,mid) {
    for(const s of both) for(const y of [1,mid+.95]) opening(m,near,s*(w/2-2.3),y,1.05,2.1,false,false);
    opening(m,near,0,mid+.62,1.15,1.95,true,false);
    m.box(1.7,2.95,.1,"#5a3522",0,0,.17,{trim:2});m.box(2.1,.2,.3,pale,0,2.95,.2,{trim:3});
    if(near) for(const e of both) for(const y of [.25,1.5]) m.box(.62,1.05,.05,"#6d432c",e*.4,y,.21,{trim:2});
    for(const e of both) m.box(.16,2.95,.26,pale,e*.95,0,.2,{trim:3});
    m.box(6.9,.25,2.9,"#cbb68c",0,-.12,1.4,{trim:3});  // level with the paving, which carries Emma here
    for(const x of [-3,-1.05,1.05,3]) {
      m.box(.48,.25,.48,pale,x,.13,2.45,{trim:3});m.cyl(.19,.155,mid-.98,near?14:7,"#eee0bd",x,.36,2.45,{glow:24});
      m.box(.46,.16,.46,pale,x,mid-.64,2.45,{trim:3});
    }
    for(const x of [-3,3]) m.box(.4,mid-.55,.2,pale,x,.13,.16,{trim:3});
    m.box(6.9,.42,2.9,pale,0,mid-.5,1.4,{trim:3});m.box(7.2,.14,3.1,"#f1dfb6",0,mid-.1,1.4,{trim:3});
    m.box(7,.5,.05,"#cdb27f",0,mid+.05,2.72);m.box(7.1,.1,.2,pale,0,mid+.55,2.72,{trim:3});
  }

  // ---------- street works, posts and signs ----------
  const put=(x,z,fn,ry=0)=>W3D.put(X+x,Z+z,m=>fn(m,true),m=>fn(m,false),{ry});
  // Concrete blocks and mesh fencing between two points of the plan.
  function cordon(a,b,notice) {
    const l=Math.hypot(b[0]-a[0],b[1]-a[1]),ry=Math.atan2(a[1]-b[1],b[0]-a[0]),n=Math.max(1,Math.round(l/2.3)),q=l/n;
    for(let i=0;i<n;i++) {
      const t=(i+.5)/n,x=lerp(a[0],b[0],t),z=lerp(a[1],b[1],t);
      put(x,z,(m,near)=>{
        const turnBy=.05*(hash2(i,x)-.5);
        m.box(1.5,.74,.74,concrete,0,-.06,.1,{trim:3,ry:turnBy});
        if(hash2(i,z)<.4) m.box(1.45,.72,.72,"#b2afa6",.1,.69,.1,{trim:3,ry:-turnBy*2});
        for(const y of [.12,2.02]) m.box(q-.06,.045,.045,steel,0,y,-.62);
        for(const e of both) m.box(.045,1.95,.045,steel,e*(q/2-.05),.1,-.62);
        m.box(.62,.13,.24,"#c9c6bd",q/2,0,-.62);
        if(near) for(let k=1;k<18;k++) m.box(.011,1.9,.011,"#a5abae",(k/18-.5)*q,.12,-.62);
        if(near) for(let k=1;k<7;k++) m.box(q-.1,.011,.011,"#a5abae",0,.12+k*.27,-.62);
        if(i===notice) m.sign(lettering().danger,.95,.57,0,1.15,-.58);
      },ry);
    }
    const [dx,dz]=turn(0,-.2,ry),y=groundH(X+(a[0]+b[0])/2,Z+(a[1]+b[1])/2);
    W3D.block(X+(a[0]+b[0])/2+dx,Z+(a[1]+b[1])/2+dz,l,1.2,ry,y-.6,y+2,false);
  }
  function noEntry(x,z,ry) {
    put(x,z,m=>{
      m.cyl(.038,.038,2.75,7,"#8a9094",0,-.1);
      m.cyl(.03,.03,.02,5,"#8a9094",0,2.3,0);
      disc(m,0,2.42,.05,.32,"#eceae4");disc(m,0,2.42,.056,.3,"#b81d22");
      m.box(.42,.09,.01,"#f3f1ec",0,2.375,.062);
    },ry);
    W3D.round(X+x,Z+z,.09,2.6);
  }
  function post(x,z,ry,camera) {
    put(x,z,(m,near)=>{
      m.cyl(.105,.075,6.3,near?10:6,"#82888c",0,-.1);m.box(.24,.5,.24,"#767c80",0,-.1);
      m.box(.95,.09,.42,"#5f6569",0,6.2,.24,{tz:.8});m.box(.7,.025,.3,"#ffe3a8",0,6.18,.26,{glow:NIGHT});
      if(camera) {
        m.box(.46,.72,.2,"#d8d7cf",0,3.1,.17);m.beam([0,5.3,0],[0,5.3,.5],.03,"#e2e2de");
        m.blob(.15,.17,.15,"#e8e8e4",0,5.1,.52,{rough:0});m.blob(.1,.1,.1,"#17181a",0,5,.52,{rough:0});
      } else m.sign(lettering().tow,.5,.45,0,2.3,.11);
    },ry);
    W3D.round(X+x,Z+z,.13,6);
    W3D.streetLamp(X+x,groundH(X+x,Z+z)+6.05,Z+z,{r:14});
  }
  // Painted ply hoarding round a closed building site.
  function hoarding(points,col) {
    for(let i=1;i<points.length;i++) {
      const [a,b]=points[i-1],[c,d]=points[i],l=Math.hypot(c-a,d-b),ry=Math.atan2(b-d,c-a),n=Math.ceil(l/2.44),q=l/n;
      for(let j=0;j<n;j++) put(lerp(a,c,(j+.5)/n),lerp(b,d,(j+.5)/n),(m,near)=>{
        m.box(q-.02,2.95,.05,col,0,-.5,0,{trim:3});m.box(q,.09,.12,rgbHex(col,.7),0,2.42,0);
        if(near) for(const e of both) m.box(.012,2.9,.06,rgbHex(col,.62),e*q*.25,-.5,.002);
        if(j===1) for(const e of both) m.sign(lettering().danger,1.05,.63,0,1.1,e*.04,{ry:e>0?0:Math.PI});
      },ry);
      const y=groundH(X+(a+c)/2,Z+(b+d)/2);
      W3D.block(X+(a+c)/2,Z+(b+d)/2,l,.2,ry,y-2,y+2.5,false);
    }
  }
  // Bare earth over a cleared plot, following the terrain.
  function earth(points,col) {
    const xs=points.map(p=>p[0]),zs=points.map(p=>p[1]),x0=Math.min(...xs),z0=Math.min(...zs);
    const cx=Math.round((x0+Math.max(...xs))/2),cz=Math.round((z0+Math.max(...zs))/2);
    const lay=known(points,.09,(m,rise)=>mesh(m,points,cx,cz,1,rise,col,0));
    W3D.put(X+cx,Z+cz,lay,lay,{y:0});
  }
  // The drawn height of a paved shape and the height that carries Emma are one number.
  function known(points,rise,draw) {
    W3D.skin(points.map(([x,z])=>[X+x,Z+z]),rise);
    return m=>draw(m,rise);
  }
  // Lay a paved shape on the terrain. Each terrain triangle is cut to the
  // outline, so the edge is a clean line at any grid size.
  function mesh(m,poly,cx,cz,step,rise,col,tag) {
    const xs=poly.map(p=>p[0]),zs=poly.map(p=>p[1]),x0=Math.floor(Math.min(...xs)),z0=Math.floor(Math.min(...zs));
    const cut=(points,[a,b],[c,d])=>{
      const out=[],side=([x,z])=>(c-a)*(z-b)-(d-b)*(x-a);
      points.forEach((p,i)=>{
        const q=points[(i+1)%points.length],u=side(p),v=side(q);
        if(u>=0) out.push(p);
        if(u>=0!==v>=0) out.push([lerp(p[0],q[0],u/(u-v)),lerp(p[1],q[1],u/(u-v))]);
      });
      return out;
    };
    const rgb=rgbOf(col);
    for(let z=z0;z<Math.max(...zs);z+=step) for(let x=x0;x<Math.max(...xs);x+=step) {
      const d=edge(poly,x+step/2,z+step/2);
      if(d<-step*.75) continue;
      for(const tri of [[[x,z],[x+step,z],[x,z+step]],[[x+step,z],[x+step,z+step],[x,z+step]]]) {
        let part=tri;
        if(d<step*.75) { part=poly;for(let i=0;i<3&&part.length;i++) part=cut(part,tri[i],tri[(i+1)%3]); }
        if(part.length<3) continue;
        const k=m.n,faces=part===tri?[[0,1,2]]:THREE.ShapeUtils.triangulateShape(part.map(p=>new THREE.Vector2(...p)),[]);
        m.room(part.length,faces.length*3);
        for(const [u,v] of part) m.v(u-cx,groundH(X+u,Z+v)+rise,v-cz,...rgb,tag);
        for(const [a,b,c] of faces) {
          const [p,q,r]=[part[a],part[b],part[c]],turned=(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0])>0;
          m.t(k+a,k+(turned?c:b),k+(turned?b:c));
        }
      }
    }
  }
  // Two take-aways side by side in the ground floor of the flats next to the grey corner: Triq il-Wilġa 5 and its neighbour.
  function takeaways() {
    const [a,b,c,d]=[60.5,76.4,73,77.8],ry=Math.atan2(b-d,c-a),l=Math.hypot(c-a,d-b);
    [["way",3.2,"#a3231f","#f2ead8"],["luke",6.3,"#1d3d2c","#e8c45a"]].forEach(([name,at,ink,pale],k)=>{
      const x=lerp(a,c,at/l),z=lerp(b,d,at/l),w=2.96,G=[-1.4,0,1.4].map(u=>groundH(X+x+u,Z+z+u*.11)),low=Math.min(...G),y=Math.max(...G);
      const front=near=>m=>{
        const f=y-low;
        m.box(w,3.7+f,.3,ink,0,-.3,.12);m.box(w-.4,2.45,.06,"#2b2420",0,f+.06,.26);
        m.pane(w-.5,1.42,"#f3cd8e",0,f+1.05,.3,{trim:5,glow:NIGHT});
        m.box(w-.42,.98+f,.42,"#b9bdc0",-.0,-.02,.42);m.box(w-.34,.06,.56,"#dfe2e3",0,f+.95,.45);
        m.sign(lettering()[name],w-.2,.6,0,f+2.5,.34);
        if(near) {
          for(let i=0;i<3;i++) m.box(.72,.34,.03,["#d3542f","#e7b13d","#efe6d2"][(i+k)%3],(i-1)*.8,f+2.02,.33,{glow:NIGHT});
          // The spit, the salad bowls and the glass in front of them
          m.cyl(.2,.13,.7,10,"#9a5a34",w*.3,f+1.12,.33);m.cyl(.02,.02,.95,5,"#c9cdd0",w*.3,f+1.04,.33);
          for(let i=0;i<4;i++) m.cyl(.12,.09,.08,8,["#5f8f3b","#c8402f","#e8dcc0","#8a4a7a"][i],-w*.36+i*.3,f+1.01,.42);
          m.box(w*.55,.3,.02,"#9fb4b8",-w*.18,f+1.02,.64);
        }
        m.box(w+.06,.1,.34,pale,0,f+3.3,.3,{trim:3});if(near) for(const u of [-1,0,1]) m.box(.12,.05,.12,"#ffe9b8",u,f+3.25,.4,{glow:NIGHT});
      };
      maltaShops.reserve(X+x,Z+z,w/2);
      W3D.put(X+x,Z+z,front(true),front(false),{ry,y:low});
      const [p,q]=turn(0,.34,ry);W3D.block(X+x+p,Z+z+q,w,.7,ry,low-.5,y+1.1,false);
    });
  }
  function build() {
    // Lettering on the grey corner, hung along its canopy.
    for(const [a,b,list] of [[[149.6,75.1],[146.4,66.2],[["mint",0,5.2,.62]]],[[160.3,76.4],[149.6,75.1],[["hostel",-3,1.6,.55]]]]) {
      const x=(a[0]+b[0])/2-100,z=(a[1]+b[1])/2,ry=Math.atan2(b[1]-a[1],a[0]-b[0]);
      const y=Math.min(groundH(X+a[0]-100,Z+a[1]),groundH(X+b[0]-100,Z+b[1]),groundH(X+x,Z+z));
      W3D.put(X+x,Z+z,...[1,1].map(()=>m=>{ for(const [name,u,w,h] of list) m.sign(lettering()[name],w,h,u,3.36-h/2,1.56); }),{ry,y});
    }
    takeaways();
    // Dark red setts. The pattern itself is laid in the shader (tag 28).
    const lay=known(setts,.055,(m,rise)=>mesh(m,setts,30,79,1,rise,"#453f3d",28));
    W3D.put(X+30,Z+79,lay,lay,{y:0});
    // A granite strip hides the cut edge; it stands up as a kerb by the shops.
    const raised=new Set([0,4,6,14]);
    setts.forEach(([a,b],i)=>{
      const [c,d]=setts[(i+1)%setts.length],l=Math.hypot(c-a,d-b),n=Math.max(1,Math.round(l/.9)),ry=Math.atan2(b-d,c-a);
      for(let j=0;j<n;j++) {
        const x=lerp(a,c,(j+.5)/n),z=lerp(b,d,(j+.5)/n);
        const slope=(groundH(X+lerp(a,c,(j+1)/n),Z+lerp(b,d,(j+1)/n))-groundH(X+lerp(a,c,j/n),Z+lerp(b,d,j/n)))/2;
        put(x,z,m=>{
          const h=raised.has(i)?.13:.07,k=l/n/2;
          m.beam([-k,h-.12-slope,0],[k,h-.12+slope,0],raised.has(i)?.17:.13,j%2?"#a29c92":"#98928a");
        },ry);
      }
    });
    // Washingtonia palms with a skirt of dead leaves under the crown.
    for(const [x,z,H] of [[46.3,82.7,7.7],[35.9,97.4,7.2],[46.6,74.3,5.6],[44.9,67.3,6],[46.4,60.6,6.3],[50.4,52.6,6.1]]) {
      W3D.put(X+x,Z+z,m=>{ m.box(1.15,.1,1.15,"#8c8579",0,-.03,0,{trim:3});m.box(.92,.1,.92,"#4b3d30",0,-.01,0); });
      maltaCanopy.plant("fan",X+x,Z+z,H);
      W3D.round(X+x,Z+z,.3,H);
    }
    // Concrete blocks and fencing keep people away from the empty block.
    cordon([44.8,83.8],[35.7,95.2],2);cordon([59.2,83.1],[46.9,82],1);
    // Wilġa is shut to cars beside it. People walk round the ends.
    put(49.6,78.9,(m,near)=>{
      for(const e of both) {
        m.box(1.5,.5,.4,e>0?"#c33327":"#e9e6de",e*.8,-.04,0,{tx:.94,tz:.6});m.box(1.4,.36,.24,e>0?"#c33327":"#e9e6de",e*.8,.45,0);
      }
      m.sign(lettering().closed,1.5,.56,0,1.02,.05);m.sign(lettering().closed,1.5,.56,0,1.02,-.05,{ry:Math.PI});
      if(near) for(const e of both) { m.box(.05,.9,.05,steel,e*.7,.7,0);m.blob(.09,.1,.09,"#f0a02a",e*.7,1.68,0,{rough:0,glow:NIGHT}); }
    },-Math.PI/2+.1);
    W3D.block(X+49.6,Z+78.9,3.1,.5,-Math.PI/2+.1,groundH(X+49.6,Z+78.9)-.5,groundH(X+49.6,Z+78.9)+1.5,false);
    noEntry(46.2,76.3,-Math.PI/2);noEntry(45.3,82,-Math.PI/2);
    post(45.6,72.4,-Math.PI/2,true);post(44.4,65.3,-Math.PI/2,false);post(36.6,93,-Math.PI/2,false);
    // Black bollards along the corner and into Dragunara.
    for(const [a,b,n] of [[[43.5,72],[44.6,77],4],[[42.9,69.6],[46.3,63],5],[[47.2,61.4],[52,52.4],6],[[25.4,69.2],[21.6,68.2],3]])
      for(let i=0;i<n;i++) {
        const x=lerp(a[0],b[0],i/(n-1)),z=lerp(a[1],b[1],i/(n-1));
        put(x,z,(m,near)=>{ m.cyl(.07,.062,.82,near?9:5,"#26282b",0,-.04);m.cyl(.085,.085,.05,8,"#26282b",0,.66);m.blob(.068,.07,.068,"#26282b",0,.82,0,{rough:0}); });
        W3D.round(X+x,Z+z,.1,.9);
      }
    works();
    mercuryFront();
  }
  // The collapsed and part-demolished plots south of the empty block. The
  // reports give the street and the neighbours, not exact boundaries.
  const estilo=[[44,120],[55.2,120.4],[57.2,131.4],[46.4,131]], funland=[[52.8,157],[68,157],[72,172.6],[56.8,172.4]];
  function works() {
    for(const [plot,col,front] of [[estilo,"#2e5c86",[[55.2,120.2],[43.8,119.9],[46.2,131.1],[57.2,131.6]]],[funland,"#d9d6cc",[[68,156.8],[52.6,156.8],[56.6,172.6],[72,172.8]]]]) {
      earth(plot,plot===estilo?"#b6a27c":"#a89c88");
      hoarding(front,col);
    }
    put(62.4,165,(m,near)=>{
      // Broken slabs, bent bars and scaffold tubes behind the hoarding.
      for(let i=0;i<(near?46:16);i++) {
        const a=i*2.4,r=.5+4.6*Math.sqrt(hash2(i,3)),s=.35+.8*hash2(i,4),y=Math.max(0,1.7-r*.36);
        m.box(s*1.7,s*.42,s*1.2,["#b8ae9c","#a39a8b","#c9b894","#8f887c"][i%4],r*Math.cos(a),y*hash2(i,6),r*Math.sin(a)*1.15,{ry:a,trim:3,tx:.8,tz:.75});
      }
      for(let i=0;i<(near?16:5);i++) {
        const a=i*1.7,r=1+3.4*hash2(i,9);
        m.beam([r*Math.cos(a),.3,r*Math.sin(a)],[r*Math.cos(a)+2.2*(hash2(i,2)-.5),1.6+1.3*hash2(i,5),r*Math.sin(a)+2.2*(hash2(i,8)-.5)],i%3?.012:.026,i%3?"#7b4a30":"#9aa0a3");
      }
      m.box(6.6,4.1,.24,"#c5b48f",1.8,-.3,-6.4,{trim:1});m.box(3,2.4,.24,"#c5b48f",3.4,3.8,-6.4,{trim:1,tx:.5});
    });
  }
  // Pale stone laid in long curves between the house and the road, as
  // the 2024 aerial photograph shows it, with three round planters.
  const apron=[[22.2,96],[28.8,95.6],[31.6,103],[38.6,130.6],[40.3,136],[40.3,141.8],[33.2,141.8],[28.1,142],[27.9,139.8],[25.7,138],[23.6,139],[18.7,122.6],[20,121.5],[20.7,119.6],[19.4,117],[16,116.3],[8.5,118.9],[7.4,115.2],[2,113.6],[4,107]];
  function mercuryFront() {
    W3D.block(X+1.06,Z+122.9,14.2,6,.331,33,39);   // the bar on the roof of Mercury House
    const curve=(z,k)=>22+.24*(z-100)+3.4*Math.sin((z-96)*.075)+k;
    const lay=known(apron,.06,(m,rise)=>{
      mesh(m,apron,22,115,1,rise,"#c6bfb1",24);
      // Paler and darker courses follow the same long curves.
      for(let k=-22;k<=18;k+=1.3) {
        const dark=Math.round(k/1.3)%4===0,w=dark?.11:.02,rgb=rgbOf(dark?"#5b5955":"#a39d91");
        for(let z=95;z<139;z++) {
          const a=curve(z,k),b=curve(z+1,k);
          if(edge(apron,a,z)<.15 || edge(apron,b,z+1)<.15) continue;
          const f=m.n;m.room(4,6);
          for(const [x,v] of [[a-w,z],[a+w,z],[b-w,z+1],[b+w,z+1]]) m.v(x-22,groundH(X+x,Z+v)+rise+.015,v-115,...rgb,24);
          m.t(f,f+2,f+1);m.t(f+1,f+2,f+3);
        }
      }
    });
    W3D.put(X+22,Z+115,lay,lay,{y:0});
    for(const [x,z] of [[29.5,112.5],[31.6,121]]) {
      put(x,z,(m,near)=>{
        m.cyl(.95,1.1,.62,near?18:9,"#d9d3c6",0,-.05,0,{glow:24});m.cyl(.98,.98,.03,near?18:9,"#4d3d2f",0,.56);
        for(let i=0;i<5;i++) m.blob(.42,.5,.42,i%2?"#56713a":"#6c8547",.4*Math.cos(i*2.4),.85,.4*Math.sin(i*2.4),{glow:6});
      });
      W3D.round(X+x,Z+z,1.1,1);
    }
    // Columns of the porch.
    const a=[18.4,122.6],b=[23.4,139.4],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
    for(const u of [-3,-1.05,1.05,3]) {
      const x=(a[0]+b[0])/2+(b[1]-a[1])/l*2.45-(b[0]-a[0])/l*u,z=(a[1]+b[1])/2-(b[0]-a[0])/l*2.45-(b[1]-a[1])/l*u;
      W3D.round(X+x,Z+z,.26,4);
    }
  }
  // Pavement colours for the ground map. The setts are drawn over it.
  function paving(g) {
    const fill=points=>{ g.fillStyle="#ff0080";g.beginPath();for(const [x,z] of points) g.lineTo(X+x,Z+z);g.fill(); };
    fill([[12,69],[24,62],[33,62],[47,60],[50.5,75.4],[60,76.4],[60,77.4],[50,76.6],[44.5,78],[44.5,82.6],[60,84],[60,86.4],[46,85.4],[37.6,98.4],[36.3,98],[35.8,92],[30.6,92],[27,94.4],[24,89.4],[18,86],[13,79]]);
    fill(apron);
  }
  // Open paving: no generated trees, walls or parked cars.
  const beside=[[36,98],[37.5,97],[43.8,119],[42,120]];
  const open=(x,z)=>mercury.open(x,z) || x>X && x<X+75 && z>Z+62 && z<Z+176 &&
    (inPoly(setts,x-X,z-Z) || edge(apron,x-X,z-Z)>-2.4 || [beside,estilo,funland].some(p=>edge(p,x-X,z-Z)>-1.6));
  return {open,seaview,corner,cornerRoof,house,build,paving,lettering};
})();
