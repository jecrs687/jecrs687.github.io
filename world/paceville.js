// Metres east and south of (40500,19500) in the Malta atlas.
// The placement of a venue is independent of the number of shop signs.
// Footprints are used by the street map, renderer and player collision alike.
"use strict";
const paceville=(()=>{
  const X=40500,Z=19500, origin=[75.4,24.3], angle=-Math.PI/4;
  const pos=([x,z])=>[X+x,Z+z];
  const lane=(u,v)=>[origin[0]+(u-v)*Math.SQRT1_2,origin[1]+(u+v)*Math.SQRT1_2];
  const frame=(x,z)=>[(x-origin[0]+z-origin[1])*Math.SQRT1_2,(z-origin[1]-x+origin[0])*Math.SQRT1_2];
  const black="#171b23",silver="#bfc6cc",white="#eee9df",cream="#ded0ba",brass="#c9a061";
  const key=(x,z)=>Math.round(x*10)*10000+Math.round(z*10);
  // Minimum coordinates identify the old fused blocks and satellite fragments.
  const replaced=new Set([
    [-62.9,146.5],[-40.6,154.6],[-42.8,83.9],[-65,83.7],[7,50.2],[85.3,64.7],[103.3,60],
    [134.6,88.9],[149.1,20.8],[215.9,95.6],[215.1,97.3],[191.9,164.8],
    [168.9,131.3],[144.8,135.2],[174.2,139.5],[158.8,159.2],[178.8,220.9],[182,229.2],
    [176.8,224.1],[186.6,219.5],[263.6,151.9],[284.2,104.7],[266.4,23.4],
    [210.4,28.1],[232.2,17.2],[237.2,53.3],[205.8,15.6],[290.4,19.3],
    [323.7,35.5],[325.2,68.2],[262.3,204.9],[222.6,221.6]
  ].map(p=>key(...p)));
  function include(f) {
    if(f.type>=100 || f.x0<X-120 || f.x0>X+360 || f.z0<Z-120 || f.z0>Z+245) return true;
    const id=key(f.x0-X,f.z0-Z);
    if(replaced.has(id)) return false;
    if(id===key(74.6,-29.8)) { f.val=18.3;f.pv="park"; }
    if(id===key(-108.2,-1.6)) { f.val=32;f.pv="voco"; }
    if(id===key(-91.5,-32.8)||id===key(-70.5,-83.9)) { f.type=4; f.pv="bay"; }
    if(id===key(7,-92.8)) { f.val=7.5;f.pv="terrace"; }
    return true;
  }
  // Regrade the cobbled carriageway between the two junctions. Match the
  // stairhead, then blend back into the underlying DEM near the piazza.
  function level(x,z,h) {
    if(x<40554 || x>40657 || z<19502 || z>19600) return h;
    const [u,v]=frame(x-X,z-Z);
    return lerp(23.23+.084*u,h,smooth(5,14,Math.max(Math.abs(v),-u,u-74)));
  }
  const inLane=(x,z)=>{
    const [u,v]=frame(x-X,z-Z);
    return u>-5 && u<75 && Math.abs(v)<7;
  };
  function blocks(row) {
    let id=4100;
    function add(pts,floors,type,pv) {
      const points=pts.map(pos),xs=points.map(p=>p[0]),zs=points.map(p=>p[1]);
      row.push({id:id++,pts:points,type,val:floors*3.15,pv,
        x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)});
    }
    // Upper end of Santa Rita. The hotel turns the corner above the
    // restaurant, facing the road beyond the pedestrian cross passage.
    add([[53,-4],[62,-15.8],[65,-5],[68,5.9]],8,4,"prism");
    // The southwest street wall runs past the end of the steps. The northeast
    // side is the existing angular hotel footprint with a recessed forecourt.
    for(const [a,b,depth,n,kind] of [[.7,10,14,4,"clique"],[10,30,18,4,"havana"],
        [30,43,18,6,"footloose"],[43,55,18,7,"smoke"],[55,61,16,6,"corner"]]) {
      add([lane(a,5.72),lane(b,5.72),lane(b,depth),lane(a,depth)],n,8,kind);
    }
    // The resort lies between Triq Santu Wistin and Triq Elija Zammit.
    // Set back the penthouse wing. Keep an open courtyard and pool deck.
    add([[25,36],[34,28],[68,54],[58,69]],7,4,"resort");
    add([[58,69],[68,54],[72,48],[86,62],[61,91],[48,80]],10,4,"resort");
    add([[43,77],[61,91],[22,117],[4,103]],15,4,"sky");
    add([[4,103],[22,117],[-24,148],[-39,132]],14,4,"resort");
    add([[-39,132],[-24,148],[-57,171],[-77,165],[-67,156]],8,4,"resort");
    add([[-27,78],[-16,67],[8,87],[-4,100]],6,4,"resort");
    add([[-64,110],[-49,92],[-31,105],[-47,123]],5,8,"eden");
    add([[16,33],[25,36],[17,47],[10,42]],5,4,"resort");
    add([[61,97],[87,62],[102,78],[85,89]],6,8,"corner");
    // A parade is bounded by two segments. Give each lot its own party
    // walls, use, height, roof furniture and seed. Widths are estimated.
    function parade(a,b,c,d,floors,types) {
      const cut=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)];
      let t=0;
      for(let i=0;i<floors.length;i++) {
        const next=i+1===floors.length?1:(i+1+.27*(hash2(id,i)-.5))/floors.length;
        add([cut(a,b,t),cut(a,b,next),cut(c,d,next),cut(c,d,t)],floors[i],types[i%types.length]);
        t=next;
      }
    }
    // Piazza, Triq id-Dragunara, Wilġa and Ball. Retain the splayed corners.
    add([[149,68],[160,43],[177,52],[168,78],[151,75]],5,8,"corner");
    parade([160,43],[197,21],[177,52],[199,49],[3,5,4],[8,2,1]);
    parade([168,78],[203,81],[177,52],[199,49],[7,6,8],[4,2,4]);
    parade([135,92],[204,91],[144,119],[206,121],[4,3,5,6,4,7],[8,1,2]);
    parade([144,120],[206,122],[149,143],[208,150],[4,5,7,4,6],[2,4,1]);
    parade([155,157],[208,157],[177,218],[211,219],[4,5,4,6],[2,1,8]);
    parade([177,218],[211,219],[183,239],[212,240],[4,6,5],[1,8,2]);
    parade([209,24],[231,20],[213,82],[237,85],[4,5],[8,2]);
    parade([232,20],[260,18],[235,49],[259,48],[6,4,5],[2,8,1]);
    parade([238,52],[259,51],[239,86],[257,88],[5,4],[2,1]);
    parade([215,97],[255,101],[217,127],[253,129],[6,5,7],[4,8,2]);
    parade([218,128],[222,221],[236,129],[238,222],[5,6,4,5,7,4,6],[2,8,1,4]);
    parade([254,130],[251,222],[237,129],[239,222],[4,7,8,5,6,5],[2,4,1]);
    add([[223,226],[250,224],[248,239],[223,240]],4,8);
    // Smaller lots either side of Schreiber. Keep the pub / hotel block
    // clear for the hand-built interiors, neighbours and their doorways.
    parade([267,22],[328,19],[270,53],[340,52],[5,6,4,4,5,7],[1,2,8]);
    parade([270,54],[341,53],[273,88],[353,99],[4,5,3,6,7,4,4],[1,2,8]);
    parade([284,106],[355,111],[284,142],[349,149],[5,6,5,7],[6,8,2]);
    parade([266,154],[286,155],[264,187],[285,190],[5,4],[2,4]);
    parade([287,160],[340,164],[286,190],[331,197],[7,6,8],[4,2,4]);
    parade([265,205],[328,209],[263,236],[323,235],[4,7,5,6,4],[2,8,4]);
  }
  const nightclubs=new Set(["clique","havana","footloose","smoke","corner"]);
  const mirrored=new Set(["prism","boutique","infinity","smoke"]);
  function curtain(m,w,h,style,seed,near,front) {
    const club=nightclubs.has(style), glass=mirrored.has(style), prism=style==="prism";
    const retail=style==="bay" || style==="eden" || style==="terrace";
    const story=Math.max(1,Math.round(h/3.27)), pitch=h/story;
    const count=Math.max(1,Math.round(w/(glass?1.64:3.43))),gap=w/count;
    const resort=style==="resort" || style==="sky", express=style==="express";
    const rail=near && (front || resort || style==="park" || express);
    const color=glass||club?black:resort?"#ecddb7":white;
    const panel=(x,y,wide,tall,z,col)=>m.pane(wide,tall,col,x,y,z,{trim:5});
    for(let j=0;j<story;j++) {
      const y=j*pitch,base=j===0;
      if(club && front && y<7.7) continue;
      const deck=!base && (resort || express || style==="park" || (glass && !prism && j%4!==3));
      const lip=deck?.94:retail?.46:.19;
      if(!prism || j<2) m.box(w,.19,lip+.09,color,0,y,lip*.5);
      if(deck && rail) {
        m.box(w,.061,.061,silver,0,y+1.2,lip);
        m.box(w,.066,.056,black,0,y+.3,lip);
      }
      for(let k=0;k<count;k++) {
        const x=(k+.5)*gap-w/2,v=hash2(seed+k,j),lit=v<.24;
        const tone=glass?["#3e5165","#475260","#3c465a","#4b636f"][Math.floor(v*4)]:
          ["#465564","#5d6971","#374754","#404758"][Math.floor(v*4)];
        if(prism && j>=2) {
          // Two triangular metal panels meet on a diagonal across the glass.
          const k0=m.n;
          m.room(4,6);
          for(const [a,b] of [[-1,0],[1,0],[1,1],[-1,1]])
            m.v(x+a*(gap-.046)/2,y+.031+b*(pitch-.061),.09,...rgbOf(tone),2);
          m.t(k0,k0+1,k0+2);m.t(k0,k0+2,k0+3);
          if(v>.54) {
            const col=v>.87?"#baa57f":v>.73?"#945b50":"#96acb3";
            const n=m.n;
            m.room(3,3);
            for(const [a,b] of (j+k)%2?[[-1,0],[1,0],[1,1]]:[[-1,0],[1,1],[-1,1]])
              m.v(x+a*(gap-.045)/2,y+.031+b*(pitch-.062),.11,...rgbOf(col),2);
            m.t(n,n+1,n+2);
          }
          continue;
        }
        const opening=(glass||retail||base)?.95:.8;
        const bright=lit&&!prism;
        m.pane(gap*opening,pitch-.39,bright?"#e9bb82":tone,x,y+.21,.063,{trim:5,glow:bright?NIGHT:0});
        if(!near) continue;
        if(!glass) m.box(.057,pitch-.39,.075,black,x,y+.21,.119);
        if(!deck || !rail) continue;
        // Recessed coloured party walls on the hotel opposite the clubs.
        const partition=style==="park"?(k%3?"#c37757":"#d9c5a1"):
          express?["#db6637","#dbb64e","#409ab0","#9f4037"][Math.floor(v*4)]:color;
        m.box(.132,pitch,lip,partition,x-gap*.5+.067,y,.5*lip);
        panel(x,y+.33,gap-.14,.79,lip-.037,glass?"#364357":"#7d939d");
        if(express) m.box(gap,.217,1.07,partition,x,y,.51);
        if(rail && gap>2.6 && (style==="park" || resort)) {
          for(const a of [-1,1]) m.box(.038,1.11,.044,silver,x+a*gap*.31,y+.12,lip);
        }
      }
    }
    m.box(w+.12,.37,.33,color,0,h-.1,.025);
    if(near) m.box(w+.18,.076,.41,silver,0,h+.27,.025);
  }
  // The near and far shells share an outline. One local frame per edge
  // keeps balconies and transoms parallel to the actual street.
  function draw(f,m,near,base,top) {
    if(!f.pv) return false;
    const before=[m.x+m.ox,m.y,m.z+m.oz,m.ry],p=f.pts;
    const faces=THREE.ShapeUtils.triangulateShape(p.map(([x,z])=>new THREE.Vector2(x,z)),[]);
    const area=p.reduce((a,[x,z],i)=>a+x*p[(i+1)%p.length][1]-z*p[(i+1)%p.length][0],0);
    const sign=area<0?1:-1;
    const skin=mirrored.has(f.pv)||nightclubs.has(f.pv)?black:f.pv==="park"?"#bf956d":"#cec5b6";
    m.at(p[0][0],top,p[0][1],0);
    const k=m.n;
    m.room(p.length,faces.length*3);
    for(const [x,z] of p) m.v(x-p[0][0],0,z-p[0][1],...rgbOf("#c8c3ba"),12);
    for(const [a,b,c] of faces) m.t(k+a,k+c,k+b);
    for(let i=0;i<p.length;i++) {
      const [a,b]=p[i],[c,d]=p[(i+1)%p.length];
      const x=(a+c)/2,z=(b+d)/2,w=Math.hypot(c-a,d-b),ry=Math.atan2(sign*(b-d),sign*(c-a));
      if(w<.1) continue;
      const bottom=Math.min(groundH(a,b),groundH(c,d),groundH(x,z));
      m.at(x,bottom,z,ry);
      m.box(w+.008,top-base+1,.14,skin,0,base-bottom-1,-.084,{trim:3});
      if(w<1.41) continue;
      // Avoid facing windows into the next party wall on the strip.
      if(nightclubs.has(f.pv) && i!==0 && i!==2) continue;
      curtain(m,w,top-bottom,f.pv,f.id+i*19,near,i===0);
    }
    if(f.pv==="infinity") {
      m.at(40541,top,19440,1.36);
      pool(m,19.81,5.3,near);
    } else if(f.pv==="sky") {
      m.at(40532,top,19596,.59);
      pool(m,28,6.3,near);
    } else if(f.pv==="voco") {
      m.at(40436,top,19529,.91);
      pool(m,16,5,near);
    } else if(f.pv==="boutique" || f.pv==="express" || f.pv==="park" || f.pv==="resort") {
      // Fit ventilation plant to the long side of the roof.
      let max=0,loc;
      for(let i=0;i<p.length;i++) {
        const [a,b]=p[i],[c,d]=p[(i+1)%p.length],w=Math.hypot(c-a,d-b);
        if(w<=max || w<11) continue;
        const ry=Math.atan2(sign*(b-d),sign*(c-a)),[dx,dz]=turn(0,-3.5,ry);
        const x=(a+c)/2+dx,z=(b+d)/2+dz;
        if(malta.inside(f,x,z)) {max=w;loc=[x,top,z,ry];}
      }
      if(loc) {
        m.at(...loc);
        m.box(8,1.36,2.65,silver);
        for(let j=-2;j<=2;j++) {
          m.cyl(.61,.61,.137,12,black,j*1.49,1.36);
          if(near) for(let k=-3;k<=3;k++) m.box(.92,.026,.034,silver,j*1.49,1.51,k*.13);
        }
      }
    }
    m.at(...before);
    return true;
  }
  function pool(m,length,depth,near) {
    m.box(length+1.04,.25,depth+.79,cream);
    m.floor(length,depth,"#238ba7",0,.26,0,{glow:2});
    for(const s of [-1,1]) {
      m.box(length+.98,.21,.17,white,0,.12,s*(depth/2+.23));
      if(near) for(let j=-3;j<=3;j++) {
        m.box(1.85,.28,.76,"#915f42",j*2.1,.02,s*(depth/2+1.33));
        m.box(1.81,.12,.73,white,j*2.1,.3,s*(depth/2+1.33));
      }
    }
  }
  // Club fittings are separate from the upper floors so their lights and
  // typography can use the same cached sign sheet as the rest of Malta.
  function nightlife() {
    const blade=(name,fg)=>paintSign(49,212,g=>{
      g.fillStyle="#12161d";g.fillRect(0,0,49,212);g.textAlign="center";
      g.font="bold 25px Arial";g.fillStyle=fg;
      for(let j=0;j<name.length;j++) g.fillText(name[j],24,7+(j+.77)*197/name.length);
    },1);
    for(const [a,b,title,tint] of [[.7,10,"CLIQUE","#eee9fc"],[10,30,"havana","#45fbe1"],
        [30,43,"FOOTLOOSE","#97e8fc"],[43,55,"SOCITY","#dd4288"],[55,61,"THE LONG HALL","#edba71"]]) {
      const u=(a+b)/2,w=b-a,ry=angle+Math.PI,[x,z]=pos(lane(u,5.72));
      const label=paintSign(228,60,g=>{
        g.fillStyle="#17141f";g.fillRect(0,0,228,60);
        g.textAlign="center";g.textBaseline="middle";
        g.font=title==="havana"?"bold 61px Arial":"bold 34px Arial";
        g.strokeStyle=g.fillStyle=tint;g.shadowColor=tint;g.shadowBlur=5;g.lineWidth=1.6;
        if(title==="havana") g.strokeText(title,114,30,212);
        else g.fillText(title,114,30,210);
      },.92);
      const upright=a===10 || a===30 ? blade(title,tint) : null;
      W3D.lamp(x,groundH(x,z)+3.6,z,7.6,tint,1.8);
      W3D.put(x,z,m=>{
        // Shop floors step with the slope. Frames, recessed entries, and
        // individually spaced aluminium posts separate the glazed bays.
        m.box(w,9,.36,black,0,-1.42,.17);
        const count=Math.round(w/1.62);
        for(let j=0;j<count;j++) {
          const dx=w*((j+.5)/count-.5),dy=-.084*dx;
          const door=Math.abs(dx)<1.58;
          m.pane(w/count-.071,3.14,door?"#160f23":"#383141",dx,dy,.385,{trim:5});
          m.box(.056,3.25,.14,silver,dx-w/count/2,dy,.41);
          m.box(w/count,.15,.59,"#695d60",dx,dy-.04,.59);
          if(door) {
            m.box(.057,.82,.091,brass,dx+.54,dy+.86,.53);
            m.box(w/count,.056,.077,tint,dx,dy+2.82,.52,{glow:ALWAYS});
          } else {
            m.box(w/count-.07,.61,.15,"#302434",dx,dy,.52);
            for(let k=0;k<3;k++) m.pane(w/count-.12,.032,tint,dx,dy+.73+k*.093,.57,{glow:NIGHT});
          }
        }
        m.box(w,.22,1.25,black,0,3.59,.61);
        m.box(w,.059,.07,tint,0,3.55,1.25,{glow:NIGHT});
        if(title==="havana") {
          for(let j=0;j<80;j++) m.box(.057,3.42,.11,"#45474b",(j-39.5)*.245,3.88,.48);
          for(let j=0;j<18;j++) {
            const col=["#c73743","#f7bb49","#9cc5d5","#288e78"][j%4];
            m.beam([-9.9+j*1.06,7.31,.52],[-9.19+j*1.06,7.96,.52],.217,col);
          }
          m.sign(label,11.7,3.04,0,3.94,.61);
        } else m.sign(label,Math.min(w*.73,8.4),1.67,0,4.12,.48);
        if(upright) {
          const dx=w*.437;
          m.box(.21,6.63,1.5,black,dx,3.75,1.1);
          for(const s of [-1,1]) m.sign(upright,1.47,6.58,dx+s*.111,3.78,1.1,{ry:s*Math.PI/2});
        }
        for(let j=-2;j<=2;j++) m.box(.21,.096,.22,"#fff4cf",j*w*.18,3.49,1.02,{glow:NIGHT});
        m.halo(0,4.75,1.29,5,tint,.32);
      },null,{ry});
    }
    // Distinct kerbside terraces facing the clubs, backed by the arcade.
    for(const u of [14,27,41,54]) {
      const [x,z]=pos(lane(u,-4.45));
      W3D.put(x,z,m=>{
        m.box(10,.18,2.41,"#312d35",0,3.08,-.65);
        for(const j of [-1,1]) {
          m.cyl(.047,.047,3.33,7,black,j*4.76,-.17,.42);
          m.box(3.3,.38,.79,"#9c4b38",j*2.75,.11,-.43);
          m.box(3.3,.54,.19,"#a85d45",j*2.75,.37,-.06);
          m.box(1.16,.07,.81,"#9f8264",j*2.75,.82,-1.34);
          m.cyl(.09,.05,.92,7,black,j*2.75,-.1,-1.34);
        }
        for(let k=-3;k<=3;k++) m.box(.134,.069,.16,"#ffcd89",k*1.28,2.98,.31,{glow:NIGHT});
      },null,{ry:angle});
      W3D.block(x,z,9.82,1.65,angle,groundH(x,z)-.27,groundH(x,z)+1);
    }
    for(let j=0;j<7;j++) {
      const u=9+9.54*j;
      W3D.kit("palm_a",...pos(lane(u,-3.57)),{solid:false,s:1.07+.19*hash2(j,4)});
    }
    for(let j=0;j<33;j++) for(const s of [-1,1]) {
      const [x,z]=pos(lane(2+j*2.12,s*2.65));
      W3D.put(x,z,m=>{
        m.cyl(.061,.055,.86,7,"#6d7175");
        m.cyl(.06,.06,.084,7,"#dad8c7",0,.71);
        m.cyl(.093,.087,.082,7,black);
      });
    }
    for(let j=0;j<22;j++) {
      const u=2+j*3.16,[x,z]=pos(lane(u,0));
      W3D.put(x,z,m=>{
        for(const side of [-1,1]) {
          const v=side*2.49;
          m.beam([-1.58,-.115,v],[1.58,.149,v],.031,"#bba04b");
          m.beam([-1.58,-.115,v*.956],[1.58,.149,v*.956],.03,"#c7ab52");
        }
      },null,{ry:angle});
    }
  }
  function bayStreet() {
    const logo=sign("bay street",{fg:"#cdeaf4",bg:"#52616a",w:213,h:53,font:"Arial, sans-serif",glow:.64});
    const shops=["McDonald’s","KFC","Pizza Hut"].map((text,i)=>sign(text,{fg:"#fff6e0",bg:i===1?"#bd2b25":"#322c2c",w:104,h:48,glow:.89}));
    // The two wings are separated by an open-air passage, with retail
    // levels set below the pale hotel and large lettering on the return.
    W3D.put(40489.54,19487,m=>{
      m.box(12.1,12.6,.59,"#abb2b7",0,-1,.28);
      for(let j=0;j<5;j++) {
        const x=(j-2)*2.34;
        m.pane(2.25,6.93,"#394452",x,0,.63,{trim:5});
        m.box(.19,7.23,.22,white,x-1.12,0,.73);
        m.box(2.34,.16,.21,black,x,3.24,.75);
      }
      m.box(12.4,.18,2.11,silver,0,5.12,1.36);
      for(let j=-1;j<=1;j++) m.sign(shops[j+1],3.34,1.18,j*3.73,5.69,.79);
      for(let j=0;j<14;j++) m.box(12.2,.04,.061,"#717b84",0,7+j*.33,.58);
      m.sign(logo,11.47,2.79,0,7.56,.63);
      for(let i=0;i<5;i++) {
        const h=11.37+i*2.92;
        m.box(11.73,.23,1.34,white,0,h,.5);
        for(const x of [-4,0,4]) {
          m.pane(3.5,2.53,"#384655",x,h+.24,.24,{trim:5});
          m.box(3.56,.068,.089,silver,x,h+1.06,1.17);
          for(let k=-5;k<=5;k++) m.box(.035,1,.052,black,x+k*.31,h+.11,1.17);
        }
      }
    },null,{ry:1.51});
    W3D.put(40496,19470.7,m=>{
      m.box(8.81,8.35,.61,"#233e5d",0,-.54,.37);
      for(let i=-2;i<=2;i++) m.pane(1.52,4.11,"#667c92",i*1.67,.01,.705,{trim:5});
      m.box(9.06,.16,1.71,silver,0,4.29,1.11);
      m.sign(logo,7.8,1.84,0,5.24,.72);
    });
  }
  function build(row) {
    blocks(row); nightlife(); bayStreet();
  }
  function paving(g,x,z) {
    if(Math.hypot(x-X-110,z-Z-52)>340) return;
    g.save();g.translate(...pos(origin));g.rotate(-angle);
    g.fillStyle="#ff0080";g.fillRect(-4,-6.1,82,12.2);
    g.restore();
  }
  function populate() {
    for(const [j,u] of [8,14,18,25,27,36,42,48,53,55,61,67].entries()) {
      const side=j%2?1:-1;
      stand(...pos(lane(u,side*2.06)),angle+(side>0?Math.PI:0)+.7,
        [side>0?"Follow the lights down to Santa Rita Steps.":"The piazza is just up the road."],{s:.94+hash2(j,19)*.17});
    }
  }
  return {include,level,inLane,draw,build,paving,populate};
})();
