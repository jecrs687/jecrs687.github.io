// Street-scale details use the atlas' local metres. On the Santa Rita steps
// u runs uphill towards Paceville and v runs across the flight.
"use strict";
const maltaStreets = (() => {
  const angle = -Math.atan2(40.8,58.6);
  const origin=[40516.8,19483.5], stone="#dfcfb0", dark="#21212c";
  function at(u,v) {
    const [x,z]=turn(u,v,angle);
    return [origin[0]+x, origin[1]+z];
  }
  const grade=u=>15+.116*u;
  function level(x,z,h) {
    if(x>42140 && x<43205 && z>22170 && z<22890) h=vallettaSights.level(x,z,h);
    // Remove the radar returns from the roofs beside the stair and cathedral.
    if (x>40495 && x<40598 && z>19460 && z<19550) {
      const [u,v]=turn(x-origin[0],z-origin[1],-angle);
      return lerp(grade(u),h,smooth(4,17,Math.max(Math.abs(v),-u,u-71)));
    }
    if (Math.abs(x-42685)<60 && Math.abs(z-22475)<60) {
      const [u,v]=turn(x-42685.25,z-22475.1,.9075);
      return lerp(49,h,smooth(0,19,Math.max(Math.abs(u)-23,-v-5,v-21)));
    }
    // Satellite elevations follow the slope towards the harbour. Terrace
    // the road across its width, following the measured uphill centreline.
    if (Math.abs(x-ux)<95 && Math.abs(z-uz)<85) {
      const [u,v]=turn(x-ux,z-uz,-bearing);
      const lane=22.99+.037*u+.000415*u*u-.012*Math.abs(v);
      return lerp(lane,h,smooth(3.8,12,Math.max(-u,u-78,Math.abs(v))));
    }
    return h;
  }
  // Two satellite fragments cover the stairs in the source. Replace these
  // with continuous street walls, keeping the centre clear for pedestrians.
  function overSteps(f) {
    return f.type===0 && Math.abs(f.x0-40561.7)<.15 && Math.abs(f.z0-19517.9)<.15 ||
      f.type===0 && Math.abs(f.x0-40563.8)<.15 && Math.abs(f.z0-19512.4)<.15;
  }
  // Jumping directly onto a flight bypasses normal step-by-step movement.
  // The treads can be more than a single climbing step above the slope.
  function arrivalY(x,z,terrain) {
    const [u,v]=turn(x-origin[0],z-origin[1],-angle);
    return u>=0 && u<=70 && Math.abs(v)<=2.79 ? floorAt(x,z,grade(u)+1.23) : terrain;
  }
  function steps() {
    // Seven flights of equal total rise. The middle flight ends on a short
    // landing at Tokyo, the upper one begins before the V-shaped light box.
    const starts=[0,10,20,30,38.78,49.7,58.86,70];
    const going=[.68,.71,.69,.912,.493,.66,.572];
    for(let i=0;i<7;i++) {
      const u=i*10, [x,z]=at(u,0), y=grade(u), count=i===4?9:8;
      const treads=Array.from({length:count},(_,k)=>{
        const left=starts[i]+k*going[i]-u;
        const width=k===count-1?starts[i+1]-left-u:going[i];
        const top=(k+1)*1.16/count+.07;
        W3D.tread(...at(u+left+width/2,0),5.58,width+.012,angle+Math.PI/2,y+top);
        return {left,width,top};
      });
      function flight(m,near) {
        for(const [j,t] of treads.entries()) {
          const mid=t.left+t.width/2;
          m.box(t.width,1.24,5.58,"#55535b",mid,t.top-1.24,0,{trim:3});
          if(!near)continue;
          // Honed grey treads, darker risers, staggered butt joints. Split
          // the wide landings so the baked light can vary along the flight.
          const rows=Math.ceil(t.width/1.22),span=t.width/rows;
          for(let row=0;row<rows;row++) {
            const c=t.left+(row+.5)*span;
            let z=-2.79;
            for(let k=0;z<2.78;k++) {
              const w=Math.min(2.79-z,k===0&&(j+row)%2?.68:1.395);
              // Club canopies cover the upper flight. The treads are
              // darker here, with warm edge reflections from Passion.
              const finish=i>4?["#574e55","#544c56","#584e58","#534d56"]:
                ["#aaa7a5","#a29f9d","#afaaa6","#a8a6a3"];
              const col=i>4&&z>1.15?"#614d4e":finish[(i+j+row+k)%4];
              m.floor(span-.009,w-.009,col,c,t.top+.003,z+w/2,{trim:3});
              z+=w;
            }
          }
          m.box(.042,.023,5.56,i>4?"#736274":"#b6b1ab",t.left+.012,t.top-.019,0);
          for(const side of [-1,1]) {
            // Flush circular marker lights face the downhill approach.
            const z=side*1.015,h=t.top-.077;
            // Two concentric faces keep the markers flush in the stone.
            for(const r of [.032,.019]){
              const k=m.n,inner=r<.03;
              m.room(8,18);
              for(let q=0;q<8;q++){
                const a=q*TAU/8;
                m.v(t.left-(inner?.008:.004),h+Math.sin(a)*r,z+Math.cos(a)*r,
                    inner?255:151,inner?233:136,inner?198:115,inner?NIGHT:0);
              }
              for(let q=1;q<7;q++)m.t(k,k+q,k+q+1);
            }
          }
        }
        for(const side of [-1,1]) {
          if(i===3||i===6)continue;
          const v=side*1.74;
          m.box(5.2,1.52,1.13,"#39303b",2.6,-.29,side*2.27,{trim:2});
          m.box(5.23,.08,1.17,"#766963",2.6,1.16,side*2.27);
          if(!near||i===4)continue;
          for(const x of [.07,2.6,5.11]) m.cyl(.035,.032,.96,7,"#ada6a2",x,1.22,v);
          for(const h of [1.34,1.63,2.17]) m.beam([.02,h,v],[5.16,h,v],.031,"#d5d7d5");
          m.box(4.97,.05,.045,i%2?"#fa699f":"#99abff",2.6,1.11,v,{glow:NIGHT});
        }
        if(!near)return;
        // Fine overhead service wires. The lower pub terraces also carry
        // a string of lamps. Keep clear air above the rooftop at the top.
        for(let j=0;j<(i===6?0:2);j++) {
          const h=6.72+.34*j+.59*(i%2), sag=.53+j*.19;
          m.wire([1,h,-3],[3,h+.38,3],sag,dark,.012,10);
          if(i<3&&j===0) for(let k=1;k<12;k++) {
            const t=k/12, y=h+.38*t-4*sag*t*(1-t);
            m.cyl(.047,.029,.14,5,dark,1+2*t,y-.14,6*t-3);
            m.blob(.065,.085,.065,k%3?"#ffefbd":"#f6ac6f",1+2*t,y-.19,6*t-3,{glow:ALWAYS});
          }
        }
      }
      W3D.put(x,z,m=>flight(m,true),m=>flight(m,false),{y,ry:angle});
      if(i!==3&&i!==6) for(const side of [-1,1]) W3D.block(...at(u+2.6,side*2.27),5.19,1.13,angle,y-.32,y+2.18);
    }
  }
  function populate(stand) {
    paceville.populate(stand);
    const lines=["We’re meeting at the top of the steps.","Fancy a walk down to St George’s Bay?","I can see the lights from here!","There’s a table upstairs.","We came over from Sliema.","The beach is just down there."];
    for(const [j,[u,v]] of [[6,-1.31],[8,1.13],[16,1.39],[17,-1.13],[18.4,-1.46],[26,-1.1],[28,1.38],[42,-.91],[43,.78],[46,-1.31],[49,1.41],[54,1.16],[67,-1.18]].entries()) {
      const ry=angle+(v<0?0:Math.PI);
      // Start the floor probe above the treads on the steep middle flight.
      stand(...at(u,v),ry+.96,[lines[j%lines.length]],{s:.96+.12*hash2(j,1),y:grade(u)+1.23});
      if(j%3===0) stand(...at(u+.95,v*.78),ry-1.26,[lines[(j+1)%lines.length]],{s:1.02,y:grade(u)+1.23});
    }
    const [x,z,ry]=maltaSites.point;
    for(const [u,v] of [[-8,5],[-7,5.6],[16,3],[4,-1.5],[-15,-2]]) {
      const [dx,dz]=turn(u,v,ry);
      stand(x+dx,z+dz,ry+u,["You can see the football pitch from above the mall."],{s:1});
    }
  }
  function clubs(row) {
    // Venue order follows St Rita Steps from Bay Street uphill. Widths
    // interpolate the gaps between mapped points, not cadastral boundaries.
    const shops = [
      [-1,0,10,7,"HUGO’S PUB","#ffc77d"],[-1,10,22,7,"Bacco","#ff95d6"],
      [-1,22,31.5,5,"ICE BAR","#6aaaff"],[-1,37,47,6,"","#f56a92"],
      [-1,47,53,4,"HUGO’S PIZZA","#f6c386"],[-1,53,59,4,"HUGO’S LOUNGE","#ff664a"],
      [1,6,13,4,"","#fa8854"],[1,13,21,4,"","#ff7239"],
      [1,21,34,4,"NATIVE","#cf66ff"],[1,34,45,4,"QUBE","#eb385d"],
      [1,45,55,5,"HUGO’S PASSION","#5ab6ff"],[1,55,63,4,"SOCIAL FUN BAR","#42efbc"],
      [1,63,70,4,"SHADOW","#ff7090"]
    ];
    const blade=paintSign(52,64,g=>{
      g.fillStyle="#ffb3e2";g.fillRect(0,0,52,64);
      g.scale(3,1);g.translate(4,6);g.rotate(Math.PI/2);
      g.fillStyle="#49203e";g.font="italic bold 15px Georgia";g.fillText("Bacco",0,0,53);
    },.88);
    const posters=[["MOJITO","fresh mint","#197644"],["SHOOTERS","HAPPY HOUR","#901f30"],["COCKTAILS","TWO FOR ONE","#392163"]].map(([title,sub,bg])=>
      sign(title,{w:117,h:48,bg,sub,fg:"#fff4c5",border:"#e3a454",font:"Impact, sans-serif",glow:.7}));
    for(const [side,a,b,floors,name,tint] of shops) {
      // The upper corner narrows where St George’s Road turns downhill.
      const back=t=>at(t,side<0 && t>47 ? (t>53?-4.4:-6.4) : side*10);
      const pts=[at(a,side*2.85),at(b,side*2.85),back(b),back(a)];
      const w=b-a-.05, u=(a+b)/2, [x,z]=at(u,side*2.85);
      const xs=pts.map(p=>p[0]),zs=pts.map(p=>p[1]);
      const val=floors*3.08;
      row.push({id:a+600+side,pts,type:8,stairClub:true,val,x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)});
      const label=name && sign(name,{w:144,h:48,fg:tint,bg:"#13131e",glow:.95,font:"Arial Black, sans-serif"});
      const y=grade(u);
      W3D.lamp(x,y+2.7,z,5.6,tint,2.4);
      W3D.put(x,z,m=>{
        m.box(w,5,.16,dark,0,-.78,.1);
        const bays=Math.floor(w/1.84);
        for(let j=0;j<bays;j++) {
          const dx=w*((j+.5)/bays-.5);
          m.pane(w/bays-.12,2.68,"#452e41",dx,-.04,.24,{trim:5});
          m.box(.08,3.15,.16,"#87756b",dx-w/bays/2,-.47,.28);
          // A separate doorway and illuminated shelves behind each bar window.
          if(j===Math.floor(bays/2)) {
            m.pane(w/bays-.19,2.48,"#17131d",dx,-.09,.26);
            for (const s of [-1,1]) m.box(.042,2.55,.064,tint,dx+s*(w/bays-.24)/2,-.09,.32,{glow:NIGHT});
            m.box(.043,.61,.08,"#c4b67c",dx+.42,.93,.33);
          } else if((j+a)%3===0 || !name || a===55) {
            m.pane(w/bays-.15,2.55,"#182131",dx,-.08,.31,{trim:5});
            m.box(.05,2.8,.1,"#777680",dx,-.16,.35);
            if(j%2 && a!==55) m.sign(posters[(a+j)%3],w/bays-.27,.93,dx,1.2,.43);
          } else {
            m.box(w/bays-.19,1.64,.09,side>0?"#4a2e30":"#282133",dx,-.78,.31,{trim:2});
            m.box(w/bays,.09,.33,"#584846",dx,.85,.354);
            for(const k of [0,1]) {
              const shelf=1.18+k*.48;
              m.pane(w/bays-.21,.043,tint,dx,shelf,.27,{glow:NIGHT});
              for(let n=-3;n<=3;n++) {
                const col=["#6e649b","#c86844","#469e8b","#a68f56"][(n+3+j+k)%4];
                m.pane(.116,.21+.084*hash2(j+n,k),col,dx+n*.189,shelf+.042,.281);
                m.pane(.043,.1,col,dx+n*.189,shelf+.29,.28);
              }
            }
          }
        }
        const terrace=a>=34,reach=terrace?(a===34?1.09:a===55?.268:.62):a===10?.79:a%3===0?1.27:a%3===1?1.62:.94;
        const canopy=a===21?"#83221a":!name?"#4a3246":"#20202a";
        m.box(w,.17,reach,canopy,0,2.82,reach/2);
        m.box(w,.042,.047,tint,0,2.78,reach,{glow:terrace?NIGHT:ALWAYS});
        for(let i=1;i<w;i++) {
          const dx=i-w/2;
          m.box(.09,.12,reach,"#533f41",dx,2.71,reach/2);
          m.box(.115,.064,.11,"#ffdea0",dx,2.64,reach-.21,{glow:ALWAYS});
        }
        m.box(w,1.15,.31,"#131319",0,2.95,.26);
        if(label) {
          m.sign(label,Math.min(6,w-.7),1.05,0,2.98,.43);
          if(name==="Bacco") {
            const dx=-w*.34;
            for(const h of [2.34,5.47]) m.box(.14,.1,2.24,dark,dx,h,1.17);
            m.box(.16,3.16,.96,dark,dx,2.39,1.8);
            for(const s of [-1,1]) m.sign(blade,.91,3.08,dx+s*.084,2.43,1.8,{ry:s*Math.PI/2});
            m.halo(dx-.11,3.4,1.8,2.4,tint,.43);
          } else {
            const dx=side*w*.34, h=4.14+.27*(a%5);
            m.box(.115,.81,1.87,dark,dx,h,1.07);
            for(const s of [-1,1]) m.sign(label,1.82,.76,dx+s*.065,h+.02,1.07,{ry:s*Math.PI/2});
          }
        }
        if((side>0 || !name)&&!terrace) {
          // Uncovered bar terraces with painted louvres above the awning.
          const col=a<24?"#eededd":"#756573";
          for(let i=0;i<7;i++) m.box(w,.071,.053,col,0,3.19+i*.128,reach);
          for(const dx of [-w*.49,0,w*.49]) m.box(.074,1.1,.085,col,dx,2.96,reach);
          m.box(.13,1.63,1.15,dark,w*.42,.43,.94);
          for(const s of [-1,1]) for(let k=0;k<2;k++)
            m.sign(posters[(a+k)%3],1.09,.72,w*.42+s*.07,.51+k*.76,.94,{ry:s*Math.PI/2});
        }
        if(name==="HUGO’S PUB" || name==="Bacco") {
          // Warm pin lights in bunches on the underside of the pub eaves.
          for(let i=0;i<19;i++) {
            const dx=w*(i/20-.45), length=.086+.33*hash2(i,14);
            m.cyl(.012,.012,length,4,dark,dx,2.77-length,reach-.085);
            for(let j=0;j<3;j++) m.box(.042,.057,.046,j===2?"#b4c6ff":"#fff2bd",dx,2.72-length*j/2,reach-.085,{glow:ALWAYS});
          }
        }
        if(name==="QUBE") for(let i=1;i<4;i++) {
          const y=3.07*i+1.68;
          m.box(w,.39,1.18,dark,0,y,.52);
          m.box(w,.065,.067,i===2?"#3c9cff":tint,0,y+.24,1.13,{glow:ALWAYS});
          m.sign(label,2.1,.68,0,y+.54,1.1);
        }
        m.halo(0,3,1.16,3.4,tint,.35);
      },null,{y,ry:angle+(side===1?Math.PI:0)});
    }
  }
  // Both buildings on Bay Street share the covered entrance. Keep the
  // opening walkable and follow the two different facade bearings.
  function approaches(row) {
    // The central strip between the two roads is missing from the extract.
    // Leave the mapped passage uphill of Ice Bar open to the other street.
    function hotel(id,val,pts,site) {
      const xs=pts.map(p=>p[0]),zs=pts.map(p=>p[1]);
      row.push({id,type:4,pts,val,pv:site,
        x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)});
    }
    hotel(815,31.5,[[40537,19418],[40563,19449],[40561,19461],[40527,19455]],"infinity");
    hotel(816,25.6,[[40527,19455],[40561,19461],[40561,19478],[40548,19493],[40523,19473]],"boutique");
    // The hotel beside the casino is in the same gap as the eastern
    // backlots. Set the shells back from the diagonally rising street.
    hotel(817,25.6,[[40516,19496],[40533,19508],[40515,19531],[40479,19568],[40469,19558],[40506,19517]],"express");
    const express=sign("Holiday Inn Express",{w:184,h:48,bg:"#16417d",glow:.77});
    const casino=sign("CASINO MALTA",{w:172,h:48,bg:"#210e14",fg:"#f3c66f",glow:.91});
    const edge=Math.atan2(41,37),facade=edge+Math.PI;
    W3D.put(40487.5,19537.5,m=>{
      m.box(44,6,.31,"#302834",0,-1.1,.16);
      for(let i=-9;i<=9;i++) {
        const x=i*2.24;
        m.pane(2.17,3.68,i%4?"#3c4f68":"#e5bc79",x,-.18,.38,{trim:5,glow:i%4?0:NIGHT});
        m.box(.094,3.7,.11,"#725d50",x-1.08,-.2,.41);
      }
      for(const side of [-1,1]) {
        m.box(13,.21,1.83,dark,side*9,3.42,1);
        m.box(13,.083,.1,side>0?"#77cbff":"#ffaf62",side*9,3.37,1.87,{glow:NIGHT});
        m.sign(side>0?express:casino,7.5,1.31,side*9,3.55,.37);
      }
      for(let i=0;i<6;i++) {
        const h=5.17+i*3.17;
        m.box(42,.172,1.07,"#48586a",0,h,.47);
        m.box(42,.065,.049,"#bac7cc",0,h+1.09,1);
        for(let j=-6;j<=6;j++) {
          m.pane(3.12,.79,"#638293",j*3.17,h+.22,.98,{trim:5});
          m.box(.063,1.09,.062,stone,j*3.17-1.55,h,.99);
        }
      }
    },null,{ry:facade});
    const hotelSign=sign("H HOTEL",{w:132,h:48,bg:"#1b1721",fg:"#eac899",glow:.9});
    W3D.put(40526,19465,m=>{
      m.box(5,.81,1.87,dark,0,3.56,0);
      m.sign(hotelSign,4.78,1.06,0,3.5,.946);
      for(const side of [-1,1]) {
        m.cyl(.38,.46,.68,11,"#715c51",side*2.35,0,1.14);
        m.blob(.47,1.25,.48,"#496739",side*2.35,1.54,1.14);
      }
    },null,{ry:-1.36});

    paceville.build(row);
  }
  function swieqi() {
    // Low garden walls and separate iron gates on the setback side of
    // Triq is-Swieqi. Leave gaps at driveways and at the junction.
    const ry=.698, point=(u,v)=>{
      const [x,z]=turn(u,v,ry); return [40078.3+x,20002.4+z];
    };
    const street=sign("TRIQ IS-SWIEQI",{w:176,h:48,bg:"#164876",border:"#f2f1df",font:"Arial, sans-serif"});
    for (let i=0;i<6;i++) {
      const u=7+i*9,[x,z]=point(u,5.1),y=groundH(x,z);
      W3D.block(x,z,5.64,.28,ry,y-.7,y+.98);
      W3D.put(x,z,m=>{
        m.box(5.6,1.64,.25,"#c5a37a",0,-.78,0,{trim:1});
        m.box(5.76,.13,.37,stone,0,.86,0,{trim:3});
        for(const side of [-1,1]) {
          m.box(.33,2.25,.36,stone,side*2.76,-.58,0,{trim:1});
          m.box(.43,.12,.47,"#ede1c6",side*2.76,1.67,0);
        }
        for(let j=-13;j<=13;j++) m.box(.026,.57,.033,dark,j*.195,.96,0);
        for(const h of [1.05,1.44]) m.box(5.5,.035,.04,dark,0,h,0);
        for(let j=-4;j<=4;j++) m.blob(.56,.62+.29*hash2(i,j),.63,j%2?"#475f36":"#64733b",j*.54,1.17,.74,{rough:.22});
        if(i===0) m.sign(street,1.42,.38,.7,.39,-.143,{ry:Math.PI});
        if(i%2) {
          m.cyl(.065,.031,5.2,8,dark,2.33,-.41,-.41);
          m.beam([2.33,4.8,-.41],[2.33,5.24,-1.82],.037,dark);
          m.box(.3,.14,.69,"#788087",2.33,5.1,-1.78);
          m.box(.26,.045,.64,"#fff0d3",2.33,5.06,-1.78,{glow:NIGHT});
          if(i<5) m.wire([2.33,4.39,-.41],[20.33,4.39,-.41],.6);
        }
      },null,{y,ry});
      if(i%2) {
        const [a,b]=point(u+2.33,3.3);
        W3D.streetLamp(a,y+5,b);
      }
      if(i%2===0) W3D.kit("palm_a",...point(u,7.3),{solid:false,s:1.4});
    }
  }
  // Centreline surveyed from the Archbishop Street junction, +u uphill.
  const ux=42977.6, uz=22462.9, bearing=-142*Math.PI/180;
  function ursulaLane(x,z) {
    if (Math.abs(x-ux)>75 || Math.abs(z-uz)>60) return false;
    const [u,v]=turn(x-ux,z-uz,-bearing);
    return u>-4 && u<83 && Math.abs(v)<4.8;
  }
  // Park against the church side. The no-parking edge faces the galleries.
  const parkedSide=-1.13,cars=[[19.2,19],[24.5,6],[33.4,9],[40.1,30],[46.5,4],[59,7],[65,16]];
  function stUrsula() {
    function point(u,v) {
      const [x,z]=turn(u,v,bearing);
      return [ux+x,uz+z];
    }
    const level=(u,v)=>groundH(...point(u,v));
    const plaque=sign("TRIQ SANT’ URSOLA",{w:236,h:56,fg:"#f7f4d3",bg:"#24467b",border:"#eee1c7",font:"Georgia, serif"});
    // St Michael on the chamfered corner. Local +Z points towards the crossing.
    W3D.put(...point(3.18,-3.03),m=>{
      const stone="#d6bf98", light="#eddbb8", aged="#b2936c";
      m.box(1.32,7.46,.52,"#c19d73",0,-.14,-.12,{trim:1});
      for(const [y,w,h] of [[.16,1.45,.17],[2.21,1.24,.13],[2.37,1.39,.08],[2.48,1.46,.12],[5.32,1.39,.14],[5.51,1.5,.085]]) {
        m.box(w,h,.72,stone,0,y,-.06,{trim:1});
      }
      m.box(.82,.95,.08,aged,0,1.12,.148);
      m.box(.74,.85,.09,stone,0,1.17,.16);
      m.box(.67,.727,.052,"#b9956d",0,1.22,.189,{trim:1});
      for(const side of [-1,1]) {
        m.cyl(.029,.034,.79,8,stone,.35*side,1.207,.241);
        m.blob(.134,.072,.109,stone,.207*side,1.951,.261);
        m.blob(.072,.104,.073,aged,.244*side,1.877,.291);
        m.beam([side*.22,1.85,.305],[side*.08,1.75,.32],.036,light);
        for(let j=0;j<4;j++) {
          m.blob(.047,.079,.04,stone,side*(.052+j*.053),1.886-.004*j,.32);
        }
      }
      m.blob(.12,.098,.065,light,0,1.825,.33);
      for(let i=0;i<3;i++) m.box(.74+.051*i,.042,.191,stone,0,1.085+.048*i,.212);
      // Tapered stone folds and feather tips. The relief projects from the wall.
      function taper(a,b,r0,r1,c) {
        const d=new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).normalize();
        const u=new THREE.Vector3(d.y,-d.x,0).normalize(),v=d.clone().cross(u);
        const start=m.n,n=8;
        m.room(n*2,n*6);
        for(let i=0;i<n;i++) {
          const angle=i*TAU/n, radial=u.clone().multiplyScalar(Math.cos(angle)).addScaledVector(v,Math.sin(angle));
          for(const [pt,r] of [[a,r0],[b,r1]]) {
            m.v(pt[0]+r*radial.x,pt[1]+r*radial.y,pt[2]+r*radial.z,...rgbOf(c));
          }
          const k=start+i*2,l=start+((i+1)%n)*2;
          m.t(k,l,k+1);m.t(k+1,l,l+1);
        }
      }
      for(const side of [-1,1]) {
        m.cyl(.097,.085,2.67,9,stone,side*.59,2.6,.17);
        for(let i=0;i<7;i++) {
          const a=i*.223;
          m.blob(.084,.122,.102,light,side*.482*Math.cos(a),4.48+.48*Math.sin(a),.178);
          taper([side*.47,4.01-.052*i,.24],[side*(.31-.023*i),4.53-.169*i,.248+.014*i],.05,.011,stone);
          taper([side*.15,3.84,.296],[side*(.49-.011*i),4.17-.134*i,.277],.051,.025,i%2?stone:light);
          m.blob(.052,.076,.055,stone,side*(.184+i*.039),3.852+i*.021,.33);
          const t=i/6;
          taper([side*t*.175,3.6,.475-.094*t],[side*t*.271,3.254+.047*Math.sin(7*t),.54-.178*t],.027,.035,i%2?light:stone);
        }
        const knee=[side*.19,3.142+side*.051,.473],foot=[side*.23,2.83,.347];
        taper([side*.12,3.43,.32],knee,.109,.078,stone);
        m.blob(.082,.094,.076,stone,...knee);
        taper(knee,foot,.083,.046,light);
        m.blob(.052,.076,.038,stone,side*.047,4.076,.476);
        for(let i=0;i<5;i++) m.blob(.049,.065,.065,aged,side*(.056+i*.021),4.203-i*.044,.466-i*.014);
        m.blob(.098,.072,.147,stone,side*.23,2.8,.409);
      }
      m.blob(.43,.124,.21,aged,0,2.703,.343);
      m.cyl(.293,.154,.302,10,stone,0,3.255,.341);
      m.blob(.22,.316,.148,light,0,3.72,.359);
      m.blob(.14,.162,.134,stone,.028,4.109,.411);
      m.blob(.164,.103,.142,aged,.015,4.198,.395);
      m.blob(.031,.062,.04,light,0,4.094,.555);
      m.blob(.16,.047,.114,stone,0,4.177,.415);
      m.cyl(.188,.181,.071,14,aged,0,3.54,.368);
      for(const side of [-1,1]) {
        m.blob(.129,.122,.14,light,.185*side,3.849,.404);
        const elbow=[.299*side,side<0?3.823:3.68,.472], palm=side<0?[-.36,4.034,.54]:[.32,3.546,.57];
        taper([side*.161,3.886,.397],elbow,.089,.059,stone);
        taper(elbow,palm,.072,.039,light);
        m.blob(.059,.073,.06,stone,...palm);
        taper([side*.151,3.88,.47],[0,3.75,.506],.048,.016,light);
      }
      m.beam([-.53,4.435,.54],[.26,2.68,.568],.015,"#685943");
    },null,{ry:bearing-Math.PI/4});
    // At the corner the stone church projects slightly into the street.
    W3D.put(ux,uz,m=>{
      const ash="#caa175", cornice="#e4c498";
      for(let i=0;i<2;i++) {
        const x=3.34+i*.58;
        m.box(.59,14.6,.61,ash,x,-.53,-3.2,{trim:1});
        for(const y of [.17,3.24,3.45,7.27,11.04,13.9]) m.box(.69,.146,.75,cornice,x,y,-3.2,{trim:1});
      }
      // Hanging lantern and corner utility lines.
      for (let j=0;j<4;j++) {
        m.wire([3.6,6+j*.08,-3.12],[4.28,5.51+j*.06,2.58],.23+j*.04,"#282526",.013);
        m.wire([3.5,5.62+j*.074,-3.05],[-4.1,5.6+j*.08,-4.14],.21,"#242021",.012);
      }
      m.cyl(.037,.035,.51,7,dark,3.95,5.04,-.14);
      m.cyl(.31,.062,.162,12,dark,3.95,4.901,-.14);
      m.cyl(.165,.174,.24,9,"#e4ca92",3.95,4.68,-.14,{glow:NIGHT});
      m.cyl(.058,.23,.105,12,dark,3.95,4.58,-.14);
      for(let j=0;j<8;j++) {
        const a=TAU*j/8,x=3.95+.173*Math.cos(a),z=-.14+.173*Math.sin(a);
        m.cyl(.013,.011,.26,6,dark,x,4.673,z);
      }
      m.cyl(.196,.191,.026,16,"#795941",3.95,4.682,-.14);
      m.cyl(.043,.061,.115,10,dark,3.95,4.514,-.14);
      // Circular traffic sign on a cast bracket.
      m.beam([3.5,2.96,-3],[3.5,2.96,-2.04],.023,dark);
      for(const side of [-1,1]) {
        const x=3.5+side*.031;
        m.room(25,72);
        const rgb=rgbOf(side<0?"#c3221d":"#999697");
        const c=m.v(x,2.98,-2.04,...rgb);
        for(let j=0;j<24;j++) {
          const a=j*TAU/24;
          m.v(x,2.98+.284*Math.sin(a),-2.04+.284*Math.cos(a),...rgb);
          m.t(c,c+1+j,c+1+(j-side+24)%24);
        }
      }
      m.box(.014,.102,.423,"#fff6ea",3.459,2.98-.051,-2.04);
      m.sign(plaque,1.47,.35,2.94,2.97,2.245,{ry:Math.PI});
    },null,{y:level(0,0),ry:bearing});
    for(const u of [16,38,57]) {
      W3D.put(...point(u,0),m=>{
        m.wire([0,6.03,-3.34],[.4,6.11,3.48],.43,dark,.017);
        m.wire([0,5.96,-3.34],[.4,6.13,3.48],.48,dark,.011);
      },null,{ry:bearing});
    }
    for(const [near,far] of [[-2,-3.19],[2,2.55]]) W3D.skin([point(4,near),point(76,near),point(76,far),point(4,far)],.066);
    // Paving slabs, raised kerbs and drain slots follow the sampled grade.
    for(let start=4;start<76;start+=12) {
      const base=level(start,0);
      W3D.put(...point(start,0),m=>{
        for(let j=0;j<12;j++) {
          const u=start+j+.5;
          for(const s of [-1,1]) {
            const y=level(u,s*2.1)-base;
            m.box(.994,.135,.21,"#b4a590",j+.5,y-.061,s*2.1,{trim:3});
            // Taper each paver down the grade to meet the next joint.
            const width=s<0?.989:.35, center=s*(2.2+width*.5);
            const startVertex=m.n;
            m.box(.991,.126,width,hash2(start,j)<.58?"#968877":"#aa9b89",j+.5,-.062,center,{trim:3});
            for(let k=startVertex;k<m.n;k++) {
              const dx=m.pos[3*k]-m.x,dz=m.pos[3*k+2]-m.z;
              m.pos[3*k+1]+=level(start+dx*m.c-dz*m.s,dx*m.s+dz*m.c)-base;
            }
            // Thin strips follow both ends of each slab so markings do
            // not disappear into the uphill road. Leave openings for grates.
            const stripe=(a,b,v,width)=>{
              const k=m.n;
              m.room(4,6);
              const color=rgbOf(hash2(u,v)<.31?"#aa9258":"#ceae54");
              for(const [t,h] of [[a,-1],[b,-1],[b,1],[a,1]]) {
                const edge=v+h*width/2;
                m.v(t,level(start+t,edge)-base+.016,edge,...color,11);
              }
              m.t(k,k+2,k+1);m.t(k,k+3,k+2);
            };
            for(const v of (s===1?[1.87,1.72]:[-1.88])) {
              if(j===1) {
                stripe(j,j+.237,v,.064);
                stripe(j+.763,j+1,v,.064);
              } else stripe(j,j+.998,v,.064);
            }
            if(start===4 && j===1 && s===-1) stripe(1.82,1.89,-1.153,1.451);
            if(j===1) {
              m.box(.48,.06,.27,"#37332c",j+.5,y-.019,s*1.82);
              for(let i=-4;i<=4;i++) m.floor(.025,.237,"#171514",j+.5+i*.049,y+.049,s*1.82);
            }
          }
        }
      },null,{ry:bearing,y:base});
    }
    for(const [u,seed] of cars) {
      const [x,z]=point(u,parkedSide), car=maltaCars.spec(seed);
      W3D.put(x,z,m=>maltaCars.draw(m,car),m=>maltaCars.draw(m,car,true),{ry:bearing});
      W3D.block(x,z,car.length,1.65,bearing,level(u,parkedSide)-.19,level(u,parkedSide)+1.5);
    }
  }
  function paving(g,x,z) {
    paceville.paving(g,x,z);
    vallettaSights.paving(g,x,z);
    floriana.paving(g,x,z);
    if(Math.hypot(x-40546,z-19504)<310) {
      g.save();g.translate(origin[0],origin[1]);g.rotate(-angle);
      g.fillStyle="#ff0080";g.fillRect(-6,-4,82,8);
      g.fillRect(31,-29,6,29);

      g.restore();
    }
    if (Math.abs(x-ux)<285 && Math.abs(z-uz)<285) {
      g.save(); g.translate(ux,uz); g.rotate(-bearing);
      g.fillStyle="#ff0080"; g.fillRect(3,-3.8,78,7.6);
      g.fillStyle="#ff00ff"; g.fillRect(3,-2,78,4);
      for(const [u,seed] of cars) maltaCars.shade(g,u,parkedSide,0,maltaCars.spec(seed));
      g.restore();
    }
    // The core of Republic Street is pedestrian. Paint after road ribbons
    // to keep crossing traffic lanes from cutting through the piazzas.
    if (Math.abs(x-42640)<510 && Math.abs(z-22444)<470) {
      g.strokeStyle="#ff0080"; g.lineWidth=9;
      g.beginPath(); g.moveTo(42405,22618.5);
      g.lineTo(42498,22550); g.lineTo(42639,22444); g.lineTo(42744,22361.7);
      g.lineTo(42843,22287); g.stroke();
    }
    if (Math.abs(x-40078)<275 && Math.abs(z-20002)<275) {
      g.save();g.translate(40078.3,20002.4);g.rotate(-.698);
      g.fillStyle="#ff0080";g.fillRect(-9,2.55,68,2.66);g.fillRect(-9,-5.9,68,3.35);
      g.restore();
    }
  }
  function build(row) {
    steps(); clubs(row); approaches(row); swieqi(); stUrsula();
    for(let j=0;j<5;j++) {
      const depth=4.4-j*.56, [x,z]=turn(0,depth/2,-.9075);
      W3D.plat(42685.25+x,22475.1+z,14.4-j*.8,depth,-.9075,49.165+j*.16);
    }
  }
  return {level, arrivalY, overSteps, build, populate, paving, ursulaLane};
})();
