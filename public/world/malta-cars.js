// Left-hand traffic. Each car is built in its parking space with the nose at -X.
// Profile dimensions in metres: length, belt line, roof, rear glass, rear pillar.
"use strict";
const maltaCars = (() => {
  const shapes = [
    [3.53,.85,1.46,1.49,1.18], // city hatch
    [4.39,.89,1.43,1.54,.92],  // saloon
    [4.48,.94,1.55,2.07,1.69], // estate
    [4.18,1.02,1.67,1.92,1.51], // crossover
    [4.36,1.05,1.93,2.06,1.95], // delivery van
    [4.12,.82,1.31,1.55,.68]   // coupé
  ];
  const paints=["#184590","#eeeae2","#a5acb4","#19262e","#882423","#bdbfc6",
    "#324a52","#3e444c","#eae9df","#657385","#5c8a86","#ccbda3"];
  const black="#15181b", chrome="#c5ccd2", tyre="#191a1e", glass="#243d52";
  const plates=[];
  function prepare() {
    if(plates.length) return;
    for(const text of ["VLT 318","MTA 706","GZO 292","BGR 054","SWQ 467","MST 813","URB 905","SLM 136",
                       "BRG 759","POM 442","CLF 685","RBT 291","NXR 723","FRN 249","SRK 072","DGL 491"]) {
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
    return {kind,paint,length:shapes[kind][0],plate:Math.floor(hash2(seed,33)*16)};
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
  function coachwork(m,levels,color,tag) {
    const rgb=rgbOf(color), segments=LOW?3:5, n=4*(segments+2);
    const start=m.n;
    m.room(n*levels.length,6*n*(levels.length-1)+3*(n-2));
    for(let k=0;k<levels.length;k++) {
      const [y,front,rear,width,r]=levels[k];
      const prev=levels[Math.max(0,k-1)], next=levels[Math.min(k+1,levels.length-1)];
      for(let corner=0;corner<4;corner++) {
        const ex=corner===0 || corner===3 ? 1:-1, ez=corner<2?1:-1;
        for(let i=0;i<=segments+1;i++) {
          const mid=i===segments+1;
          const angle=(corner+(mid?1:i/segments))*Math.PI/2;
          const nx=Math.cos(angle),nz=Math.sin(angle);
          const x=mid && corner%2===0 ? (front+rear)*.5 : (ex>0?rear:front)+r*(nx-ex);
          const z=mid && corner%2===1 ? 0 : (width-r)*ez+r*nz;
          const dx=next[ex>0?2:1]-prev[ex>0?2:1];
          const rise=next[0]-prev[0], dw=next[3]-prev[3];
          // Curved glass, swollen door shoulders and a rounded bonnet edge.
          const bow=mid ? (corner%2===1 ? .037 : .013) : 0;
          const a=nx+(mid?0:.075*ex), b=nz+(mid?0:tag===10?.055:.135)*ez;
          const ny=k===levels.length-1 && tag===9 ? 4 : -(nx*dx+Math.abs(nz)*dw)/rise;
          const scale=127/Math.hypot(a,ny,b);
          const shade=tag===9?clamp(.58+y*.49,.57,1):1;
          const j=m.v(x+nx*bow,y,z+nz*bow,rgb[0]*shade,rgb[1]*shade,rgb[2]*shade,tag);
          // The glass has one tint, so its colour bytes can carry local
          // windscreen coordinates and the amount of front-facing glass.
          if(tag===10) {
            m.col[4*j]=Math.round((z/width+1)*127.5);
            m.col[4*j+1]=k*255;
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
      for(const [r,z,c] of [[.318,.852,black],[.347,.864,black],[.378,.818,paint]]) {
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
  function draw(m,car,far=false) {
    const signs=m.signs.length;
    const {kind,paint,length}=car, [,belt,roof,rear,pillar]=shapes[kind];
    const van=kind===4, end=length/2, axle=end-.63, nose=van?-1.49:-1.19;
    const crown=van?-.84:kind===5?-.26:-.52;
    const waist=[belt,nose,rear,.777,.118], upper=[roof-.088,crown,pillar,.659,.142];
    const first=m.n;
    if(far) {
      distantShell(m,[[.186,-end+.09,end-.09,.731,.21],[.31,-end,end,.81,.24],
        [belt-.19,-end+.035,end-.03,.825,.218],[belt-.08,-end+.216,end-.085,.81,.202],waist],paint,1);
      distantShell(m,[waist,upper],glass,2);
      distantShell(m,[upper,[roof,crown+.12,pillar-.12,.56,.13]],paint,1);
    } else {
      const corner=kind===4 ? .18 : kind===5 ? .32 : .265;
      coachwork(m,[[.162,-end+.105,end-.12,.737,.25],
        [.239,-end+.016,end-.035,.778,.276],[.331,-end+.021,end-.03,.794,corner],
        [belt-.304,-end+.048,end-.061,.81,corner],
        [belt-.191,-end+.085,end-.07,.823,corner],
        [belt-.118,-end+.168,end-.088,.817,.214],
        [belt-.074,-end+.272,end-.126,.804,.204],waist],paint,9);
      coachwork(m,[waist,upper],glass,10);
      coachwork(m,[upper,[roof-.048,crown+.024,pillar-.026,.642,.16],
        [roof-.016,crown+.102,pillar-.128,.541,.17],
        [roof,crown+.26,pillar-.26,.401,.17]],paint,9);
    }
    m.box(length-.28,.1,1.39,black,0,.123,0);
    if(van) m.box(1.86,roof-belt-.049,1.56,paint,1.09,belt,0,{tz:.875,tx:.942,glow:1});
    for(const s of [-1,1]) {
      const low=s*.794, high=s*.679;
      m.beam([nose+.096,belt,low],[crown+.084,roof-.08,high],.036,paint,{glow:1});
      m.beam([rear-.135,belt,low],[pillar-.135,roof-.08,high],.047,paint,{glow:1});
      m.beam([.16,belt,low],[.21,roof-.08,high],.051,black);
      for(const e of [-1,1]) {
        const x=e*axle;
        if(!far) { wheel(m,x,s,kind%2?6:5); arch(m,x,s,paint); }
        else m.box(.56,.54,.17,tyre,x,.012,s*.763);
        const lens=e<0?"#cad6df":"#b92019";
        m.beam([e*(end-.026),belt-.245,s*.347],[e*(end-.092),belt-.19,s*.723],.068,lens,{glow:1});
        if(far) continue;
        if(e<0) {
          // Dark housing with two inset projector lenses and an amber marker.
          m.beam([-end+.025,belt-.235,s*.35],[-end+.117,belt-.17,s*.708],.097,"#252e35");
          m.beam([-end-.036,belt-.24,s*.362],[-end+.048,belt-.178,s*.702],.057,"#404955");
          for(const t of [0,1]) {
            const a=-end-.079+t*.035,b=belt-.228+t*.023,c=s*(.433+.126*t);
            m.blob(.024,.049,.06,chrome,a,b,c,{rough:0,glow:1});
            m.blob(.014,.034,.04,"#768ba0",a-.018,b,c,{rough:0,glow:2});
          }
          m.box(.033,.049,.052,"#df933c",-end-.004,belt-.208,s*.677);
          m.beam([-end-.097,belt-.284,s*.36],[-end+.004,belt-.231,s*.71],.011,"#d9e6ea");
          m.beam([-end+.004,belt-.231,s*.71],[-end+.041,belt-.146,s*.726],.011,chrome);
        }
        m.beam([e*(end+.005),belt-.257,s*.358],[e*(end-.049),belt-.215,s*.71],.023,e<0?"#faf4db":"#ed5745");
        m.box(.165,.033,.034,chrome,e<0?-.046:.881,belt-.155,s*.824);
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
      m.beam([nose+.13,belt,low],[rear-.09,belt,low],.013,chrome);
      m.beam([-.82,belt,low],[-.78,belt+.089,s*.896],.032,black);
      m.blob(.103,.065,.101,paint,-.78,belt+.107,s*.923,{rough:0,glow:1});

      const face=s*(end+.014);
      m.box(.05,.142,.548,black,face,.362,0);
      m.sign(plates[car.plate],.518,.116,face+s*.03,.375,0,{ry:s*Math.PI/2});
    }
    if(!far) {
      // Recessed tail lamps, high stop light and exhaust tip.
      const y=belt-.277;
      for(const s of [-1,1]) {
        m.box(.035,.126,.317,"#791827",end+.012,y,s*.53);
        m.box(.028,.046,.282,"#f04431",end+.034,y+.062,s*.53,{glow:NIGHT});
        m.box(.027,.026,.132,chrome,end+.034,y+.016,s*.47);
      }
      m.box(.03,.037,.352,"#90222a",pillar+.01,roof-.11,0);
      m.box(.17,.067,.11,"#80858a",end-.073,.156,.509);
      m.box(.016,.047,.079,black,end+.015,.164,.509);
    }
    m.box(.084,.186,.678,black,-end+.009,belt-.33,0,{tz:1.1});
    if(!far) {
      // Lower air intake, fluted grille and recessed running lamps.
      for(const side of [-1,1]) {
        m.box(.071,.101,.208,black,-end+.003,.296,side*.559,{tz:1.16});
        m.box(.032,.022,.164,"#d2d9cb",-end-.039,.355,side*.559);
        m.beam([-end-.033,.223,side*.1],[-end+.012,.245,side*.653],.018,"#50565c");
      }
      for(let i=-6;i<=6;i++) m.box(.015,.156,.009,"#383d41",-end-.039,belt-.313,i*.049);
      m.blob(.022,.047,.047,chrome,-end-.061,belt-.23,0,{rough:0,glow:1});
    }
    m.box(.05,.086,1.076,black,-end+.006,.265,0);
    for(let i=0;i<3;i++) m.box(.01,.009,.646,chrome,-end-.048,belt-.302+i*.056,0);
    if(!far && (kind===2 || kind===3)) for(const s of [-1,1])
      m.beam([crown+.19,roof,s*.486],[pillar-.18,roof,s*.486],.025,black);

    // Sample the slope under both axles. Keep the entire body rigid.
    const X=m.x+m.ox,Z=m.z+m.oz;
    const h=(x,z)=>groundH(X+m.c*x+m.s*z,Z-m.s*x+m.c*z)-m.y;
    const front=h(-axle,0),back=h(axle,0), grade=(back-front)/(2*axle), camber=(h(0,.8)-h(0,-.8))/1.6;
    const offset=(dx,dz)=>(back+front)*.5+grade*(dx*m.c-dz*m.s)+camber*(dx*m.s+dz*m.c);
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
  // Store soft underbody shadows in the paving alpha. This follows the
  // ground triangles, even on an incline, without drawing a second surface.
  function shade(g,x,z,ry,car) {
    g.save(); g.translate(x,z); g.rotate(-ry);
    g.globalCompositeOperation="destination-out";
    for(const [pad,alpha] of [[.22,.16],[.06,.33],[-.08,.46]]) {
      g.globalAlpha=alpha;
      g.fillRect(-car.length/2-pad,-.83-pad,car.length+2*pad,1.66+2*pad);
    }
    g.restore();
  }
  return {spec,draw,shade,prepare};
})();
