// Left-hand traffic. Each car is built in its parking space with the nose at -X.
// Profile dimensions in metres: length, belt line, roof, rear glass, rear pillar.
"use strict";
const maltaCars = (() => {
  const shapes = [
    [3.53,.85,1.46,1.49,1.18], // city hatch
    [4.39,.91,1.46,1.59,.81],  // saloon
    [4.48,.94,1.55,2.07,1.69], // estate
    [4.18,1.02,1.67,1.92,1.51], // crossover
    [4.36,1.05,1.93,2.034,1.96], // delivery van
    [4.12,.82,1.31,1.55,.68]   // coupé
  ];
  const paints=["#184590","#eeeae2","#a5acb4","#19262e","#882423","#bdbfc6",
    "#324a52","#3e444c","#eae9df","#657385","#5c8a86","#ccbda3"];
  const black="#15181b", chrome="#c5ccd2", tyre="#191a1e", glass="#243d52";
  // Three letters and three figures, as on the plates of Malta. More of them would not fit on the sheet of signs.
  const letters="ABCDEFGHIJKLMNPQRSTUVWXYZ";
  const plates=[], plateText=Array.from({length:26},(_,i)=>
    [1,2,3].map(k=>letters[Math.floor(hash2(i,k)*letters.length)]).join("")+" "+[4,5,6].map(k=>Math.floor(hash2(i,k)*10)).join(""));
  function prepare() {
    if(plates.length) return;
    for(const text of plateText) {
      plates.push(paintSign(121,28,g=>{
        g.fillStyle="#eeeae0";g.fillRect(0,0,121,28);
        g.fillStyle="#123d92";g.fillRect(0,0,13,28);
        g.fillStyle="#ffffff";g.font="bold 9px sans-serif";g.fillText("M",3,23);
        g.fillStyle="#181818";g.font="bold 22px monospace";g.fillText(text,20,22,96);
      }));
    }
  }
  function spec(seed) {
    const kind=seed===11?0:[0,0,0,1,1,2,3,3,4,5][Math.floor(hash2(seed,43)*10)];
    const paint=seed===11?paints[0]:kind===4?"#efece4":paints[Math.floor(hash2(seed,20)*paints.length)];
    return {kind,paint,length:shapes[kind][0],plate:Math.floor(hash2(seed,33)*plateText.length)};
  }

  // The rings share vertices along a material. Duplicate the glass seams
  // so the shader never interpolates between metal and window material IDs.
  function distantShell(m,levels,color,tag) {
    const start=m.n, rgb=rgbOf(color);
    m.room(12*levels.length,72*(levels.length-1)+30);
    for (const [y,left,right,w,r] of levels) {
      const row=m.n;
      for (const [x,z] of [[left+r,-w],[right-r,-w],[right-r*.28,-w+r*.24],[right,-w+r],
        [right,w-r],[right-r*.28,w-r*.24],[right-r,w],[left+r,w],[left+r*.28,w-r*.24],
        [left,w-r],[left,-w+r],[left+r*.28,-w+r*.24]]) m.v(x,y,z,...rgb,tag);
      if(row===start) continue;
      for(let i=0;i<12;i++) {
        const a=row+i,b=row+(i+1)%12;
        m.t(a-12,a,b-12); m.t(b-12,a,b);
      }
    }
    const top=m.n-12;
    for(let i=1;i<11;i++) m.t(top,top+i+1,top+i);
  }
  // Rounded sections with longitudinal crown. Encode the outward normal
  // in the lamp bytes so cars can share the street mesh and its draw call.
  function coachwork(m,levels,color,tag,cargoPaint=null) {
    const rgb=rgbOf(color), segments=LOW?3:5, n=4*(segments+2)+(cargoPaint?2:0);
    const cargo=cargoPaint && rgbOf(cargoPaint);
    const start=m.n;
    m.room(n*levels.length,6*n*(levels.length-1)+3*(n-2));
    for(let k=0;k<levels.length;k++) {
      const [y,front,rear,width,r]=levels[k];
      const prev=levels[Math.max(0,k-1)], next=levels[Math.min(k+1,levels.length-1)];
      for(let corner=0;corner<4;corner++) {
        const ex=corner===0 || corner===3 ? 1:-1, ez=corner<2?1:-1;
        // Split the van at the B pillars. Separate glass and metal vertices
        // share the same seam, avoiding the old intersecting cargo box.
        const split=cargo && corner%2===0;
        for(let i=0;i<=segments+(split?2:1);i++) {
          const mid=i>segments;
          const t=k/(levels.length-1);
          const metal=cargo && (split && i===segments+2 ? ex<0 : ex>0);
          const tone=metal?cargo:rgb, material=metal?9:tag;
          const angle=(corner+(mid?1:i/segments))*Math.PI/2;
          const nx=Math.cos(angle),nz=Math.sin(angle);
          const x=mid && corner%2===0 ? (split ? .16+.05*t : (front+rear)*.5)
            : (ex>0?rear:front)+r*(nx-ex);
          const z=mid && corner%2===1 ? 0 : (width-r)*ez+r*nz;
          const dx=next[ex>0?2:1]-prev[ex>0?2:1];
          const rise=next[0]-prev[0], dw=next[3]-prev[3];
          // Curved glass, swollen door shoulders and a rounded bonnet edge.
          const bow=mid ? (corner%2===1 ? .037 : .013) : 0;
          const a=nx+(mid?0:.075*ex), b=nz+(mid?0:tag===10?.055:.135)*ez;
          const ny=k===levels.length-1 && tag===9 ? 4 : -(nx*dx+Math.abs(nz)*dw)/rise;
          const scale=127/Math.hypot(a,ny,b);
          const shade=tag===9?clamp(.58+y*.49,.57,1):1;
          const j=m.v(x+nx*bow,y,z+nz*bow,tone[0]*shade,tone[1]*shade,tone[2]*shade,material);
          // The glass has one tint, so its colour bytes can carry local
          // windscreen coordinates and the amount of front-facing glass.
          if(material===10) {
            m.col[4*j]=Math.round((z/width+1)*127.5);
            m.col[4*j+1]=Math.round(t*255);
            m.col[4*j+2]=Math.round(Math.max(0,-nx)*255);
          }
          m.lit[j*4]=128+scale*(m.c*a+m.s*b);
          m.lit[j*4+1]=128+scale*ny;
          m.lit[j*4+2]=128+scale*(m.c*b-m.s*a);
        }
      }
      if(!k) continue;
      const row=start+k*n;
      for(let i=0;i<n;i++) {
        const a=row+i,b=row+(i+1)%n;
        if(cargo && m.col[4*a+3]!==m.col[4*b+3]) continue;
        m.t(a-n,a,b-n); m.t(b-n,a,b);
      }
    }
    if(tag===9) {
      const top=m.n-n;
      for(let i=1;i<n-1;i++) m.t(top,top+i+1,top+i);
    }
  }
  function arch(m,x,s,paint) {
    const start=m.n, count=LOW?9:14;
    m.room((count+1)*3,count*12);
    for(let i=0;i<=count;i++) {
      const a=-.28+(Math.PI+.56)*i/count;
      for(const [r,z,c] of [[.318,.84,black],[.347,.85,black],[.378,.816,paint]]) {
        m.v(x+r*Math.cos(a),.301+r*Math.sin(a),s*z,...rgbOf(c),1);
      }
      if(!i) continue;
      for(let j=start+3*i;j<start+3*i+2;j++) {
        const a=s>0?j-3:j, b=s>0?j:j-3;
        m.t(a,a+1,b);m.t(a+1,b+1,b);
      }
    }
  }
  function wheel(m,x,s,spokes) {
    const n=spokes*(LOW?3:4), start=m.n;
    m.room(7*n+1,n*39);
    for(const [r,w,c] of [[.315,.63,black],[.315,.828,tyre],[.269,.854,black],[.214,.855,tyre],[.206,.86,chrome],[.188,.862,"#7d848b"],[.17,.85,"#333945"]]) {
      for(let i=0;i<n;i++) {
        const a=i*TAU/n;
        m.v(x+r*Math.cos(a),.308+r*Math.sin(a),s*w,...rgbOf(c));
      }
    }
    const hub=m.v(x,.308,s*.85,...rgbOf("#242930"));
    for(let i=0;i<n;i++) {
      const j=(i+s+n)%n;
      for(let k=start;k<start+6*n;k+=n) {
        m.t(k+i,k+j,k+n+i);m.t(k+j,k+n+j,k+n+i);
      }
      m.t(hub,start+6*n+i,start+6*n+j);
    }
    for(let i=0;i<spokes;i++) {
      const a=TAU*i/spokes;
      for(const d of [-.16,.16]) {
        m.beam([x+.034*Math.cos(a),.308+.034*Math.sin(a),s*.877],
          [x+.194*Math.cos(a+d),.308+.194*Math.sin(a+d),s*.864],.011,chrome);
      }
    }
    m.blob(.052,.052,.019,"#858a90",x,.308,s*.881,{rough:0,glow:1});
  }
  // Fit the lamp surround to the rising bonnet instead of projecting a
  // rectangular housing out past the bumper. The ends wrap into the wings.
  function headlamp(m,end,belt,s,van) {
    const n=LOW?6:9;
    const p=(t,v,offset=0)=>{
      const half=(van?.098:.077)*(.34+.66*Math.sin(Math.PI*t)**.46);
      const y=.031*t+.027*t*t+v*half;
      return [-end+.018+.064*t**4+y*.48-offset,belt-.247+y,s*(.326+.435*t)];
    };
    m.room((n+1)*4,n*18);
    for(let j=0;j<=n;j++) {
      const t=j/n;
      for(const [v,tone] of [[-1,black],[-.75,"#505d67"],[.77,"#353f4a"],[1,black]])
        m.v(...p(t,v),...rgbOf(tone),1);
      if(!j) continue;
      for(let i=m.n-4;i<m.n-1;i++) {
        const a=s>0?i-4:i,b=s>0?i:i-4;
        m.t(a,b,a+1);m.t(b,b+1,a+1);
      }
    }
    for(let j=1;j<=n;j++)
      m.beam(p((j-1)/n,-.69,.009),p(j/n,-.69,.009),.008,"#dce8ee",{glow:1});
    for(const t of [.229,.536]) {
      m.blob(.026,.051,.057,chrome,...p(t,0,.01),{rough:0,glow:1});
      m.blob(.024,.037,.041,"#728795",...p(t,0,.021),{rough:0,glow:2});
    }
    m.beam(p(.79,-.31,.016),p(.914,.3,.016),.015,"#d89a56");
  }
  function vanDoors(m,belt,roof,paint) {
    // Pressed rear panels and split tailgate. The seam follows the slight
    // crown in the end wall. Side tracks run below the loading panels.
    const line="#494d50";
    m.beam([2.145,.54,0],[2.074,belt,0],.009,line);
    m.beam([2.074,belt,0],[2.002,roof-.09,0],.009,line);
    m.box(.049,.047,.221,black,2.119,.816,.136);
    for(const s of [-1,1]) {
      m.beam([.378,belt+.019,s*.794],[1.89,belt+.019,s*.783],.018,"#969a97");
      m.beam([.378,belt+.012,s*.797],[1.89,belt+.012,s*.785],.009,line);
      m.beam([1.57,belt,s*.785],[1.58,roof-.091,s*.716],.006,line);
      m.beam([.21,roof-.11,s*.716],[1.58,roof-.11,s*.716],.006,line);
      m.beam([.32,belt-.194,s*.832],[.32,belt-.031,s*.803],.019,black);
      m.beam([-1.12,.42,s*.819],[1.12,.42,s*.819],.045,line);
      // Narrow vertical lenses flank the rear doors.
      m.beam([2.108,.79,s*.657],[2.019,1.38,s*.657],.063,"#6e1720");
      m.beam([2.16,.868,s*.657],[2.095,1.331,s*.657],.027,"#c73a35");
      m.box(.025,.071,.109,chrome,2.16,.909,s*.657);
      for(const y of [.552,1.55]) m.box(.079,.068,.098,line,y>1?2.008:2.134,y,s*.562);
      for(let i=1;i<=3;i++)
        m.box(1.72,.037,.037,paint,.79,roof+.034-.007*i*i,s*.14*i,{glow:1});
    }
  }
  // The body of a car without its wheels, level, with the road at y = 0.
  function body(m,car,far=false) {
    if(car.bus) return busBody(m,far);
    const {kind,paint}=car, [length,belt,roof,rear,pillar]=shapes[kind];
    const van=kind===4, saloon=kind===1, end=length/2, axle=end-.63;
    const nose=van?-1.49:saloon?-1.123:-1.19;
    const crown=van?-.84:kind===5?-.26:saloon?-.413:-.52;
    const waist=[belt,nose,rear,.777,.139], upper=[roof-.088,crown,pillar,van?.706:.659,.176];
    if(far) {
      distantShell(m,[[.186,-end+.09,end-.09,.731,.21],[.31,-end,end,.81,.24],
        [belt-.19,-end+.035,end-.03,.825,.218],[belt-.08,-end+.216,end-.085,.81,.202],waist],paint,1);
      if(van) coachwork(m,[waist,upper],glass,10,paint);
      else distantShell(m,[waist,upper],glass,2);
      distantShell(m,[upper,[roof,crown+.12,pillar-.12,.56,.13]],paint,1);
    } else {
      const corner=van ? .218 : (kind===5||saloon ? .32 : .265);
      coachwork(m,[[.162,-end+.105,end-.12,.737,.25],
        [.239,-end+.016,end-.035,.778,.276],[.331,-end+.021,end-.03,.794,corner],
        [belt-.304,-end+.048,end-.061,.81,corner],
        [belt-.191,-end+.085,end-.07,.823,corner],
        [belt-.118,-end+.168,end-.088,.817,.214],
        [belt-.074,-end+.272,end-.126,.804,.204],
        [belt-.026,(nose-end+.263)*.5,(rear+end-.126)*.5,.793,.178],waist],paint,9);
      const mid=[(belt+roof-.088)*.5,(nose+crown)*.5-.037,
        (rear+pillar)*.5+(van?.009:.032),(.777+upper[3])*.5+.012,.162];
      coachwork(m,[waist,mid,upper],glass,10,van?paint:null);
      coachwork(m,[upper,[roof-.048,crown+.024,pillar-.026,upper[3]-.016,.178],
        [roof-.016,crown+.102,pillar-.11,upper[3]-.098,.197],
        [roof+.019,crown+.26,pillar-.26,.412,.17],
        [roof+(saloon?.058:.034),crown+.39,pillar-.366,.257,.148]],paint,9);
    }
    m.box(length-.28,.1,1.39,black,0,.123,0);
    if(van && !far) vanDoors(m,belt,roof,paint);
    for(const s of [-1,1]) {
      const low=s*.789, high=s*(upper[3]+.006);
      m.beam([nose+.121,belt,low],[crown+.138,roof-.08,high],.036,paint,{glow:1});
      if(!van) m.beam([rear-.135,belt,low],[pillar-.135,roof-.08,high],saloon?.056:.047,paint,{glow:1});
      m.beam([.16,belt,low],[.21,roof-.08,high],.051,black);
      for(const e of [-1,1]) {
        const x=e*axle;
        if(!far) arch(m,x,s,paint);
        if(far) {
          const lens=e<0?"#cad6df":"#b92019";
          m.beam([e*(end-.026),belt-.245,s*.347],[e*(end-.092),belt-.19,s*.723],.068,lens,{glow:1});
          continue;
        }
        if(e<0) headlamp(m,end,belt,s,van);
        if(!van || e<0) {
          const u=e<0?-.046:.881;
          m.blob(.097,.027,.015,"#393b3d",u,belt-.16,s*.833,{rough:0});
          m.box(.149,.024,.026,chrome,u,belt-.147,s*.851);
        }
      }
      if(far) continue;
      m.beam([.163,.243,s*.807],[.163,belt-.17,s*.839],.006,black);
      m.beam([.163,belt-.17,s*.839],[.163,belt,s*.797],.006,black);
      m.beam([-axle+.35,.23,s*.792],[axle-.35,.23,s*.792],.027,black);
      m.beam([nose+.04,belt+.01,low],[crown+.057,roof-.075,high],.017,black);
      m.beam([crown+.082,roof-.077,high],[pillar-.095,roof-.077,high],.014,black);
      // Wiper sweeps sit just proud of the curved front screen.
      const wipe=(h,z)=>[nose+(crown-nose)*h-.051,belt+h*(roof-.088-belt),s*z];
      m.beam(wipe(.038,.583),wipe(.116,.064),.011,black);
      m.beam([nose+.13,belt,low],[van?.16:rear-.09,belt,low],.013,van?black:chrome);
      m.beam([-.82,belt,low],[-.78,belt+.089,s*.896],.032,black);
      m.blob(.103,.065,.101,paint,-.78,belt+.107,s*.923,{rough:0,glow:1});

      const face=s*(end+.014);
      m.box(.05,.142,.548,black,face,.362,0);
      if(car.moving) lettering(m,plateText[car.plate],.0165,face+s*.0375,.388,s,"#eeeae0","#181818");
      else m.sign(plates[car.plate],.518,.116,face+s*.037,.375,0,{ry:s*Math.PI/2});
    }
    if(!far) {
      // Recessed tail lamps, high stop light and exhaust tip.
      const y=belt-.277;
      // The lens wraps round the corner of the wing, a finger's width proud.
      if(!van) for(const s of [-1,1]) {
        const corner=kind===5||saloon?.32:.265, steps=LOW?4:8;
        const tail=(z,h,d)=>[end-.052-corner+Math.sqrt(corner**2-Math.max(0,z-.817+corner)**2)+d,y+h,s*z];
        for(const [low,high,d,color] of [[-.008,.142,0,"#5e1019"],[.064,.13,.006,"#b3202a"],[.012,.05,.006,"#c9c3bb"]]) {
          const f=m.n;
          m.room(steps*2+2,steps*6);
          for(let i=0;i<=steps;i++) {
            const z=lerp(d?.372:.352,d?.752:.768,i/steps);
            m.v(...tail(z,low,d),...rgbOf(color),1);m.v(...tail(z,high,d),...rgbOf(color),1);
            if(i) { const a=f+2*i-2;if(s>0) { m.t(a,a+1,a+2);m.t(a+1,a+3,a+2); } else { m.t(a,a+2,a+1);m.t(a+1,a+2,a+3); } }
          }
        }
      }
      m.box(.03,.037,.352,"#90222a",pillar+.01,roof-.11,0);
      m.box(.17,.067,.11,"#80858a",end-.073,.156,.509);
      m.box(.016,.047,.079,black,end+.015,.164,.509);
    }
    m.box(.067,.177,.678,black,-end+.037,belt-.33,0,{tz:1.1});
    if(!far) {
      // Lower air intake, fluted grille and recessed running lamps.
      for(const side of [-1,1]) {
        m.box(.071,.101,.208,black,-end+.003,.296,side*.559,{tz:1.16});
        m.box(.032,.022,.164,"#d2d9cb",-end-.039,.355,side*.559);
        m.beam([-end-.033,.223,side*.1],[-end+.012,.245,side*.653],.018,"#50565c");
      }
      for(let i=-6;i<=6;i++) m.box(.015,.156,.009,"#383d41",-end-.002,belt-.313,i*.049);
      m.blob(.022,.047,.047,chrome,-end-.021,belt-.23,0,{rough:0,glow:1});
    }
    m.box(.05,.086,1.076,black,-end+.006,.265,0);
    for(let i=0;i<3;i++) m.box(.01,.009,.646,chrome,-end-.012,belt-.302+i*.056,0);
    if(!far && (kind===2 || kind===3)) for(const s of [-1,1])
      m.beam([crown+.19,roof,s*.486],[pillar-.18,roof,s*.486],.025,black);
  }

  // ---------- the bus ----------
  // A 10.8 m city bus of Malta Public Transport. The doors are on the left.
  const BUS={bus:true,length:10.8,half:1.27,front:2.75,back:3.05,track:1.145,wheel:"bus",radius:.48,
    lamps:[[5.415,.95,1.06,.03,.2,.11,false],[-5.42,.66,.98,.05,.13,.3,true]]};
  function busBody(m,far) {
    const green="#568c2d", white="#e9e8e2", dark="#1b2023";
    const shell=(levels,color,tag)=>coachwork(m,levels,color,tag);
    shell([[.3,-5.28,5.3,1.19,.3],[.37,-5.37,5.37,1.232,.34],[.62,-5.4,5.39,1.247,.36],[1.02,-5.38,5.385,1.247,.36]],green,9);
    shell([[1.02,-5.38,5.385,1.247,.36],[1.13,-5.37,5.38,1.246,.36]],white,9);
    shell([[1.13,-5.37,5.38,1.243,.36],[1.9,-5.29,5.35,1.235,.36],[2.62,-5.16,5.31,1.214,.36]],glass,10);
    shell([[2.6,-5.17,5.32,1.218,.36],[2.79,-5.11,5.28,1.194,.36],[2.92,-4.96,5.16,1.1,.36],[2.99,-4.7,4.96,.86,.3]],white,9);
    m.box(10.3,.08,2.16,black,0,.27,0);
    // Cooling pod, roof hatches and the closed rear wall above the engine.
    m.box(2.7,.2,1.72,"#d5d6d0",2.2,2.96,0,{glow:1,tx:.95,tz:.9});
    m.box(.05,.66,2.02,"#20262a",5.392,1.14,0,{glow:1});
    m.box(.05,.36,1.5,"#15191b",5.408,.56,0);
    // The sides swell by 37 mm towards the middle of the bus.
    const flank=(x,y=1)=>1.247+.037*(1-Math.min(1,Math.abs(x)/5.04))-.021*Math.max(0,y-1.13);
    for(const s of [-1,1]) {
      m.box(.05,.34,.15,"#8d1a1c",5.392,.78,s*1.06,{glow:1});
      m.box(.05,.1,.15,"#d98a34",5.392,1.14,s*1.06,{glow:1});
      m.box(.05,.2,.4,"#191c1e",-5.375,.565,s*.93);
      for(const z of [.82,.99]) m.box(.02,.12,.13,"#eef3f2",-5.402,.605,s*z,{glow:1});
      // Pillars between the windows and the rail above them.
      const side=(x,y)=>[x,y,s*(flank(x,y)+.003)];
      for(let i=0;i<8;i++) m.beam(side(-4.5+i*1.36,1.13),side(-4.5+i*1.36,2.62),i===0||i===7?.06:.032,dark);
      m.beam(side(-4.9,2.58),side(5.1,2.58),.035,dark);
      m.beam(side(-4.95,1.15),side(5.1,1.15),.018,dark);
      for(const x of [-BUS.front,BUS.back]) {
        // The wheel arch: a dark half circle with a rubber lip.
        const n=far?8:18, z=s*(flank(x)+.005), top=(r,i)=>{ const a=Math.PI*(-.11+1.22*i/n);return [x+r*Math.cos(a),.5+r*Math.sin(a),z]; };
        m.room(n+2,n*3);
        const hub=m.v(x,.3,z,14,15,16);
        for(let i=0;i<=n;i++) { m.v(...top(.585,i),14,15,16);if(i) s>0?m.t(hub,hub+i,hub+i+1):m.t(hub,hub+i+1,hub+i); }
        if(!far) for(let i=1;i<=n;i++) m.beam(top(.59,i-1),top(.59,i),.017,"#23272a");
      }
      if(far) continue;
      // Mirrors on their arms, side lamps and panel joints.
      m.beam([-5.12,2.52,s*1.17],[-5.5,2.36,s*1.36],.022,dark);
      m.box(.1,.46,.2,dark,-5.52,1.92,s*1.36);
      m.box(.012,.38,.15,"#8fa3ad",-5.467,1.96,s*1.36,{glow:2});
      for(const x of [-1.6,.2,2]) {
        m.box(.09,.045,.02,"#d98a34",x,.72,s*flank(x),{glow:1});
        m.beam([x-.3,.4,s*(flank(x)-.008)],[x-.3,1.02,s*flank(x)],.004,"#3f6a1c");
      }
    }
    // Two double doors on the kerb side.
    for(const u of [-4.06,.62]) {
      m.box(1.28,2.2,.05,dark,u,.36,flank(u));
      for(const b of [-1,1]) {
        m.pane(.53,1.98,"#31424b",u+b*.305,.46,flank(u)+.029,{glow:2});
        if(!far) m.beam([u+b*.09,.95,flank(u)+.045],[u+b*.09,1.75,flank(u)+.045],.01,"#c9a437");
      }
    }
    if(far) return;
    // Front: destination display, wipers, bumper joint and number plate.
    m.box(.05,.3,1.62,"#0d0f10",-5.222,2.29,0);
    lettering(m,"13 VALLETTA",.031,-5.249,2.45,-1,null,"#ffae3d",ALWAYS);
    for(const s of [-1,1]) m.beam([-5.385,1.19,s*.12],[-5.315,1.86,s*.52],.012,black);
    m.box(.02,.03,2.2,dark,-5.405,.5,0);
    for(const s of [-1,1]) {
      m.box(.03,.13,.56,"#eeeae0",s*5.415,.42,0,{glow:1});
      lettering(m,"BUS 413",.0165,s*5.432,.485,s,null,"#181818");
    }
  }
  function busWheel(m) {
    // Drop centre rim with ten nuts and eight hand holes.
    const n=LOW?18:30, profile=[[.3,-.15,black],[.45,-.15,tyre],[.48,-.11,tyre],[.48,.1,tyre],[.452,.135,"#212226"],
      [.31,.14,"#212226"],[.302,.146,"#b9bcba"],[.281,.136,"#a3a7a6"],[.262,.07,"#8f9493"],[.15,.045,"#a9adab"],[.128,.05,"#6d7271"],[.112,.142,"#8b908e"],[0,.15,"#7b807e"]];
    lathe(m,profile,n);
    for(let i=0;i<10;i++) { const a=TAU*i/10;m.box(.024,.024,.03,"#cdd0cd",.178*Math.cos(a),.178*Math.sin(a)-.012,.062); }
    for(let i=0;i<8;i++) { const a=TAU*(i+.5)/8;m.box(.045,.045,.012,black,.222*Math.cos(a),.222*Math.sin(a)-.022,.061); }
  }
  // Rings about the z axis, from the back of the profile to the front.
  function lathe(m,profile,n) {
    const start=m.n;
    m.room(profile.length*n,profile.length*n*6);
    for(const [r,z,c] of profile) for(let i=0;i<n;i++) m.v(r*Math.cos(i*TAU/n),r*Math.sin(i*TAU/n),z,...rgbOf(c));
    for(let k=1;k<profile.length;k++) for(let i=0;i<n;i++) {
      const a=start+(k-1)*n+i, b=start+(k-1)*n+(i+1)%n;
      m.t(a,b,a+n);m.t(b,b+n,a+n);
    }
  }
  // Small 3 by 5 letters made of flat quads. side: -1 faces the front, 1 the back.
  const GLYPHS={A:"25755",B:"65656",C:"34443",D:"65556",E:"74647",F:"74644",G:"34553",H:"55755",I:"72227",J:"11152",K:"55655",
    L:"44447",M:"57755",N:"65555",O:"25552",P:"65644",Q:"25563",R:"65655",S:"34216",T:"72222",U:"55557",V:"55552",W:"55775",
    X:"55255",Y:"55222",Z:"71247",0:"75557",1:"26227",2:"71747",3:"71717",4:"55711",5:"74717",6:"74757",7:"71122",8:"75757",9:"75717"};
  function lettering(m,text,dot,x,y,side,back,ink,glow=0) {
    const width=text.length*4-1, quad=(u0,v0,u1,v1,off,color,tag)=>{
      const f=m.n, rgb=rgbOf(color), z=u=>-side*(u-width/2)*dot;
      m.room(4,6);
      for(const [u,v] of [[u0,v0],[u1,v0],[u1,v1],[u0,v1]]) m.v(x+side*off,y+v*dot,z(u),...rgb,tag);
      m.t(f,f+1,f+2);m.t(f,f+2,f+3);
    };
    if(back) quad(-1.6,-4,width+1.6,4,0,back,0);
    [...text].forEach((letter,i)=>{
      const rows=GLYPHS[letter];
      if(rows) for(let j=0;j<5;j++) for(let k=0;k<3;k++) {
        if(!(rows[j]>>(2-k)&1)) continue;
        let end=k;while(end<2 && rows[j]>>(1-end)&1) end++;
        quad(i*4+k,1.5-j,i*4+end+1,2.5-j,.002,ink,glow);
        k=end;
      }
    });
  }

  // ---------- complete vehicles ----------
  // Measurements for malta/vehicle-rig.js.
  function chassis(car) {
    if(car.bus) return BUS;
    const [length,belt]=shapes[car.kind], end=length/2, van=car.kind===4;
    return {length,half:.83,front:end-.63,back:end-.63,track:.763,wheel:car.kind%2?"car6":"car5",radius:.308,
      lamps:[van?[2.13,1.1,.657,.05,.34,.05,false]:[end-.054,belt-.18,.46,.03,.05,.15,false],
        [-end-.012,belt-.232,.492,.03,.062,.19,true]]};
  }
  // One wheel about its own centre, with the outer face at +z.
  function wheelPart(m,kind) {
    if(kind==="bus") return busWheel(m);
    m.at(0,-.308,-.763,0);
    wheel(m,0,1,kind==="car6"?6:5);
    m.at(0,0,0,0);
  }
  // A standing vehicle in one piece, fitted to the ground unless it is level.
  function draw(m,car,far=false,level=false) {
    const first=m.n,signs=m.signs.length,{front,back,track,wheel:kind,radius}=chassis(car);
    body(m,car,far);
    const [bx,by,bz,ry]=[m.x+m.ox,m.y,m.z+m.oz,m.ry];
    for(const x of [-front,back]) for(const s of [-1,1]) {
      if(far) m.box(radius*1.8,radius*1.78,car.bus?.28:.17,tyre,x,.012,s*track);
      else if(!car.bus) wheel(m,x,s,kind==="car6"?6:5);
      else {
        const [u,w]=turn(x,s*track,ry);
        m.at(bx+u,by+radius,bz+w,ry+(s<0?Math.PI:0));busWheel(m);m.at(bx,by,bz,ry);
      }
    }
    if(!level) settleOnSlope(m,first,signs,front,back,track);
  }
  // Fit the car to the ground, or paving, under its four tyres. Keep the entire body rigid.
  function settleOnSlope(m,first,signs,front,back,track) {
    const X=m.x+m.ox,Z=m.z+m.oz, ground=(x,z)=>floorAt(X+m.c*x+m.s*z,Z-m.s*x+m.c*z,m.y)-m.y;
    const [a,b,c,d]=[ground(-front,-track),ground(-front,track),ground(back,-track),ground(back,track)];
    const grade=(c+d-a-b)/2/(front+back), camber=(b+d-a-c)/4/track, middle=(a+b)/2+grade*front;
    const offset=(dx,dz)=>middle+grade*(dx*m.c-dz*m.s)+camber*(dx*m.s+dz*m.c);
    for(let i=signs;i<m.signs.length;i++) for(const pt of m.signs[i].q)
      pt[1]+=offset(pt[0]-m.x,pt[2]-m.z);
    for(let i=first*3;i<m.n*3;i+=3) {
      const dx=m.pos[i]-m.x,dz=m.pos[i+2]-m.z;
      m.pos[i+1]+=offset(dx,dz);
      // The inverse transpose of the shear keeps reflections aligned on hills.
      const q=i/3*4;
      if(m.col[q+3]===9 || m.col[q+3]===10) {
        const ny=m.lit[q+1]-128;
        m.lit[q]=clamp(m.lit[q]-ny*(grade*m.c+camber*m.s),0,255);
        m.lit[q+2]=clamp(m.lit[q+2]-ny*(camber*m.c-grade*m.s),0,255);
      }
    }
  }
  // A step-through scooter on its centre stand. The axle and mudguard
  // share a radial section, with open space between the wheel spokes.
  function scooterWheel(m,x,paint,far) {
    const n=far?12:LOW?16:24, radius=.238;
    const radial=(r,i,z)=>[x+r*Math.cos(i*TAU/n),radius+r*Math.sin(i*TAU/n),z];
    const section=far ? [[.14,-.054,chrome],[radius,-.042,tyre],[radius,.042,tyre],[.14,.054,chrome]]
      : [[.151,-.038,chrome],[.164,-.057,chrome],[.172,-.062,black],[.207,-.061,tyre],
        [radius,-.025,"#222324"],[radius,.025,"#222324"],[.207,.061,tyre],
        [.172,.062,black],[.164,.057,chrome],[.151,.038,chrome]];
    const k=m.n;
    m.room(n*section.length,n*section.length*6);
    for(const [r,z,tone] of section)
      for(let j=0;j<n;j++) m.v(...radial(r,j,z),...rgbOf(tone));
    for(let i=0;i<section.length;i++) for(let j=0;j<n;j++) {
      const p=k+i*n,q=k+((i+1)%section.length)*n,l=(j+1)%n;
      m.t(p+j,p+l,q+j);m.t(p+l,q+l,q+j);
    }
    if(far) {
      m.box(.132,.124,.144,black,x,.177,0);
      return;
    }
    for(let i=0;i<6;i++) m.beam(radial(.018,i*n/6,0),radial(.16,(i+.14)*n/6,0),.014,"#909597");
    m.blob(.052,.052,.079,"#676967",x,radius,0,{rough:0});
    if(x>0) return;
    m.blob(.095,.095,.012,"#898f91",x,radius,.041,{rough:0});
    m.box(.043,.077,.038,"#464540",x+.077,.235,.049);
    // Rolled front fender with two narrow turned-down edges.
    const start=m.n;
    m.room(13*4,12*3*12);
    for(let i=0;i<=12;i++) {
      const a=.29+2.42*i/12;
      for(const [r,z] of [[.251,-.086],[.28,-.048],[.28,.048],[.251,.086]])
        m.v(x+r*Math.cos(a),radius+r*Math.sin(a),z,...rgbOf(paint),1);
      if(i) for(let p=start+4*i;p<start+4*i+3;p++) {
        m.t(p-4,p,p+1);m.t(p-4,p+1,p-3);
        m.t(p-4,p+1,p);m.t(p-4,p-3,p+1);
      }
    }
  }
  // Circular profiles along X for the headlamp bezel and silencer.
  function scooterTrim(m,y,z,slope,profile) {
    const n=LOW?10:16;
    m.room(profile.length*n,6*n*(profile.length-1));
    for(let i=0;i<profile.length;i++) {
      const [x,r,color]=profile[i],k=m.n;
      for(let j=0;j<n;j++) m.v(x,y+slope*x+r*Math.cos(j*TAU/n),z+r*Math.sin(j*TAU/n),...rgbOf(color),1);
      if(i) for(let j=0;j<n;j++) {
        const a=k+j,b=k+(j+1)%n;
        m.t(a-n,b-n,a);m.t(a,b-n,b);
      }
    }
  }
  function moped(m,seed,far=false) {
    const color=paints[Math.floor(hash2(seed,818)*paints.length)];
    const seat=hash2(seed,72)<.24?"#6e4430":"#282629";
    const carrier=hash2(seed,183)<.34;
    const shell=(levels,tone)=>far?distantShell(m,levels,tone,1):coachwork(m,levels,tone,9);
    for(const x of [-.665,.629]) scooterWheel(m,x,color,far);
    // Bulged engine cowling, tapered steering column and leg shield.
    shell([[.235,-.062,.285,.136,.093],[.387,-.06,.59,.201,.146],
      [.522,-.037,.859,.246,.159],[.641,.014,.886,.253,.173],
      [.728,.045,.811,.185,.153]],color);
    shell([[.226,-.476,-.274,.181,.09],[.398,-.498,-.341,.224,.074],
      [.583,-.593,-.398,.246,.089],[.802,-.597,-.414,.228,.088],
      [.925,-.512,-.404,.142,.051]],color);
    m.box(.636,.068,.385,color,-.164,.207,0,{glow:1});
    m.box(.549,.032,.349,black,-.152,.274,0);
    distantShell(m,[[.695,.043,.799,.182,.146],[.782,.037,.793,.168,.152],
      [.815,.124,.723,.131,.126]],seat,0);
    m.beam([-.47,.833,0],[-.446,1.033,0],.044,black);
    if(far) {
      m.box(.198,.152,.246,color,-.467,.947,0,{glow:1,tx:.77,tz:.86});
      m.box(.04,.108,.123,"#ecedd7",-.572,.975,0);
    } else {
      shell([[.924,-.525,-.411,.063,.053],[.984,-.581,-.372,.141,.097],
        [1.064,-.584,-.381,.16,.096],[1.121,-.549,-.412,.107,.062],
        [1.136,-.51,-.445,.049,.029]],color);
      scooterTrim(m,1.029,0,0,[[-.65,0,"#f8f3da"],[-.644,.059,"#b6c8d0"],
        [-.647,.068,chrome],[-.642,.076,"#65727b"],[-.603,.083,chrome],[-.531,.081,black]]);
      m.beam([.813,.688,0],[.895,.645,0],.044,color,{glow:1});
    }
    m.box(.051,.072,.168,"#a72621",.893,.624,0,{tx:.67});
    for(const s of [-1,1]) {
      m.beam([-.665,.237,.086*s],[-.474,.731,.086*s],.022,chrome);
      m.beam([-.478,1.036,0],[-.398,1.009,.333*s],.019,black);
      m.beam([-.445,1.037,.178*s],[-.477,1.231,.285*s],.009,chrome);
      if(far) m.box(.038,.094,.112,black,-.479,1.19,.287*s);
      else m.blob(.027,.051,.069,black,-.479,1.239,s*.287,{rough:0});
      m.beam([.228,.241,.081*s],[.14,.011,.13*s],.012,black);
      if(far) continue;
      m.beam([-.665,.238,.086*s],[-.585,.447,.086*s],.031,"#6f787b");
      m.beam([.134,.27,.085*s],[.629,.238,.085*s],.031,"#575b5d");
      m.beam([.622,.246,.101*s],[.455,.54,.138*s],.022,"#434340");
      m.beam([-.445,1.024,.221*s],[-.399,1.008,.336*s],.026,"#262729");
      m.beam([-.477,1,.227*s],[-.443,.99,.332*s],.007,chrome);
      m.blob(.012,.043,.061,"#a5b2bd",-.455,1.238,.287*s,{rough:0,glow:2});
      m.blob(.034,.055,.025,"#e7903f",-.586,.739,.168*s,{rough:0,glow:1});
      m.blob(.035,.034,.028,"#e48e39",.855,.625,.141*s,{rough:0});
      m.beam([.471,.717,.178*s],[.807,.752,.15*s],.013,chrome);
      m.beam([.807,.752,.15*s],[.831,.669,.128*s],.013,chrome);
      m.box(.046,.013,.067,black,.14,0,.13*s);
    }
    if(carrier) {
      m.box(.332,.049,.35,black,.791,.788,0);
      distantShell(m,[[.829,.632,.944,.18,.081],[.97,.592,.974,.202,.096],
        [1.055,.616,.936,.193,.088],[1.085,.681,.879,.13,.081]],"#37393a",0);
      m.box(.017,.034,.275,"#983026",.979,.952,0);
    }
    if(far) return;
    // Left transmission cover, right silencer and rear number-plate bracket.
    m.blob(.321,.112,.073,"#484a4a",.381,.274,-.132,{rough:0});
    m.blob(.102,.098,.049,"#646665",.616,.245,-.127,{rough:0});
    scooterTrim(m,.135,.153,.17,[[.226,.027,black],[.334,.063,"#55575a"],
      [.829,.067,"#484b4e"],[.868,.057,chrome],[.867,.028,black],[.836,.003,black]]);
    m.beam([.416,.221,.206],[.82,.287,.206],.018,chrome);
    m.beam([.824,.56,0],[.948,.344,0],.042,black);
    m.box(.036,.123,.205,black,.938,.327,0);
    m.box(.015,.104,.191,"#eee9da",.959,.336,0);
    m.box(.008,.101,.024,"#204687",.97,.336,.081);
    for(let i=-1;i<=1;i++) m.box(.009,.038,.021,black,.97,.374,i*.041-.011);
    for(let i=0;i<3;i++) m.box(.012,.017,.106,black,-.636,.626+.044*i,0);
  }

  // Store soft underbody shadows in the paving alpha. This follows the
  // ground triangles, even on an incline, without drawing a second surface.
  function shade(g,x,z,ry,car) {
    g.save(); g.translate(x,z); g.rotate(-ry);
    g.globalCompositeOperation="destination-out";
    const end=car.length/2;
    // A diffuse footprint under the overhangs, with a deeper contact patch
    // at each tyre. Use the same pivot and track width as wheel().
    for(const [pad,alpha] of [[.35,.061],[.21,.13],[.089,.21],[-.025,.29],[-.14,.43]]) {
      g.globalAlpha=alpha;
      g.beginPath();
      g.roundRect(-end-pad,-.81-pad,car.length+2*pad,1.62+2*pad,.39+pad);
      g.fill();
    }
    for(const fx of [-1,1]) for(const fz of [-1,1]) {
      for(const [r,a] of [[.428,.23],[.287,.51]]) {
        g.globalAlpha=a;
        g.beginPath();
        g.ellipse(fx*(end-.63),fz*.763,r,r*.69,0,0,TAU);
        g.fill();
      }
    }
    g.restore();
  }
  return {spec,draw,body,chassis,wheelPart,moped,shade,prepare};
})();
