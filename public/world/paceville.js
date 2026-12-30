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
    if(id===key(-10.2,-10.5)) { f.val=3.61; f.pv="bay"; }
    if(id===key(7,-92.8)) { f.val=7.5;f.pv="terrace"; }
    return true;
  }
  // Regrade the cobbled carriageway between the two junctions. Match the
  // stairhead, then blend back into the underlying DEM near the piazza.
  function level(x,z,h) {
    if(x<40554 || x>40726 || z<19502 || z>19624) return h;
    const [u,v]=frame(x-X,z-Z);
    const street=lerp(23.23+.084*u,h,smooth(5,14,Math.max(Math.abs(v),-u,u-74)));
    const dx=x-40631,dz=z-19579;
    // Blend the reconstructed grade into the elevation grid beyond the four corners.
    const weight=(1-smooth(23,42,Math.hypot(dx,dz)))*smooth(69,80,u);
    const plaza=lerp(street,29.49+.017*dx+.014*dz,weight);
    const lane=smooth(0,14,dx)*(1-smooth(65,91,dx))*(1-smooth(5,14,Math.abs(dz+1.2-dx*.1)));
    return lerp(plaza,29.5-.034*dx,lane);
  }
  const inLane=(x,z)=>{
    const [u,v]=frame(x-X,z-Z);
    return (x>40491 && x<40507 && z>19468 && z<19495) ||
      (u>-5 && u<75 && Math.abs(v)<7) || (x>40611 && x<40662 && z>19563 && z<19594) ||
      (x>=40662 && x<40700 && Math.abs(z-19577.8-(x-40629)*.1)<5.25);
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
        [30,43,18,6,"footloose"],[43,55,18,7,"smoke"]]) {
      add([lane(a,5.72),lane(b,5.72),lane(b,depth),lane(a,depth)],n,8,kind);
    }
    add([lane(55,5.72),[115.2,72.2],[115.4,79.8],[107.2,79.5],lane(55,16)],6,8,"seven");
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
    add([[149,68],[160,43],[177,52],[168,78],[151,75]],2,8,"corner");
    parade([160,43],[197,21],[177,52],[199,49],[3,5,4],[8,2,1]);
    parade([168,78],[203,81],[177,52],[199,49],[7,6,8],[4,2,4]);
    add([[135,86.6],[160,85.7],[165,119],[144,119]],5,8,"seaview");
    parade([160,85.7],[204,90.6],[165,119],[206,121],[5,6,4,7],[8,1,2]);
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
      if(f.pv==="park" && i===3) continue;
      if(f.pv==="seaview" && i===0){
        const pitch=(top-bottom-4.34)/4;
        for(let j=0;j<4;j++){
          const y=4.34+pitch*j;
          m.box(w,pitch,.62,"#d0bf9f",0,y,.21,{trim:3});
          m.pane(w-.22,pitch-1,"#5c5b55",0,y+.17,.55,{trim:5});
          m.box(w,.145,.81,cream,0,y,.32);
          for(let i=-8;i<=8;i++){
            m.box(.071,pitch-1,.09,silver,i*1.44,y+.17,.57);
            if(hash2(i,j)<.38)m.box(1.32,pitch-1.18,.04,"#b7b0a3",i*1.44+.7,y+.22,.58);
          }
        }
        continue;
      }
      if(f.pv==="seven") {
        if(i<4) apartments(m,w,top-bottom,near);
        continue;
      }
      // Avoid facing windows into the next party wall on the strip.
      // The two lots beyond the strip face the square on several sides.
      const piazza=f.pv==="corner" && (f.x0>X+120 || f.z0>Z+61 || i===1);
      if(!piazza && nightclubs.has(f.pv) && i!==0 && i!==2) continue;
      curtain(m,w,top-bottom,piazza?"parade":f.pv,f.id+i*19,near,!piazza && i===0);
      if(piazza && w>4 && near) arcade(m,w,f.id+i,top-bottom,f.x0>X+120);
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
  // Lit bar returns at the square. Fit the counter and window heads to the
  // slope at each bay rather than burying one end of the shop in the road.
  function arcade(m,w,id,h,low) {
    const n=Math.ceil(w/3),gap=w/n,ink=low?"#22212a":id%2?"#163a39":"#422331";
    const ox=m.ox+m.x,oz=m.oz+m.z;
    const grade=x=>groundH(ox+m.c*x,oz-m.s*x)-m.y;
    const lintel=3.36+Math.max(grade(-w/2),grade(w/2));
    const trim=id%2?"#e9c98a":"#b98a58";
    for(let j=0;j<n;j++){
      const x=(j+.5)*gap-w/2,y=grade(x)-.19,door=j===Math.floor(n/2);
      m.box(gap,lintel-y,.14,ink,x,y,.21);
      m.pane(gap-.19,lintel-y-.51,door?"#1c1d20":"#644134",x,y+.17,.291,{trim:5,glow:door?0:NIGHT});
      for(const s of [-1,1]){
        m.box(.12,lintel-y,.27,ink,x+s*(gap/2-.06),y,.29);
        m.box(.038,lintel-y-.26,.05,trim,x+s*(gap/2-.13),y+.11,.43);
      }
      m.box(gap,.16,.58,ink,x,lintel-.44,.34);
      m.box(gap,.091,.73,trim,x,lintel-.29,.38);
      if(!door){
        m.box(gap-.16,1.07,.28,ink,x,y,.23);
        m.box(gap-.17,.109,.57,"#895c40",x,y+1.07,.43,{trim:2});
        for(let k=0;k<7;k++){
          const dx=x+gap*(k-3)/8;
          m.box(.086,.14+.16*hash2(j,k),.083,k%2?"#8f6247":"#53785c",dx,y+1.19,.43);
          m.box(.042,.103,.04,trim,dx,y+1.29+.16*hash2(j,k),.43);
        }
      }else for(const s of [-1,1])m.box(.05,.73,.14,brass,x+s*.13,y+1.09,.4);
      if(!low)for(let k=0;k<6;k++){
        const u=x+gap*((k+.5)/6-.5),col=k%2?ink:cream;
        m.box(gap/6,.14,1.29,col,u,lintel,.73);
        m.box(gap/6,.26,.062,col,u,lintel-.21,1.35);
      }
      m.cyl(.13,.22,.16,7,"#ffcc77",x,lintel-.31,.95,{glow:NIGHT});
    }
    if(low){
      m.box(w,h-lintel+.22,.37,white,0,lintel-.12,.1,{trim:1});
      m.box(w,.33,.79,black,0,lintel-.15,.35);
      m.box(w,.21,.65,silver,0,h,.21);
    }
    for(let y=lintel+2.8;y<h-.5;y+=3.15){
      m.box(w,.21,.63,cream,0,y,.24);
      for(const dy of [.31,.97])m.box(w,.056,.046,ink,0,y+dy,.56);
      for(let j=0;j<5*n;j++)m.box(.037,.79,.032,ink,(j+.5)*gap/5-w/2,y+.2,.56);
    }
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
  // A run of granite setts laid in scallops. Each of the three fans has
  // its own running bond and follows exactly the carriageway's grade.
  function setts(m,section) {
    const palette=["#785d57","#6b5a55","#826b5f","#665652","#827369","#6b6464"].map(c=>rgbOf(c));
    const depth=.173, width=1.57, n=10;
    m.room(3*16*n*4,3*16*n*6);
    for(let bay=-1;bay<=1;bay++) for(let row=0;row<16;row++) {
      const u=(row-8)*depth;
      const stone=(a,t,col)=>{
        const k=a/n*2-1;
        const x=u+t+Math.sqrt(1.09-.616*k*k)-1.044;
        m.v(x,.084*x+.029,(bay+.5*k)*width,...col,24);
      };
      for(let j=0;j<n;j++) {
        const k=m.n,col=palette[Math.floor(hash2(row+16*section,j+11*bay)*palette.length)];
        const edge=i=>i===0||i===n?i:i+(row%2?.21:-.21);
        stone(edge(j)+.031,.005,col);stone(edge(j+1)-.031,.005,col);
        stone(edge(j+1)-.031,depth-.005,col);stone(edge(j)+.031,depth-.005,col);
        m.t(k,k+1,k+2);m.t(k,k+2,k+3);
      }
    }
  }
  function nightlife() {
    const blade=(name,fg)=>paintSign(49,212,g=>{
      g.fillStyle="#12161d";g.fillRect(0,0,49,212);g.textAlign="center";
      g.font="bold 25px Arial";g.fillStyle=fg;
      for(let j=0;j<name.length;j++) g.fillText(name[j],24,7+(j+.77)*197/name.length);
    },1);
    for(const [a,b,title,tint] of [[.7,10,"CLIQUE","#eee9fc"],[10,30,"havana","#45fbe1"],
        [30,43,"FOOTLOOSE","#97e8fc"],[43,55,"SOCITY","#dd4288"]]) {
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
          const timber=a===30 || a===43;
          m.box(timber?.27:.056,3.25,.14,timber?"#935834":silver,dx-w/count/2,dy,.41,{trim:timber?2:0});
          m.box(w/count,.15,.59,"#695d60",dx,dy-.04,.59);
          if(door) {
            m.box(.057,.82,.091,brass,dx+.54,dy+.86,.53);
            m.box(w/count,.056,.077,tint,dx,dy+2.82,.52,{glow:ALWAYS});
          } else {
            m.box(w/count-.07,.61,.15,"#302434",dx,dy,.52);
            for(let k=0;k<3;k++) m.pane(w/count-.12,.032,tint,dx,dy+.73+k*.093,.57,{glow:NIGHT});
          }
        }
        // Deep entrance steps, steel hoops and a lit projecting marquee.
        // Keep its toes within the kerbside strip beyond the pedestrian path.
        const blue=title==="havana",pink=a===43,span=Math.min(3.62,w*.48);
        const rise=blue?.62:.41;
        if(blue)for(let i=0;i<4;i++){
          const y=rise*(1-i/4);
          m.box(span,.76,.331,i%2?"#39363c":"#292831",0,y-.76,.69+i*.315,{trim:3});
          m.box(span,.034,.039,silver,0,y-.038,.86+i*.315);
        }
        for(const s of [-1,1]){
          const sx=s*w*.356;
          if(a===30){
            m.cyl(.22,.38,.54,10,white,sx,-.084*sx,1.13);
            m.cyl(.049,.049,.71,7,white,sx,.42-.084*sx,1.13);
            m.cyl(.34,.21,.38,10,"#f9e6c1",sx,1.03-.084*sx,1.13,{glow:NIGHT});
            m.box(.44,3.27,.37,"#805035",sx+.77,-.084*sx,.551,{trim:2});
            m.pane(.88,1.17,"#3b2524",sx-.59,1.14-.084*sx,.469);
            for(let j=0;j<6;j++)m.pane(.59-.12*(j%3),.053,j%2?cream:brass,sx-.59,1.38-.084*sx+j*.13,.482);
            continue;
          }
          const dx=s*(span*.5+.17);
          if(blue){
            m.box(.31,1.17,1.47,black,dx,rise-1.12,1.04);
            m.box(.33,.06,1.5,silver,dx,rise,1.04);
            const arc=i=>[dx,rise+.67+.52*Math.sin(i*Math.PI/10),1.14+.52*Math.cos(i*Math.PI/10)];
            for(let i=0;i<10;i++)m.beam(arc(i),arc(i+1),.029,silver);
            for(const z of [.62,1.66])m.cyl(.039,.039,.65,6,silver,dx,rise+.04,z);
          }
          // Projecting flat screens with a repeating waveform.
          m.box(w*.136,1.67,.15,black,sx,1.18-.084*sx,.63);
          for(let j=-6;j<=6;j++){
            const dy=.26+hash2(a+j,s)*.91;
            m.pane(w*.006,dy,j%3?tint:white,sx+j*w*.009,2-.084*sx-dy/2,.711,{glow:NIGHT});
          }
        }
        if(a===30){
          for(let j=0;j<5;j++)m.box(w,.221,.43,"#cfc9bc",0,2.91+.237*j,.61);
          m.box(w*.87,.13,1.64,cream,0,3.66,1.11);
        }else m.box(span+.98,.4,1.77,black,0,3.2,1.24);
        if(a!==30)for(let j=0;j<4;j++){
          const d=.24+j*.175;
          for(const s of [-1,1]){
            m.beam([0,3.173,1.16+d*s],[span*.54*d,3.173,1.16],.036,j%2?tint:white,{glow:ALWAYS});
            m.beam([0,3.173,1.16+d*s],[-span*.54*d,3.173,1.16],.036,j%2?tint:white,{glow:ALWAYS});
          }
          m.box(span+.99,.042,.059,j%2?tint:white,0,3.23+j*.086,2.126,{glow:NIGHT});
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
        } else {
          const n=Math.floor(w/.44);
          for(let j=0;j<n;j++){
            const x=(j+.5)*w/n-w/2;
            m.box(.065,3.08,.17,pink?"#813856":"#424858",x,3.91,.43);
            m.box(.078,.31+hash2(j,a)*.93,.053,tint,x,5.97,.54,{glow:NIGHT});
          }
          if(a===30)m.box(w,2.11,.19,cream,0,3.93,.51);
          m.box(w*.81,1.97,.18,black,0,4.01,.62);
          m.sign(label,Math.min(w*.73,8.4),1.67,0,4.12,.72);
        }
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
        const hue=u<20?"#f7429b":u<30?"#ee7456":"#bc4073";
        m.box(10,.14,.093,hue,0,2.95,.52,{glow:NIGHT});
        m.box(10,.093,.093,"#ffd488",0,2.82,.52,{glow:NIGHT});
        for(let k=-4;k<=4;k++){
          const x=k*1.07;
          m.pane(1.03,2.97,k%2?hue:"#bd602d",x,-.084*x-.32,-1.72,{trim:5,glow:NIGHT});
          m.box(.056,3.44,.059,black,x-.53,-.42,-1.69);
        }
        m.halo(0,2.72,.57,3.1,hue,.54);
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
      const [x,z]=pos(lane(u,-3.57));
      W3D.kit("palm_a",x,z,{solid:false,s:1.07+.19*hash2(j,4)});
      W3D.put(x,z,m=>{
        m.cyl(.59,.62,.394,12,"#716762",0,-.13);
        m.cyl(.641,.641,.078,12,silver,0,.254);
        m.cyl(.581,.581,.026,12,"#4b3930",0,.329);
        for(let k=0;k<7;k++) {
          const a=k*2.4;
          m.blob(.144,.134,.159,k%2?"#59713b":"#455a30",.431*Math.cos(a),.399,.431*Math.sin(a),{glow:6});
        }
      });
    }
    for(let j=0;j<25;j++) {
      const u=(j+.5)*16*.173;
      W3D.put(...pos(lane(u,0)),m=>setts(m,j),null,{ry:angle,y:23.23+.084*u});
    }
    for(let j=0;j<33;j++) for(const s of [-1,1]) {
      const [x,z]=pos(lane(2+j*2.12,s*2.65));
      W3D.put(x,z,m=>{
        m.cyl(.061,.055,.86,7,"#838992");
        m.cyl(.06,.06,.084,7,"#dad8c7",0,.71);
        m.cyl(.073,.068,.037,7,silver);
        m.cyl(.056,.051,.015,7,silver,0,.86);
      });
    }
    for(const u of [13,32,51,67]){
      const [x,z]=pos(lane(u,-2.98));
      W3D.put(x,z,m=>{
        m.cyl(.105,.065,5.14,8,"#848b91");
        m.cyl(.15,.12,.71,7,"#666a72");
        const p=i=>[0,5.14+.61*Math.sin(i*Math.PI/12),1.31-1.31*Math.cos(i*Math.PI/12)];
        for(let i=0;i<6;i++)m.beam(p(i),p(i+1),.062,silver);
        m.box(.34,.124,.96,silver,0,5.61,1.25);
        m.box(.3,.049,.89,"#fff4be",0,5.57,1.25,{glow:NIGHT});
      },null,{ry:angle});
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
  // The two splays face each other across the mouth of St George's Road.
  // The entrance position and header follow the edge used for collision.
  function apartments(m,w,h,near){
    const bays=Math.max(1,Math.round(w/3.24)),gap=w/bays,pitch=(h-4.1)/5;
    for(let j=0;j<5;j++){
      const y=4.1+pitch*j,depth=j===4?.98:1.28;
      m.box(w+.09,.24,depth,"#c7c3ba",0,y,depth/2);
      m.box(w+.09,.092,depth+.04,white,0,y+.2,depth/2);
      for(let i=0;i<bays;i++){
        const x=gap*(i+.5)-w/2;
        m.box(gap,pitch-.27,.06,"#726256",x,y+.27,.01);
        m.pane(gap-.37,pitch-.52,"#31373b",x,y+.29,.06,{trim:5});
        m.box(.22,pitch,depth-.12,"#c99a69",x-gap/2+.11,y,depth/2);
        if(!near)continue;
        m.box(.058,pitch-.3,.13,cream,x+.08,y+.27,.11);
        for(let k=0;k<11;k++)m.box(.028,.87,.037,"#a39d94",x+(k-5)*gap/11,y+.29,depth-.09);
      }
      m.box(w,.079,.083,white,0,y+1.15,depth-.09);
    }
    m.box(w+.23,.21,1.37,cream,0,h-.19,.67);
  }
  function square(){
    const wood="#492920",oak="#6f3f2d",shade="#26191a",gold="#f0ce8f";
    const hall=sign("THE LONG HALL",{w:228,h:60,font:"Georgia, serif",bg:shade,fg:gold,sub:"I R I S H   P U B",glow:.73});
    const advert=paintSign(94,144,g=>{
      g.fillStyle="#242129";g.fillRect(0,0,94,144);
      g.strokeStyle="#cdaa6e";g.strokeRect(3,3,88,138);
      g.fillStyle="#ede3cc";g.textAlign="center";g.font="bold 15px Georgia";
      g.fillText("LONG HALL",47,22,82);
      g.fillStyle="#c7a467";g.font="bold 11px Arial";g.fillText("LIVE SPORTS",47,123);
      g.font="8px Georgia";g.fillText("PACEVILLE",47,134);
      for(const x of [31,62]){
        g.fillStyle="#d8b882";g.beginPath();g.moveTo(x-14,42);g.lineTo(x+14,42);
        g.lineTo(x+9,101);g.lineTo(x-9,101);g.fill();
        g.fillStyle=x===31?"#261817":"#c17b32";g.fillRect(x-9,51,18,48);
        g.fillStyle="#faf0d7";g.fillRect(x-14,41,28,10);
      }
    },.12);
    const smash=sign("SMASH TAG",{w:149,h:55,bg:"#211c1a",fg:"#ffb62f",glow:.52});
    const menu=paintSign(91,59,g=>{
      g.fillStyle="#f5b831";g.fillRect(0,0,91,59);g.fillStyle="#372315";g.textAlign="center";
      g.font="bold 10px Arial";g.fillText("SMASH BURGERS",45,12,81);
      for(const [y,r,c] of [[28,10,"#d87325"],[31,5,"#713519"],[34,3,"#88a136"],[37,4,"#67321f"],[42,4,"#e48729"]]){
        g.fillStyle=c;g.beginPath();g.ellipse(46,y,25,r,0,0,Math.PI*2);g.fill();
      }
      g.fillStyle="#faf2cf";g.fillRect(21,49,49,4);
    },.4);
    const club=sign("CLUB 77",{w:131,h:55,bg:"#211b29",fg:"#ebc081",glow:.68});
    const myWay=sign("My Way",{w:128,h:56,font:"Georgia",bg:"#242126",fg:cream,glow:.65});
    W3D.put(40628.85,19565.8,m=>{
      // Panelled bar with an inset pair of doors, lit fanlight, carved
      // cornice and brass handrails. Leave a gap between the two terraces.
      m.box(6.02,5.48,.79,wood,0,-.94,.34,{trim:2});
      for(const [y,w,d,c] of [[.36,6,.92,shade],[3.24,6.15,1.01,oak],[3.42,6.05,.95,shade],
          [4.31,6.12,.94,oak],[4.44,6.32,1.1,shade],[4.57,6.31,1.21,wood]])
        m.box(w,.13,d,c,0,y,d/2,{trim:2});
      for(let i=-10;i<=10;i++)m.box(.096,.78,.12,oak,i*.278,3.56,.76,{trim:2});
      m.box(3.81,1.04,.31,shade,0,3.43,.96);
      m.sign(hall,3.68,.92,0,3.5,1.123);
      for(const dy of [3.44,4.44])m.box(3.77,.028,.07,brass,0,dy,1.14);
      m.cyl(.31,.38,.52,12,oak,2.19,.06,3.49,{trim:2});
      m.cyl(.38,.31,.51,12,oak,2.19,.58,3.49,{trim:2});
      for(const [y,r] of [[.17,.337],[.49,.39],[.67,.384],[.96,.335]])m.cyl(r,r,.052,12,black,2.19,y,3.49);
      m.box(.68,1.05,.11,oak,-2.1,.079,3.29);
      m.pane(.59,.95,"#222829",-2.1,.13,3.35);
      for(let i=0;i<8;i++)m.box(i%3?.35:.46,i%3?.019:.038,.016,i%3?cream:gold,-2.1,.25+i*.095,3.36);
      m.pane(2.65,4.31,black,0,5.4,.104);
      m.sign(advert,2.56,4.19,0,5.46,.123);
      for(let i=0;i<4;i++)m.box(2.69,.69,.38,"#94867a",0,-.09-i*.139,1.21+i*.36,{trim:1});
      for(const s of [-1,1]){
        m.pane(1.16,2.53,"#211c19",s*.59,.61,.762,{trim:5});
        m.pane(1.26,1.91,"#564234",s*2.12,1.21,.788,{trim:5,glow:NIGHT});
        for(let j=0;j<4;j++)m.box(.041,1.99,.046,wood,s*(1.64+.32*j),1.15,.83);
        m.box(1.36,.068,.35,oak,s*2.12,1.17,.95);
        // Overlapping jambs cast real shadows onto the lobby glazing.
        m.box(.079,2.54,.137,shade,s*.042,.595,.809);
        m.box(1.18,.53,.053,wood,s*.6,.59,.804,{trim:2});
        m.box(.95,.36,.057,oak,s*.6,.68,.82,{trim:2});
        for(const h of [1.12,2.71,3.09])m.box(1.21,.071,.088,wood,s*.6,h,.824);
        for(let k=-1;k<=1;k++)m.box(.032,.38,.083,brass,s*.61+k*.29,2.72,.84);
        m.pane(1.06,1.49,"#231b19",s*.61,1.19,.829,{trim:5});
        for(const h of [1.27,1.68,2.09]){
          m.box(1.21,.042,.05,oak,s*2.12,h,.85);
          for(let k=-3;k<=3;k++){
            const x=s*2.12+k*.157;
            m.box(.059,.21,.046,k%2?"#957043":"#756740",x,h+.044,.856,{glow:NIGHT});
            m.box(.027,.066,.035,brass,x,h+.248,.851,{glow:NIGHT});
          }
        }
        // Planted pots on the outer corners and a barrel by the rail.
        const px=s*2.79;
        m.box(.55,.58,.55,wood,px,.091,2.96,{trim:2});
        for(let j=0;j<11;j++){
          const d=j*2.4;
          m.blob(.151,.293,.133,j%2?"#415032":"#658441",px+.18*Math.cos(d),.79+.31*hash2(j,s),2.96+.191*Math.sin(d),{glow:6});
        }
        m.box(.04,.66,.13,brass,s*.146,1.39,.904);
        m.box(.071,1.59,.072,wood,s*1.15,1.14,.873);
        m.box(.071,1.59,.072,wood,s*.081,1.14,.873);
        for(const dx of [1.34,2.89]){
          m.box(.26,3.21,.36,wood,s*dx,.11,.93,{trim:2});
          for(let j=-1;j<=1;j++)m.box(.035,2.26,.067,oak,s*dx+j*.071,.76,1.12);
          for(const y of [.53,.71,2.97,3.12])m.box(.35,.113,.41,oak,s*dx,y,.97);
        }
        m.beam([s*1.39,1.52,1.15],[s*1.39,1.05,2.47],.051,brass);
        m.cyl(.031,.031,1,7,brass,s*1.39,.08,2.45);
        m.beam([s*2.4,3.95,1],[s*2.4,4.18,1.55],.059,black);
        m.cyl(.09,.22,.18,8,black,s*2.4,3.9,1.55);
        m.blob(.15,.19,.15,gold,s*2.4,3.78,1.55,{glow:NIGHT});
        m.halo(s*2.4,3.75,1.59,.89,gold,.55);
        m.box(1.5,.59,1.68,wood,s*2.24,-.21,1.79,{trim:2});
        for(const y of [.41,1.31])m.box(1.53,.091,.13,oak,s*2.24,y,2.59);
        for(const t of [-1,1]){
          m.box(.11,1.21,.11,wood,s*2.24+t*.72,.26,2.59);
          m.beam([s*2.24+t*.7,.45,2.59],[s*2.24-t*.7,1.3,2.59],.077,wood);
        }
      }
    },null,{ry:.135});
    for(const side of [-1,1]){
      const [a,b]=turn(side*2.21,2.21,.135);
      W3D.block(40628.85+a,19565.8+b,1.54,2.7,.135,groundH(40629,19567)-.27,groundH(40629,19567)+1.33,false);
    }
    W3D.lamp(40629,groundH(40629,19567)+3.55,19567,6.4,"#fead58",1.56);
    // Continue the woodwork along both sides of the hotel. The pavement
    // drops on St George's Road, so each bay has its own sill.
    for(const [x,z,ry,step] of [[40625.9,19566.2,angle,-1],[40631.8,19565.4,1.121,1]]){
      for(let i=0;i<4;i++){
        const u=step*(1.45+2.9*i);
        W3D.put(x+Math.cos(ry)*u,z-Math.sin(ry)*u,m=>{
          m.box(2.91,5.63,.97,wood,0,-1.06,.46,{trim:2});
          m.pane(2.58,2.23,"#43342b",0,.94,.963,{trim:5,glow:NIGHT});
          for(let j=-3;j<=3;j++)m.box(.051,2.33,.087,oak,j*.416,.92,1.01);
          m.box(2.91,.17,1.34,shade,0,3.24,.63);
          m.box(2.91,.21,1.18,oak,0,4.4,.56);
          m.box(2.9,.055,.32,oak,0,.92,1.1);
          if(i===1)m.sign(hall,2.57,.74,0,3.54,.98);
          if(i===3 && step<0)m.sign(club,2.59,1.04,0,3.32,1.34);
        },null,{ry});
      }
    }
    W3D.put(40615.3,19576,m=>{
      m.box(8.13,5.11,.88,"#d3c9b8",0,-1.04,.42,{trim:3});
      m.box(5.83,3.49,.27,"#ffc13a",0,.09,.94);
      m.pane(2.38,2.86,"#251d1d",0,.09,1.1,{trim:5});
      m.sign(smash,2.38,.58,0,2.37,1.13);
      for(const s of [-1,1]){
        m.sign(menu,1.46,1.2,s*2.1,s<0?1.62:.52,1.12);
        for(let j=-2;j<=2;j++){
          const x=s*2.1+j*.194,y=(s<0?.55:2.23)+.081*j;
          m.box(.154,.58,.022,j%2?"#dc6926":"#f3da84",x,y,1.112,{ry:.21});
        }
        m.box(1.04,.42,.021,"#ad3920",s*2.1,s<0?.33:2.04,1.14);
        m.cyl(.33,.37,3.59,14,white,s*3.38,.06,1.16);
        for(const y of [.16,3.42])m.cyl(.44,.45,.18,14,cream,s*3.38,y,1.16);
        m.box(.06,.59,.14,brass,s*.11,.84,1.17);
      }
      for(let i=-9;i<=9;i++)m.box(.16,.22,.46,cream,i*.409,3.47,1.28);
      m.box(8.36,.26,1.79,cream,0,3.64,.84);
      m.box(8.53,.11,1.94,white,0,3.9,.91);
    },null,{ry:Math.atan2(7.6,-.2)});
    // Short return from the corner to the strip.
    W3D.put(...pos(lane(58.5,5.72)),m=>{
      for(let i=-2;i<=2;i++){
        const x=i*1.38,y=-x*.084;
        m.pane(1.3,2.82,"#3b3838",x,y,.07,{trim:5});
        m.box(.079,3.1,.16,shade,x+.65,y,.14);
        m.box(1.38,.53,.23,i>0?"#87432d":"#ffb832",x,2.87,.16);
        m.box(1.38,.131,1.05,black,x,3.4,.51);
      }
      m.sign(smash,2.54,.51,-1.32,2.9,.299);
    },null,{ry:angle+Math.PI});
    // Low return overlooking Wilġa. Keep the earlier red club billboard
    // off this elevation. Extend the black glazing around the splay.
    W3D.put(40650,19571.5,m=>{
      m.box(7.32,2.82,.28,"#3c3a40",0,3.56,.46,{trim:3});
      for(let j=-4;j<=4;j++)m.box(.042,2.85,.054,black,j*.81,3.56,.621);
      m.box(7.47,.14,.75,shade,0,6.34,.33);
      m.sign(myWay,4.11,1.56,0,4.16,.649);
    },null,{ry:-1.2925});
    for(const [x,z,seed] of [[40648,19576.35,4],[40648.4,19584.1,9],[40640,19569,1]]){
      W3D.put(x,z,m=>{
        m.cyl(.61,.69,.48,12,"#786a61",0,-.14);
        m.cyl(.63,.63,.07,12,cream,0,.31);
        m.cyl(.32,.32,1.59,10,"#64523e",0,.34,0,{trim:2});
        maltaRoads.palm(m,0,1.88,0,seed);
      },m=>m.cyl(.29,.36,6,8,"#655442"));
    }
    // Seaview's shuttered ground floor, with barriers on the property side
    // of the kerb. The adjacent through street and crossing stay open.
    W3D.put(40647.5,19586.15,m=>{
      m.box(23.7,5.4,.49,"#7e7367",0,-1,.22,{trim:1});
      for(let i=-3;i<=3;i++){
        const x=i*3.33;
        m.box(3.16,3.41,.16,"#565557",x,-.34,.56);
        for(let j=0;j<23;j++)m.box(3.14,.034,.043,"#807f7e",x,.14+j*.127,.66);
        m.box(2.99,.84,.21,"#c1b4a0",x,3.15,.58);
        m.box(3.18,.72,.68,"#aaa59c",x,-.24,1.38,{trim:1});
        m.box(3.18,.51,.34,"#b9b7b0",x,.47,1.38,{trim:1});
        for(const s of [-1,1])m.box(.24,.14,.036,"#d87749",x+s*1.2,.68,1.56);
      }
      // The old entrance remains recessed under the faded fascia.
      m.box(9.97,.95,.45,"#522e2a",0,3.04,.84,{trim:3});
      m.box(10.24,.137,1.42,"#3b3938",0,3.97,.68);
      for(const s of [-1,1]) {
        m.box(.6,3.19,.84,"#514744",s*4.7,-.15,.77,{trim:1});
        m.box(.073,3.19,.31,silver,s*4.32,-.15,.84);
      }
      for(let j=0;j<4;j++)m.box(7.9,.22,.95-j*.18,"#9f9689",0,.19*j,.64,{trim:1});
      for(let j=-7;j<=7;j++)m.box(.02,.91,.021,"#6a4c44",j*.65,3.05,1.078);
      m.box(23.7,.19,1.16,cream,0,4.06,.48);
    },null,{ry:Math.PI+.036});
    W3D.block(40647.45,19584.77,23.22,.65,Math.PI+.036,28,30.44,false);
    // Follow the terrain's diagonal exactly. Dark setts continue across
    // the square, blending into the two kerbs where the paving narrows.
    for(const x of [40618,40638,40658])for(const z of [19576,19596]){
      W3D.put(x,z,m=>{
        m.room(441,2400);
        for(let j=-10;j<=10;j++)for(let i=-10;i<=10;i++){
          const a=x+i,b=z+j;
          const d=Math.min(a-40612,40665-a,b-19566,19592-b,(a+b-60197)*.7);
          const fade=smooth(-1,3,d),k=hash2(a,b)*17;
          const p=m.v(i,groundH(a,b)+.051-.19*(1-fade),j,98+k,94+k,89+k,28);
          if(j>-10 && i>-10 && d>-2){m.t(p,p-21,p-1);m.t(p-1,p-21,p-22);}
        }
      },null,{y:0});
    }
    // Two short ranks along the edges of the square. The first car on
    // either side of Wilġa sits clear of the five metre carriageway.
    for(const [x,z,seed,ry,paint] of [
      [40639.3,19574.14,7,1.69,"#b3bbc0"],[40643.98,19575.16,11,1.61,"#733637"],
      [40639.9,19582.22,11,1.96,"#bbbdb9"],[40644.42,19582.05,30,1.99,"#dfdfd5"],
      [40625.09,19571.03,11,2.18,"#373e3d"]
    ]){
      const car={...maltaCars.spec(seed),paint};
      W3D.put(x,z,m=>maltaCars.draw(m,car),m=>maltaCars.draw(m,car,true),{ry});
      W3D.block(x,z,car.length,1.65,ry,groundH(x,z)-.13,groundH(x,z)+1.46);
    }
    // Curved granite gutter at the junction. Set the iron grilles flush
    // with the stone and carry the parking paint over the change in grade.
    W3D.put(40631,19579,m=>{
      const p=(a,b,h=.048)=>[a,groundH(40631+a,19579+b)-m.y+h,b];
      const line=([a,b],[c,d],r,tint)=>{
        const t=r/Math.hypot(c-a,d-b),dx=(b-d)*t,dz=(c-a)*t;
        const k=m.n,rgb=rgbOf(tint);
        m.room(4,6);
        for(const [x,z] of [[a,b],[c,d]])for(const side of [-1,1])
          m.v(...p(x+dx*side,z+dz*side,.062),...rgb,11);
        m.t(k,k+1,k+2);m.t(k+1,k+3,k+2);
      };
      const path=[[-11.9,-11.9],[-9.5,-9.5],[-7,-7],[-5,-4.6],[-4,-2.5],[-3.1,-.9],[-1.6,.12],[0,.59],[2,.83],[5,1.12],[8,1.42],[11,1.72],[14,2.02],[17,2.32],[20,2.62],[23,2.92]];
      for(let i=1;i<path.length;i++) {
        const [a,b]=path[i-1],[c,d]=path[i],length=Math.hypot(c-a,d-b);
        const n=Math.ceil(length/.31);
        for(let j=0;j<n;j++){
          const q=k=>[lerp(a,c,k/n),lerp(b,d,k/n)];
          line(q(j+.024),q(j+.976),.047,j%3?"#6e6760":"#786e69");
        }
      }
      for(const [x,z] of [[-2.5,1.65],[5.42,-2.79],[13.63,1.53]]){
        m.box(.55,.042,.38,"#29282b",x,p(x,z,.05)[1],z);
        for(let i=-4;i<=4;i++)m.box(.027,.024,.34,"#6b635b",x+i*.058,p(x,z,.077)[1],z);
      }
      const bay=[[6,2.42],[6.6,5.29],[10.9,5.79],[15.8,6.24],[16.1,3.43],[11,2.91],[6,2.42]];
      for(let i=1;i<bay.length;i++)line(bay[i-1],bay[i],.079,"#d7a34a");
      for(let i=0;i<7;i++)line([6.66+i*.43,5.26],[6.01+i*.43,2.55],.055,"#c29959");
    });
    for(const side of [-1,1])for(let i=0;i<13;i++){
      const x=40650+i*2.89,z=19577.8+.1*(x-40629)+side*2.62;
      W3D.put(x,z,m=>{
        m.cyl(.074,.062,.93,8,"#56555a");
        m.cyl(.069,.068,.071,8,"#e6dcc1",0,.72);
        m.cyl(.086,.081,.047,8,silver,0,.91);
      });
    }
    // Ground-floor shops turn towards one another along the narrow lane.
    for(const side of [-1,1])for(let i=0;i<5;i++){
      const x=40664+i*8,z=19577.8+.1*(x-40629)+side*4.87;
      W3D.put(x,z,m=>{
        const ink=["#7d322b","#334e47","#453531","#725544","#30343e"][(i+side+5)%5];
        m.box(8,4.45,1.22,"#9e866b",0,-.89,-.54,{trim:1});
        m.box(7.87,.96,.55,ink,0,2.55,.26);
        m.box(7.93,.083,.95,cream,0,3.49,.46);
        for(let j=-2;j<=2;j++){
          m.pane(1.47,2.64,j?"#4f4c4a":"#1c1f21",j*1.57,-.04,.12,{trim:5});
          m.box(.085,2.64,.148,ink,j*1.57+.737,-.04,.168);
        }
        for(let j=-5;j<=5;j++)m.box(.7,.198,.97,j%2?ink:cream,j*.698,2.48,.62);
        if(!i && side===-1)m.sign(myWay,3.85,.76,0,2.68,.553);
      },null,{ry:-.1+(side>0?Math.PI:0)});
    }
  }
  // Local coordinates agree with the seven existing flights in maltaStreets.
  // Keep the door landings and the 30 m cross passage open.
  function stairTerraces(){
    const ry=-Math.atan2(40.8,58.6);
    // Reuse the original atlas rectangles. Crop separate prints out of
    // each one so the stair return and the doorway get different artwork.
    const crop=(s,l,r)=>({...s,u0:lerp(s.u0,s.u1,l),u1:lerp(s.u0,s.u1,r)});
    const disc=(g,x,y,r,col)=>{
      g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();
    };
    const vinyl=(g,w,h)=>{
      g.fillStyle="#111223";g.fillRect(0,0,w,h);
      const inks=["#d94129","#05a6ab","#f8226a","#f3a824","#63aa58","#6d57ae"];
      for(let j=0;j<216;j++){
        g.save();g.translate(hash2(j,43)*w,hash2(j,44)*h);g.rotate(hash2(j,45)*3);
        g.strokeStyle=g.fillStyle=inks[j%6];g.lineWidth=1+hash2(j,48)*3;
        if(j%3)g.fillRect(-3,0,4+hash2(j,47)*18,hash2(j,46)*4);
        else {g.beginPath();g.arc(0,0,2+hash2(j,47)*14,.23,3.76);g.stroke();}
        g.restore();
      }
    };
    // Stylised screen-printed profile with headphones and a record.
    const profile=(g,x,y,scale,c)=>{
      g.save();g.translate(x,y);g.scale(scale,scale);g.rotate(-.3);
      disc(g,-4,-4,21,"#151126");disc(g,-4,-4,19,c);disc(g,-4,-4,17,"#211932");
      g.fillStyle=c;g.beginPath();g.moveTo(1,-15);g.lineTo(12,-10);g.lineTo(10,-2);
      g.lineTo(14,4);g.lineTo(10,5);g.lineTo(6,13);g.lineTo(0,11);g.lineTo(-3,19);
      g.lineTo(-23,21);g.lineTo(-12,5);g.fill();
      g.fillStyle="#442641";g.fillRect(1,-4,11,3);g.fillRect(4,7,5,1);
      g.fillStyle="#fef4de";g.fillRect(5,-4,5,1);
      disc(g,-9,-3,8,"#27162c");disc(g,-9,-3,6,"#c04a5d");disc(g,-9,-3,4,c);
      g.restore();
    };
    const paper=paintSign(158,60,g=>{
      vinyl(g,158,60);
      for(let j=0;j<4;j++){
        g.save();g.translate(j*39+20,30);g.rotate((j%2?1:-1)*.21);
        g.fillStyle="#121121";g.fillRect(-16,-20,32,39);
        profile(g,3,-6,.69,j%2?"#65c6b7":"#e26c2f");
        g.fillStyle=j%2?"#be1642":"#e74629";g.fillRect(-16,-1,32,12);
        g.textAlign="center";g.fillStyle="#fff2db";g.font="900 10px Arial";
        g.fillText(["TOKYO","BEAT","CLUB","LIVE"][j],0,8,30);
        g.font="bold 5px Arial";g.fillText("SANTA RITA",0,16,30);g.restore();
      }
    },.53);
    const friday=paintSign(151,60,g=>{
      const fill=g.createLinearGradient(0,0,151,42);
      ["#132447","#104ecd","#f71d88","#f4ae29"].forEach((c,i)=>fill.addColorStop(i/3,c));
      g.fillStyle=fill;g.fillRect(0,0,151,60);g.strokeStyle="#ff9bc7";
      for(let j=0;j<6;j++) {g.beginPath();g.arc(39,28,6+j*7,0,TAU);g.stroke();}
      profile(g,36,31,1.62,"#70d7ee");
      g.fillStyle="#f8ebfd";g.textAlign="center";g.font="bold 10px Arial";g.fillText("FABULOUS",99,23);
      g.font="italic 900 19px Arial";g.fillText("FRIDAYS",99,42,88);
    },.68);
    const events=paintSign(128,116,g=>{
      vinyl(g,64,116);
      profile(g,32,46,1.37,"#fa9c49");
      g.fillStyle="#d52a2b";g.fillRect(6,40,52,13);
      g.fillStyle="#ffeed6";g.textAlign="center";g.font="900 12px Arial";g.fillText("TOKYO",32,51,49);
      g.fillStyle="#101420";g.fillRect(9,82,46,27);
      g.fillStyle="#ff4962";g.font="bold 9px Arial";g.fillText("TOKYO",32,92);
      g.fillStyle=white;g.font="bold 6px Arial";g.fillText("FREE ENTRY",32,101);
      g.fillStyle="#151830";g.fillRect(64,0,64,116);
      const sheen=g.createLinearGradient(108,0,85,100);
      sheen.addColorStop(0,"#9a6f5c");sheen.addColorStop(.38,"#242948");sheen.addColorStop(1,"#50738a");
      g.fillStyle=sheen;g.fillRect(81,0,47,116);
      for(let i=0;i<177;i++)disc(g,82+hash2(i,54)*46,hash2(i,65)*116,hash2(i,33)*1.2,i%4?"#927078":"#e9bf74");
      profile(g,109,57,1.49,"#d4b2ac");
      g.strokeStyle="#825165";g.lineWidth=1.2;
      g.beginPath();g.arc(108,62,6,.03,1.66);g.stroke();
      disc(g,118,51,1.7,"#452944");
      disc(g,119,50,.69,"#ffe8d1");
      g.fillStyle="#fff2d7";g.font="bold 7px Georgia";g.fillText("Hugo’s",74,14,18);
      g.font="italic bold 6px Georgia";g.fillText("Passion",74,22,19);
      for(let i=0;i<8;i++)g.fillRect(67,78+i*3,i%3?11:7,1);
    },.49);
    const tokyo=crop(events,0,.49),passion=crop(events,.51,1);
    const grill=sign("CHICKEN HUT",{w:144,h:52,bg:"#14141c",fg:"#f6e4cd",sub:"GRILL • TAKE AWAY",font:"Georgia",glow:.21});
    const drinks=paintSign(154,60,g=>{
      const bg=g.createLinearGradient(0,0,135,50);
      bg.addColorStop(0,"#33283a");bg.addColorStop(.71,"#0e2124");bg.addColorStop(1,"#454224");
      g.fillStyle=bg;g.fillRect(0,0,154,60);
      g.fillStyle="#f0f6cd";g.textAlign="center";g.font="italic 900 24px Arial";g.fillText("241",55,31,38);
      g.font="bold 7px Arial";g.fillStyle="#f7b65c";g.fillText("COCKTAILS",55,40,39);
      for(const [x,y,c,l] of [[17,14,"#af4d38","#e89f47"],[92,24,"#228494","#f5f3dd"],[120,13,"#b49b22","#fbec51"]]){
        const grad=g.createLinearGradient(x,y,x,y+31);
        grad.addColorStop(0,l);grad.addColorStop(.47,c);grad.addColorStop(1,"#e5f3eb");
        g.fillStyle=grad;g.beginPath();g.moveTo(x-11,y);g.lineTo(x+11,y);g.lineTo(x+7,y+29);g.lineTo(x-7,y+29);g.fill();
        g.strokeStyle="#ebeecc";g.stroke();
        g.fillStyle="#f4efb0";g.fillRect(x-6,y+5,1,17);
        g.beginPath();g.moveTo(x+4,y+7);g.lineTo(x+8,y-8);g.stroke();
        disc(g,x-7,y,6,"#4f8736");disc(g,x-7,y,4,"#c5ce59");
      }
      g.fillStyle="#152445";g.fillRect(135,0,19,60);
      for(let j=0;j<6;j++)for(const x of [140,149])disc(g,x,j*10+5,3,j%2?"#4a698b":"#2e87af");
    },.57);
    const lower=(m)=>{
      // The poster return stops short of the side passage. A glazed inset
      // has a stepped metal frame and a bright strip of LEDs above it.
      m.box(5.58,3.22,1.37,black,7.16,.29,-2.17);
      m.sign(tokyo,1.38,2.75,4.364,.68,-2.173,{ry:-Math.PI/2});
      m.sign(tokyo,1.46,2.73,5.095,.69,-1.478);
      m.sign(tokyo,.66,1.51,6.167,1.89,-1.476);
      m.sign(paper,3.47,.61,8.218,2.8,-1.478);
      m.sign(paper,4.1,.91,7.889,.69,-1.478);
      m.sign(crop(paper,.28,.97),.67,.36,6.169,1.58,-1.478);
      m.box(3.22,1.28,.11,"#0a0e14",8.027,1.51,-1.39);
      m.sign(friday,3.1,1.16,8.027,1.57,-1.328);
      for(const h of [1.49,2.778])m.box(3.29,.049,.145,"#686371",8.027,h,-1.355);
      m.sign(paper,4.74,.542,7.1,3.997,-1.431);
      for(let j=0;j<21;j++)m.box(.196,.061,.071,j%3?"#d03557":"#ffad38",4.59+j*.25,3.37,-1.42,{glow:NIGHT});
      for(let j=0;j<4;j++)m.box(5.62,.125,.07,"#704b32",7.16,3.53+.14*j,-1.48,{trim:2});
      m.box(5.67,.155,1.92,"#17161f",7.16,4.12,-1.92);
      for(const z of [-1.04,-1.55])m.box(5.39,.043,.048,"#da2055",7.2,4.09,z,{glow:NIGHT});
      m.halo(7,2.33,-1.28,1.63,"#ef216b",.3);
      // Shallow limestone shop threshold opposite the poster wall.
      for(let j=0;j<2;j++) {
        const z=1.91+j*.278,h=1.27+j*.154;
        m.box(4.14,.92,.53,"#b79e85",7.89,h-.92,z,{trim:3});
        m.box(4.18,.053,.575,"#dac4a7",7.89,h,z);
      }
      const timber="#593b2e";
      m.box(4.1,2.68,.15,"#d6c2a8",7.89,1.44,2.368,{trim:3});
      for(const x of [6.62,7.68]){
        m.box(1.075,2.45,.098,timber,x,1.48,2.24,{trim:2});
        m.pane(.929,2.19,"#53616a",x,1.61,2.181,{trim:5,ry:Math.PI});
        m.box(.035,2.19,.05,timber,x,1.61,2.148);
        m.box(.925,.114,.057,"#674330",x,2.475,2.142);
        m.box(.925,.047,.046,"#865337",x,3.445,2.145);
        m.box(.935,.071,.048,brass,x,1.593,2.156);
        for(const h of [1.84,2.038,3.27])m.box(.887,.018,.039,"#7d5361",x,h,2.152);
        // Recessed circular pulls on the timber doors.
        for(let j=0;j<12;j++){
          const p=k=>[x+(x<7?.38:-.38)+.104*Math.cos(k*TAU/12),2.53+.104*Math.sin(k*TAU/12),2.071];
          m.beam(p(j),p(j+1),.016,silver);
        }
        m.box(.061,.061,.095,brass,x+(x<7?.38:-.38),2.499,2.085);
      }
      for(const x of [8.6,9.87]) m.box(.08,2.66,.082,black,x,1.48,1.675);
      m.box(4.17,.1,.89,black,7.9,4.08,2.03);
      for(let j=0;j<5;j++)m.box(.76,.038,.69,"#d6eef5",6.25+j*.82,4.04,2.04,{glow:NIGHT});
      m.box(4.15,.074,.084,"#f41e38",7.9,3.894,2.176,{glow:NIGHT});
      m.box(.228,.258,.171,black,8.42,2.816,2.17);
      for(const s of [-1,1])m.beam([8.42+s*.071,2.81,2.035],[8.42+s*.12,3.065,2.035],.018,black);
      m.box(.156,.185,.152,"#f9cc8f",8.42,2.857,2.124,{glow:NIGHT});
      m.cyl(.19,.054,.137,4,black,8.42,3.06,2.13);
      // Bronze window rails turn the corner above the stone landing.
      for(let j=0;j<4;j++) {
        const x=10.72+j*1.18;
        m.pane(1.126,1.38,"#486270",x,2.43,1.609,{trim:5,ry:Math.PI});
        m.box(.06,1.61,.085,black,x-.583,2.39,1.575);
      }
      m.box(4.87,.128,.38,"#8d7762",12.44,2.34,1.734);
      m.box(4.92,.095,1.63,black,12.45,3.849,1.92);
      m.box(4.97,.76,.199,"#211d22",12.45,3.884,1.221);
      m.sign(grill,4.62,.614,12.42,3.96,1.111,{ry:Math.PI});
      // Steel service stair on the adjoining façade.
      for(let k=0;k<5;k++){
        const h=5.4+k*1.58;
        m.box(4.12,.087,1.17,"#7a7779",13,h,2.11);
        m.beam([10.94,h+1.05,1.52],[15.07,h+1.05,1.52],.038,silver);
        m.beam([10.94,h+(k%2)*1.58,1.56],[15.07,h+(1-k%2)*1.58,1.56],.067,black);
        for(let j=0;j<10;j++)m.box(.032,1.08,.034,silver,10.98+j*.451,h,1.548);
      }
    };
    const upper=m=>{
      const steel="#68707f",frame="#1d1e2c",mahogany="#643842";
      // Folded roof. Leave the V-shaped front open, so the coloured inner
      // screen, beams and recessed light strips remain visible through it.
      const a=[-.45,3.09,-1.183];
      for(const side of [-1,1]) {
        const end=[-.45,side>0?3.46:4.32,side>0?.245:-3.88];
        const color=side>0?"#77e7f6":"#f55aac";
        m.beam(a,end,.061,frame);
        m.beam([-.384,a[1],a[2]],[-.384,end[1],end[2]],.018,color,{glow:NIGHT});
        const k=m.n;
        m.room(4,12);
        m.v(...a,113,125,141);m.v(...end,162,177,180);
        m.v(-4.62,a[1],a[2],65,61,95);m.v(-4.62,end[1],end[2],83,114,139);
        for(const [p,q,r] of [[0,1,2],[1,3,2]]) {
          m.t(k+p,k+q,k+r);m.t(k+p,k+r,k+q);
        }
        m.beam(end,[-4.62,end[1],end[2]],.054,frame);
        const n=side>0?3:6;
        for(let j=0;j<n;j++){
          const t=(j+.5)/n,h=lerp(a[1],end[1],t),z=lerp(a[2],end[2],t);
          const width=Math.abs(end[2]-a[2])/n;
          m.pane(width+.016,h-2.89,side>0?"#613761":j%2?"#ad4875":"#89405b",-1.07,2.863,z,{ry:Math.PI/2});
          m.box(.026,h-2.78,.016,steel,-.45,2.78,z);
          for(const depth of [-.61,-.77,-.94])
            m.box(.037,.026,.05,j%2?white:color,depth,h-.11,z,{glow:ALWAYS});
          m.box(.034,.024,width,color,-.79,2.829,z,{glow:NIGHT});
        }
      }
      // The prow extends over the menu and meets the diamond soffit.
      for(let i=0;i<8;i++) {
        const k=m.n,z=-1.141-i*.33475;
        const height=t=>3.061+(-t-1.141)*.427;
        m.room(4,6);
        for(const a of [z,z-.33475]){
          m.v(.243,2.957,a,225,87,161);
          m.v(.243,height(a),a,...rgbOf(i%3?"#874f79":"#743f67"));
        }
        m.t(k,k+2,k+1);m.t(k+2,k+3,k+1);
        m.box(.035,height(z)-2.905,.016,steel,.308,2.905,z);
        m.box(.036,.027,.228,"#fd6fb9",.322,2.989,z-.167,{glow:NIGHT});
        if(i>2) m.box(.021,height(z)-3.041,.012,"#de76b1",.308,3.024,z-.167,{glow:NIGHT});
      }
      m.beam([.416,3.061,-1.141],[.416,4.204,-3.819],.055,frame);
      m.beam([.416,3.061,-1.141],[.416,3.395,.221],.053,frame);
      m.beam([.46,3.044,-1.14],[.46,4.183,-3.819],.017,"#ec89c0",{glow:NIGHT});
      m.box(.14,.093,4.15,black,-.46,2.725,-1.79);
      m.box(.081,2.66,.089,black,-.468,.15,-1.311);
      m.box(.103,3.21,.109,black,-.468,1.068,-3.818);
      // The restaurant's illuminated menu turns across the head of
      // the stone plinth. Its outer edge meets the narrower drinks list.
      m.box(.12,1.244,2.634,black,.608,1.703,-2.491);
      m.sign(crop(drinks,0,.87),1.762,1.115,.682,1.776,-2.116,{ry:Math.PI/2});
      m.sign(crop(drinks,.885,1),.693,1.115,.682,1.776,-3.432,{ry:Math.PI/2});
      m.halo(-.21,3.24,-2.497,2.21,"#f73591",.44);
      m.halo(-.19,3.14,-.524,1.18,"#9946cf",.27);
      for(let j=0;j<11;j++){
        const y=-.064+j*.164;
        m.box(.127,.159,2.625,j%3?"#948476":"#a49081",.61,y,-2.487,{trim:2});
        m.box(1.014,.158,.106,j%3?"#938775":"#a29076",.114,y,-1.274,{trim:2});
      }
      m.box(1.03,1.21,.11,black,.11,1.668,-1.263);
      for(const y of [1.687,2.916])m.box(.118,.054,2.637,steel,.663,y,-2.49);
      m.box(.186,.092,2.69,black,.637,2.946,-2.472);
      m.box(.091,.029,2.59,"#a13b72",.672,2.991,-2.491,{glow:NIGHT});
      m.box(.172,1.643,2.642,"#584449",.497,-.051,-2.491,{trim:2});
      for(const y of [1.03,1.357,1.53])m.box(.013,.017,2.592,"#726165",.678,y,-2.493);
      m.box(.109,.031,2.69,silver,.673,3.04,-2.476);
      // Slim side guardrails above the restaurant room below the awning.
      for(const h of [.98,1.35,1.68,2.046])m.box(4.316,.035,.038,steel,-2.36,h,-1.232);
      for(const x of [-.233,-1.77,-3.24,-4.49]) m.box(.063,2.571,.062,frame,x,.115,-1.231);
      for(let i=0;i<5;i++){
        m.box(4.48,.171,.126,i%2?"#826b5a":"#725747",-2.32,-.114+i*.18,-1.244,{trim:2});
      }
      // The hotel return above the restaurant has a gridded curtain
      // wall punctuated by paired triangular gold and violet spandrels.
      const glass=["#2e3c52","#324355","#2c354b","#303e60","#423657"];
      for(let j=0;j<5;j++){
        const h=4.387+j*1.782;
        for(let col=0;col<8;col++) {
          const z=-.02-col*.454;
          m.pane(.465,1.794,glass[(j*2+col)%5],.201,h,z,{trim:5,ry:Math.PI/2});
          m.box(.067,1.768,.032,"#48495b",.243,h,z-.23);
          const k=m.n;
          m.room(6,6);
          const warm=col%3===0?"#81495a":col%2?"#675065":"#806047";
          for(const [dz,dh,c] of [[-.226,0,"#4b3751"],[-.226,.622,"#604566"],[.226,0,"#88495c"],
            [.226,0,warm],[-.226,.622,warm],[.226,.622,"#3d344b"]])
            m.v(.253,h+dh,z+dz,...rgbOf(c));
          m.t(k,k+1,k+2);m.t(k+3,k+4,k+5);
        }
        m.box(.07,.054,3.648,frame,.272,h,-1.607);
        m.box(.041,.026,3.648,"#686073",.265,h+.647,-1.607);
        m.box(.48,1.789,.72,"#64657d",.035,h,-3.785,{trim:3});
      }
      m.box(1.58,.191,4.465,frame,-.495,4.348,-2.014);
      m.box(1.69,8.89,.154,steel,-.62,4.396,.18);
      // End-on glazing above the low glazed terrace. Deck lights run
      // out towards the edge of the soffit instead of hanging like poles.
      m.box(2.36,.127,4.786,frame,-.504,4.238,-2.058);
      m.box(.124,.034,4.755,steel,.683,4.301,-2.046);
      m.box(.07,.031,4.757,"#845e93",.671,4.268,-2.046,{glow:NIGHT});
      for(let j=0;j<11;j++){
        const z=.121-j*.426;
        m.pane(.432,.949,glass[j%5],.093,3.276,z,{trim:5,ry:Math.PI/2});
        m.box(.037,.941,.024,steel,.122,3.276,z-.214);
        for(let k=0;k<7;k++)
          m.box(.032,.024,.027,j%3?"#ffe3b8":"#8589ff",.128+k*.081,4.204,z,{glow:ALWAYS});
        m.box(.055,.036,.435,j%2?"#335bb9":"#874682",.147,3.716,z,{glow:NIGHT});
      }
      m.halo(-.491,4.17,-1.124,1.31,"#3f64ea",.23);
      for(let j=0;j<5;j++){
        const x=-1.62-j*1.23;
        m.pane(1.23,2.91,glass[j],x,3.238,-1.899,{trim:5});
        m.box(.067,3.05,.084,frame,x-.591,3.222,-1.805);
      }
      // Passion has a backlit ground floor and a thin steel rim on
      // the upper terrace. The clear openings expose the tables behind.
      m.box(6.58,2.76,.23,frame,-1.51,-.443,2.526);
      m.box(6.71,.109,1.31,steel,-1.51,2.291,2.067);
      for(let j=0;j<6;j++){
        const x=-4.161+1.053*j;
        m.pane(1.028,2.183,j%2?"#513546":"#442c35",x,.063,1.997,{trim:5,ry:Math.PI});
        m.box(.054,2.279,.079,frame,x+.516,.05,1.924);
        for(let n=0;n<3;n++){
          const y=.594+.547*n;
          m.box(1.013,.253,.031,n===1?"#e19452":"#a4492e",x,y,1.969,{glow:NIGHT});
          m.box(1.013,.05,.043,mahogany,x,y+.255,1.929);
          for(let i=-2;i<=2;i++){
            const u=x+i*.163,h=.132+hash2(i,j)*.086;
            m.box(.083,h,.076,i%2?"#465342":"#4c2d30",u,y+.259,1.867);
            m.box(.04,.076,.054,"#6a503e",u,y+.255+h,1.867);
          }
        }
        m.box(.037,1.119,.043,steel,x+.54,2.4,1.423);
        m.box(.061,.151,.063,silver,x+.54,2.414,1.423);
        m.box(.8,.05,.52,mahogany,x,2.85,2.114);
        m.cyl(.049,.04,.46,7,black,x,2.4,2.124);
        m.cyl(.037,.046,.106,7,"#ffba75",x,2.899,2.111,{glow:NIGHT});
        m.pane(.985,1.604,glass[j%5],x,2.432,2.264,{trim:5,ry:Math.PI});
        m.box(.035,.043,.056,j%2?"#4a8bcb":"#e63168",x+.545,3.464,1.43,{glow:NIGHT});
      }
      m.halo(-.01,1.537,1.669,1.669,"#f3863a",.236);
      m.box(6.647,.047,.071,"#7692a6",-1.496,3.497,1.419);
      m.box(6.649,.013,.032,"#82a5e5",-1.496,3.472,1.397,{glow:NIGHT});
      // Return the fascia around the masonry pier, clear of the balcony.
      m.box(.89,2.518,1.063,black,2.349,.699,1.892);
      m.box(.212,.687,.53,"#26374c",2.884,1.381,1.934,{trim:2});
      m.box(.067,.591,.437,frame,2.992,1.424,1.935);
      m.box(.082,.124,.326,steel,3.004,1.834,1.934);
      m.box(4.37,.173,.311,black,.092,4.056,1.369);
      m.sign(passion,.929,.662,2.807,2.532,1.863,{ry:Math.PI/2});
      m.box(7.623,.087,.136,"#1b1e29",-1.041,2.26,1.398);
      m.box(.16,.086,1.088,"#93969c",2.762,2.445,1.887);
      m.box(.124,.061,1.089,steel,2.761,3.194,1.886);
      m.box(1.095,.084,.074,steel,2.266,2.441,1.387);
      m.box(1.062,.056,.048,steel,2.272,3.2,1.375);
      m.box(.911,.633,.051,"#38404a",2.327,2.524,1.346,{trim:5});
      m.pane(.887,.61,"#36516e",2.322,2.536,1.312,{ry:Math.PI,trim:5});
      for(const x of [1.947,2.766])m.box(.039,.675,.044,steel,x,2.523,1.317);
      for(const z of [1.369,2.352])m.box(.036,.681,.032,steel,2.808,2.523,z);
      m.box(1.177,.521,.602,black,2.294,3.767,1.623);
      m.box(1.106,.031,.087,"#dbc6ae",2.296,3.753,1.353,{glow:NIGHT});
      m.box(6.69,.159,1.351,black,-1.494,4.212,2.079);
      for(let j=0;j<23;j++)m.box(.13,.052,.075,"#b391c7",-4.719+j*.285,4.177,1.412,{glow:NIGHT});
      for(const x of [-4.77,-2.71,1.878])m.box(.075,1.962,.083,frame,x,2.398,1.482);
    };
    function block(u,v,w,d) {
      const [x,z]=turn(u,v,ry);
      W3D.block(40516.8+x,19483.5+z,w,d,ry,14,24.53);
    }
    block(37.16,-2.17,5.58,1.37);
    block(37.89,2.13,4.14,.88);
    block(58.08,-1.98,5.24,1.54);
    block(59.01,2.065,7.61,1.369);
    for(let i=0;i<7;i++){
      const [u,v]=turn(i*10,0,ry),y=15+1.16*i;
      W3D.put(40516.8+u,19483.5+v,m=>{
        if(i===3){lower(m);return;}
        if(i===6){upper(m);return;}
        for(const side of [-1,1]){
          const z=side*1.674,wall=side*2.23,timber=side>0?"#5b4035":"#785744";
          for(let j=0;j<7;j++)
            m.box(5.18,.14,.044,timber,2.6,.11+j*.149,z,{trim:2});
          m.box(5.21,.068,.14,silver,2.6,1.17,z);
          if(side<0 && (i===2 || i===4)){
            // Abstract, high contrast event panels made from geometric strips.
            m.box(5.11,1.19,.08,"#161422",2.6,1.25,z-side*.05);
            for(let j=0;j<25;j++){
              const x=.17+j*.193,h=hash2(j,i)*.4;
              const col=["#e63958","#f69932","#039eaa","#972ca0","#3365c9"][j%5];
              m.beam([x,1.27+h,z-side*.109],[x+.37,2.4-h,z-side*.109],.074,col,{glow:NIGHT});
              m.box(.147,.13,.018,j%2?white:col,x,2.18-h,z-side*.201);
            }
            continue;
          }
          if(side<0 && i>=5){
            // Twin pitched light boxes over the upper terrace.
            for(const s of [-1,1]){
              const from=[2.6,3.19,z],to=[2.6+s*2.53,3.88,z];
              m.beam(from,to,.071,silver);
              m.cyl(.064,.064,2.63,6,black,to[0],1.24,z);
              for(let j=0;j<9;j++){
                const h=(j+.5)/9;
                m.box(.292,.085,1.08,cream,2.6+s*2.53*h,3.19+.69*h,wall);
                m.box(.218,.042,.082,j%2?"#e598dd":"#9cd7ff",2.6+s*2.53*h,3.1+.69*h,z,{glow:NIGHT});
              }
            }
          }
          // Slatted sunshades over the patio, low chairs and pub high tops.
          if(side<0 && i===1){
            for(let j=0;j<13;j++)m.box(.39,.09,1.4,cream,.2+.4*j,3.59,-2.12);
            for(const x of [.15,4.96])m.cyl(.046,.046,2.41,6,black,x,1.23,-1.73);
          }
          for(const x of [1.28,3.91]){
            m.cyl(.143,.143,.05,7,black,x,1.24,wall);
            m.cyl(.051,.046,.82,7,black,x,1.27,wall);
            m.box(.76,.071,.55,"#bb8c5d",x,2.06,wall,{trim:2});
            for(const s of [-1,1]){
              const dx=x+s*.68,c=i===1&&side<0?"#78823b":"#732d36";
              m.cyl(.056,.047,.58,6,black,dx,1.24,wall);
              m.box(.41,.11,.42,c,dx,1.82,wall);
              m.box(.068,.33,.42,c,dx+s*.18,1.91,wall);
            }
            m.cyl(.052,.062,.138,7,"#b8d4d6",x+.18,2.13,wall);
            m.cyl(.056,.038,.218,7,"#4b6854",x-.13,2.13,wall);
            m.cyl(.024,.024,.091,6,"#60835e",x-.13,2.34,wall);
          }
        }
      },null,{y,ry});
    }
  }
  // Keep the sign budget of the old four boards. Two thin strips share
  // each small tile. Separate UVs keep lettering clear of its neighbour.
  function bayLettering() {
    const logo=paintSign(213,53,g=>{
      g.font="47px Times New Roman, serif";g.textAlign="center";
      g.shadowColor="#14273b";g.shadowBlur=2;g.shadowOffsetY=2;
      g.lineWidth=2.1;g.strokeStyle="#aac7ce";g.strokeText("bay street",106,39,205);
      g.fillStyle="#185579";g.fillText("bay street",106,39,205);
    },-1);
    function pair(a,b) {
      const tile=paintSign(104,48,g=>{
        for(const [i,[text,bg,fg,font]] of [a,b].entries()) {
          g.fillStyle=bg;g.fillRect(0,24*i,104,24);
          g.fillStyle=fg;g.font=font||"bold 16px Arial";
          g.textAlign="center";g.textBaseline="middle";g.fillText(text,52,i*24+13,97);
        }
      },.94);
      const mid=(tile.v0+tile.v1)/2;
      return [{...tile,v0:mid+1/2048},{...tile,v1:mid-1/2048}];
    }
    const [food,parking]=pair(["McDonald’s","#858d94","#ffffff"],["FREE PARKING @","#123947","#ffffff"]);
    const [hotel,kebab]=pair(["INTERCONTINENTAL","#ebeeec","#222c3e","bold 15px Georgia"],["KEBAB","#8c1e32","#fff8e8","bold italic 17px Arial"]);
    const [cafe,shop]=pair(["McCafé","#353535","#ffffff","italic bold 18px Georgia"],["SPRINGFIELD","#ecf2f4","#253443"]);
    return {logo,food,parking,hotel,kebab,cafe,shop};
  }
  // Each panel covers the full depth to the glazing line. Fine seams
  // are front-facing strips, keeping the balconies open in side views.
  function bayPanels(m,x,y,w,h,z,depth,col,seam) {
    m.box(w,h,depth,col,x,y,z-depth/2,{glow:1});
    for(let i=1;i<h/.46;i++) m.pane(w,.023,seam,x,y+i*.46,z+.018);
    const cuts=Math.ceil(w/2.93);
    for(let i=1;i<cuts;i++) m.pane(.026,h,seam,x+w*(i/cuts-.5),y,z+.01);
  }
  function bayRail(m,w,x,y,z,deck) {
    m.box(w,.064,.072,"#d4d8d8",x,y+1.05,z);
    m.box(w,.092,.091,"#47585a",x,y+.064,z);
    const n=Math.ceil(w/1.43),d=w/n;
    for(let i=0;i<n;i++) {
      const a=x-w/2+d*i;
      m.box(.043,1,.042,silver,a,y+.06,z);
      if(deck) {
        // Leave sightlines through the balustrade. Channelled green glass
        // shows at the base and high specular edges.
        m.box(d-.025,.26,.047,"#568687",a+d/2,y+.11,z);
        m.box(d-.025,.024,.05,"#b6d4d5",a+d/2,y+.88,z);
        m.box(.1,.085,.11,silver,a+.12,y+.22,z);
      } else m.pane(d-.018,.91,i%2?"#81a9af":"#648485",a+d/2,y+.14,z,{trim:5});
    }
  }
  function bayArcade(m,w,y,n,cols,front) {
    const gap=w/cols;
    m.box(w,n*3.07,.19,"#29343a",0,y,.58);
    for(let i=0;i<n;i++) {
      const floor=y+3.07*i;
      m.box(w,.18,front-.53,"#848882",0,floor,(front+.53)/2);
      for(let j=0;j<cols;j++) {
        const x=(j-(cols-1)/2)*gap;
        m.pane(gap-.24,2.74,"#334e5c",x,floor+.18,.697,{trim:5});
        m.box(.068,2.72,.109,black,x,floor+.17,.73);
        bayRail(m,gap-.12,x,floor+.18,front-.1,false);
      }
    }
    for(let j=1;j<cols;j++) m.cyl(.188,.188,n*3.07,10,"#b2b5b4",j*gap-w/2,y,front-.06);
  }
  function bayStreet() {
    const labels=bayLettering(),base=15.54,alloy="#e4e9ec",joint="#757b80";
    // East elevation of the south wing. The cladding and the lettering
    // continue around the corner above the open pedestrian street.
    W3D.put(40489.54,19487,m=>{
      m.box(12.3,9.15,.65,"#313a45",0,-1,.27);
      for(let j=-3;j<=3;j++) {
        const x=j*1.73;
        for(const y of [-.38,4.78]) m.pane(1.68,3.47,j%3?"#384a52":"#546877",x,y,.69,{trim:5});
        m.box(.067,8.41,.08,silver,x-.85,-.32,.72);
      }
      for(const x of [-6,-1.17,5.97]) m.cyl(.23,.23,9.5,12,"#777f81",x,-.38,1.61);
      m.box(12.3,.45,1.66,silver,0,3.59,1.15);
      m.box(12.31,.9,1.36,"#899096",0,4,1.19,{glow:1});
      m.box(6.13,.91,.19,"#9fa4a3",2.19,5,1.67);
      m.sign(labels.food,5.91,.97,2.17,5,1.79);
      m.sign(labels.cafe,2.06,.72,-2.68,5.11,1.91);
      m.box(1.2,1.03,.091,"#253136",-5,4.98,1.91);
      for(const dx of [-.2,.2]) for(let i=0;i<8;i++){
        const p=a=>[-5+dx+.21*Math.cos(a),5.12+.73*Math.sin(a),1.985];
        m.beam(p(i*Math.PI/8),p((i+1)*Math.PI/8),.041,"#ffc423",{glow:ALWAYS});
      }
      bayPanels(m,0,8.19,12.45,6.44,2.05,1.73,alloy,joint);
      m.sign(labels.logo,11.94,2.91,0,8.51,2.104);
      for(const s of [-1,1]) bayPanels(m,s*4.665,14.63,3.12,15.33,2.05,1.73,alloy,joint);
      bayArcade(m,6.21,14.63,5,2,2.04);
      bayPanels(m,0,29.96,12.45,.92,2.05,2.03,alloy,joint);
      for(const h of [2.95,7.95]) for(const x of [-5,-1.8,2.1,5.1]) {
        m.box(.53,.06,.17,"#ffe5be",x,h,1.68,{glow:NIGHT});
        m.halo(x,h,1.83,1.72,"#eec391",.47);
      }
      // Raised circular b on the top corner.
      const blue="#20618a";
      for(const [x,y,r] of [[4.59,27.85,1.12],[4.65,27.54,.38]]) {
        for(let i=0;i<24;i++){
          const p=a=>[x+r*Math.cos(a),y+r*Math.sin(a),2.13];
          m.beam(p(i*TAU/24),p((i+1)*TAU/24),.073,blue,{glow:NIGHT});
        }
      }
      m.box(.13,1.46,.1,blue,4.28,27.21,2.13,{glow:NIGHT});
    },null,{y:base,ry:1.513});
    // Inside face above the pedestrian passage. Set the openings back
    // from the corners, mirroring the recessed balconies above the sign.
    W3D.put(40478.7,19479.4,m=>{
      m.box(26,9.56,.51,"#545859",0,-1,.08);
      for(let i=-5;i<=5;i++) {
        const x=i*2.36;
        for(const h of [-.21,4.41]) m.pane(2.26,3.31,"#4c5c61",x,h,.38,{trim:5});
        m.box(.16,8.33,.23,"#84888b",x-1.17,0,.5);
      }
      bayPanels(m,0,8.2,26,6.44,1.77,1.66,alloy,joint);
      for(const x of [-8,8]) bayPanels(m,x,14.64,10,15.34,1.77,1.66,alloy,joint);
      bayArcade(m,6,14.64,5,2,1.76);
      bayPanels(m,0,29.98,26,.92,1.77,1.66,alloy,joint);
    },null,{y:base,ry:Math.PI-.143});
    // North tower and blue-clad corner shop.
    W3D.put(40496.1,19470.6,m=>{
      m.box(10.49,11.28,.6,"#bfae9a",0,-.75,.46);
      bayPanels(m,0,4.1,9.81,4.14,1.1,.27,"#1976b7","#13518a");
      bayPanels(m,0,8.24,9.81,2.76,1.1,.27,alloy,joint);
      for(let i=-2;i<=2;i++) {
        const x=i*1.9;
        m.pane(1.81,4.04,"#485c68",x,-.34,.81,{trim:5});
        m.pane(1.82,2.08,"#628798",x,4.61,1.15,{trim:5});
      }
      // Glazed display on the corner. Behind the mullions are recessed
      // light boxes, hanging clothes and a broad strip of blue spandrel.
      for(const side of [-1,1]){
        const x=side*2.62;
        m.box(2.37,2.59,.12,"#e7ded2",x,.71,.889);
        m.box(.89,2.38,.041,side>0?"#97393d":"#235170",x+side*.69,.81,.963);
        for(const dy of [1.06,1.25,1.44])m.box(.72,.073,.027,cream,x+side*.69,dy,.994);
        m.cyl(.014,.014,2.16,5,silver,x-side*.38,1.1,1);
        m.box(.49,.79,.13,side>0?"#282435":"#d39968",x-side*.38,1.57,1.091,{tx:1.27});
        m.box(.67,.175,.119,side>0?"#282435":"#d39968",x-side*.38,2.21,1.1);
        m.box(.79,.059,.39,"#6a655d",x-side*.38,.93,1.038);
      }
      m.sign(labels.shop,6.35,1.01,0,7,1.18);
      for(const side of [-1,1]){
        bayPanels(m,side*4.53,-.4,.74,4.48,1.1,.36,"#176aa6","#0f477a");
        for(const y of [.59,3.56])m.box(3.98,.082,.19,alloy,side*2.06,y,.97);
      }
      m.box(8.97,.2,.65,"#0e4b71",0,3.9,1.04);
      for(let i=-3;i<=3;i++)m.box(.048,3.21,.087,"#5e7990",i*1.12,.63,.943);
      bayPanels(m,0,11,10.42,3.68,1.31,.83,alloy,joint);
      for(const s of [-1,1]) bayPanels(m,s*4.11,14.68,2.2,15.34,1.31,.83,alloy,joint);
      bayArcade(m,6.02,14.68,5,2,1.3);
      bayPanels(m,0,30.02,10.42,.92,1.31,1.24,alloy,joint);
    },null,{y:base});
    W3D.put(40501.95,19464.7,m=>{
      bayPanels(m,0,-1,12.38,10.58,1.29,1.7,"#236da4","#113a5e");
      for(let i=0;i<4;i++) m.pane(2.91,3.5,"#293949",(i-1.5)*3,-.12,1.32,{trim:5});
      // The inset balcony bank continues onto the road-facing return.
      bayPanels(m,0,9.58,12.38,3.06,1.81,1.82,alloy,joint);
      for(const side of [-1,1]) {
        bayPanels(m,side*5.02,12.64,2.34,15.35,1.81,1.82,alloy,joint);
        for(let j=0;j<5;j++)m.pane(1.36,1.16,"#324759",side*5.02,13.38+j*3.07,1.84,{trim:5});
      }
      bayArcade(m,7.7,12.64,5,3,1.8);
      bayPanels(m,0,27.99,12.38,2.75,1.81,1.82,alloy,joint);
    },null,{y:base,ry:1.33});
    bayWalk(labels,base);
    // The corner café follows the rounded south return.
    W3D.put(40492.85,19494.42,m=>{
      for(let i=0;i<7;i++) {
        const a=.26+i*.39;
        const [dx,dz]=turn(0,4.44,a);
        m.box(1.81,.83,.18,alloy,dx,3.44,dz,{ry:a});
        for(let k=0;k<6;k++) {
          const [ux,uz]=turn(0,4.56,a);
          m.box(1.82,.052,.054,"#969ea2",ux,3.56+k*.122,uz,{ry:a});
        }
        const [sx,sz]=turn(0,4.57,a);
        m.pane(1.73,3.63,"#475562",sx,-.23,sz,{ry:a,trim:5});
        for(const t of [-.86,.86]){
          const [u,v]=turn(t,4.58,a);
          m.box(.089,3.84,.085,alloy,u,-.33,v,{ry:a});
        }
      }
      m.box(.18,.85,1.91,"#363a41",4.63,3.36,-.64);
      m.sign(labels.cafe,1.83,.81,4.77,3.4,-.64,{ry:Math.PI/2});
    },null,{y:15.2});
    W3D.round(40492.85,19494.42,4.53,4.4);
    bayHotel(labels);
  }
  // Thin stone courses drape over the sampled slope. Every adjacent
  // pair of mats shares its end vertices, including at the kerb.
  function bayPaving(x,z,ry,rows,width) {
    W3D.put(x,z,m=>{
      function corner(i,j) {
        const u=i*.87,v=j*.76,[dx,dz]=turn(u,v,ry);
        return [u,groundH(x+dx,z+dz)+.042,v];
      }
      m.room(rows*width*4,rows*width*6);
      for(let i=0;i<rows;i++)for(let j=0;j<width;j++) {
        const n=m.n,tone=hash2(i,j),col=rgbOf(tone<.35?"#bbb6ae":tone<.75?"#b5b1aa":"#c5c2bd");
        for(const [a,b] of [[0,0],[0,1],[1,0],[1,1]]) m.v(...corner(i+a,j+b),...col,24);
        m.t(n,n+1,n+2);m.t(n+1,n+3,n+2);
      }
    },null,{y:0,ry});
  }
  function bayWalk(labels,base) {
    bayPaving(40490.74,19491.88,1.4,19,6);
    const deck=base+4.29;
    // The bridge over Santu Wistin meets the longer, transverse balcony.
    // Keep the shop passage open at grade under both spans.
    function span(x,z,width,depth,ry,across) {
      W3D.plat(x,z,width,depth,ry,deck);
      // Split the rail at the T junction. Its collision starts on the
      // upper deck so that both foot traffic and cars can pass below.
      const rails=across?[[0,width,-1],[0,width,1]]:
        [[0,width,-1],[-3.25,6.9,1],[5.18,3.04,1]];
      for(const [centre,w,s] of rails){
        const [a,b]=turn(centre,s*depth/2,ry);
        W3D.block(x+a,z+b,w,.068,ry,deck,deck+1.1,false);
      }
      W3D.put(x,z,m=>{
        m.box(width,.29,depth,"#526367",0,-.31,0);
        if(!LOW) {
          for(let k=-2;k<=2;k++){
            const u=k*2.22;
            m.box(2.16,.039,depth-.37,"#283b43",u,-.431,0);
            for(const side of [-1,1])m.box(.967,.053,depth-.53,"#c8d9d3",u+side*.52,-.47,0,{glow:NIGHT});
          }
        }
        for(let i=0;i<width-1;i+=1.33) {
          m.box(.126,.2,depth,"#6a777b",i-width/2,-.41,0);
          if(i%4<1.33) m.box(1.11,.07,1.22,"#b8d4d2",i-width/2+.67,-.37,0,{glow:NIGHT});
        }
        for(const s of [-1,1]) {
          m.box(width,.35,.13,"#537478",0,-.3,s*depth/2);
        }
        for(const [centre,w,s] of rails) bayRail(m,w,centre,0,s*depth/2,true);
        if(across){
          m.sign(labels.parking,8.17,.89,.62,.13,depth/2+.065);
          for(let i=0;i<10;i++){
            const x=i*.79-2.94;
            m.box(.013,.23,.04,white,x,.81,depth/2+.084,{glow:NIGHT});
          }
        } else {
          // A printed advertising strip on the glass above the café.
          m.box(5.94,.72,.033,"#8f3333",-3.18,.267,depth/2+.059);
          m.sign(labels.food,3.56,.55,-3.04,.346,depth/2+.083);
          for(const x of [-5.51,-.91]){
            m.blob(.38,.214,.058,"#e1a153",x,.65,depth/2+.099);
            m.box(.74,.089,.049,"#69392b",x,.555,depth/2+.157);
            m.box(.69,.032,.045,"#a4b83b",x,.644,depth/2+.158);
          }
          for(let i=0;i<48;i++){
            const x=i*.264-width/2+.07,h=.24+.6*hash2(i,51);
            if(x>.2 && x<3.66) continue;
            m.box(.009,h,.011,"#b4c3b6",x,1.04-h,depth/2+.032);
            for(let k=0;k<3;k++)m.box(.023,.036,.024,"#ffe8c5",x,1.04-h*(k+1)/3,depth/2+.042,{glow:NIGHT});
          }
        }
      },null,{y:deck,ry});
    }
    span(40493.52,19478.3,13.4,4.46,1.516,false);
    span(40500.93,19478.78,12.19,2.76,-.28,true);
    // The eastern end steps down to the foot of Santa Rita.
    const slope=-.28,rise=(deck-groundH(40514.4,19482.6))/24;
    for(let i=0;i<24;i++) {
      const t=.164+.33*i,x=40506.76+Math.cos(slope)*t,z=19480.47-Math.sin(slope)*t;
      W3D.plat(x,z,.34,2.78,slope,deck-i*rise);
      for(const s of [-1,1]) {
        const [u,v]=turn(0,1.32*s,slope),top=deck-i*rise;
        W3D.block(x+u,z+v,.334,.109,slope,top,top+1.03,false);
      }
    }
    W3D.put(40506.76,19480.47,m=>{
      for(let i=0;i<24;i++){
        const x=.164+.33*i,y=-rise*i;
        m.box(.334,.33,2.78,"#c2b6ae",x,y-.33,0);
        for(const s of [-1,1]) {
          m.box(.334,.78,.13,"#b99282",x,y-.33,1.32*s);
          if(i%3===0)m.box(.041,.56,.041,silver,x,y+.47,s*1.32);
        }
      }
      for(const s of [-1,1]) {
        m.beam([0,1.07,s*1.32],[7.92,1.07-24*rise,s*1.32],.055,silver);
        m.beam([0,.54,s*1.32],[7.92,.54-24*rise,s*1.32],.081,"#b49686");
      }
    },null,{y:deck,ry:slope});
    // Blue enamel standards, silver collars, projecting banner arms.
    for(const [i,[x,z]] of [[40494.77,19482.35],[40495.3,19480.81],[40495.51,19475.86],
      [40495.63,19472.15],[40506.69,19478.92],[40506.12,19482.06]].entries()){
      const h=i>3?10.81:8.54;
      W3D.round(x,z,.185,h);
      W3D.put(x,z,m=>{
        m.cyl(.184,.174,h,10,i===1||i===2?"#dad6cb":"#0a5291",0,-.16,0);
        for(let j=1;j<h;j++)m.cyl(.188,.188,.032,10,"#27374b",0,j,0);
        m.cyl(.142,.139,.46,9,silver,0,h-.16,0);
        const col=["#7c2230","#d49858","#9cba42","#245e79","#b63838","#196c87"][i];
        for(const y of [h-3.52,h+.12])m.beam([0,y,0],[1.43,y,0],.035,silver);
        m.box(.86,3.49,.024,col,.81,h-3.43,0);
        m.box(.89,.31,.038,white,.81,h-3.38,0);
        for(let j=0;j<5;j++) m.box(.42+.055*j,.061,.041,white,.81,h-1.6-j*.11,0);
        m.sign(labels.logo,.79,.32,.81,h-3.38,.024,{both:true});
      },null,{ry:1.33});
    }
    for(const [i,z] of [19474,19481.7,19484.22,19487.07,19490.18].entries()) {
      const x=40496.1-(z-19474)*.196;
      W3D.block(x,z,.93,.93,.16,groundH(x,z)-.12,groundH(x,z)+1.42);
      W3D.put(x,z,m=>{
        m.box(.93,.89,.93,"#252831",0,-.16,0);
        for(let j=0;j<8;j++) {
          const a=j*2.4;
          m.blob(.32,.32,.28,j%2?"#213618":"#3b4d2a",.23*Math.cos(a),.92+.11*hash2(j,i),.24*Math.sin(a),{rough:.23,glow:6});
        }
        for(let j=0;j<(LOW?7:25);j++){
          const a=2.4*j,d=.39+.06*hash2(j,28);
          m.tuft(d*Math.cos(a),.79+.43*hash2(i+1,j),d*Math.sin(a),.23,"#263c19","#729c4f");
        }
      });
    }
    // The café occupies the strip between the curved return and the
    // passage. A line of reflective stainless posts follows the kerb.
    for(let j=0;j<7;j++){
      const x=40494.82+j*.423,z=19491.8-j*1.964;
      W3D.put(x,z,m=>{
        m.cyl(.056,.054,.91,9,"#969b9e",0,-.06);
        m.cyl(.059,.059,.113,9,"#b12a32",0,.694);
        m.cyl(.061,.059,.06,9,"#e0e0d8",0,.805);
      });
    }
    for(const [x,z] of [[40492.83,19483.32],[40492.83,19486.11],[40492.83,19488.34],
        [40492.83,19490.34],[40495.58,19485.67],[40494.98,19488.62]]) {
      W3D.block(x,z,1.96,.91,0,groundH(x,z)-.16,groundH(x,z)+.94);
      W3D.put(x,z,m=>{
        m.cyl(.058,.054,.76,6,black,0,-.05,0);
        m.box(.91,.062,.81,"#b78858",0,.71,0);
        m.cyl(.27,.26,.043,10,black,0,.021,0);
        m.cyl(.068,.079,.102,8,cream,-.2,.772,.121);
        m.cyl(.057,.057,.01,8,"#693f27",-.2,.874,.121);
        m.box(.136,.16,.043,"#675447",.137,.772,-.2);
        for(const s of [-1,1]) {
          const dx=s*.73;
          m.box(.42,.071,.425,"#868458",dx,.424,0);
          m.box(.041,.41,.39,"#a29880",dx+s*.188,.536,0);
          for(let k=0;k<8;k++){
            const arc=j=>[dx+s*.19,.815+.201*Math.sin(j*Math.PI/8),.207*Math.cos(j*Math.PI/8)];
            m.beam(arc(k),arc(k+1),.022,silver);
          }
          for(const side of [-1,1]) for(const k of [-1,1]){
            m.cyl(.021,.02,side===s?1:.57,5,silver,dx+side*.18,-.077,k*.2);
          }
        }
      });
    }
  }
  // Earlier InterContinental street elevation on Triq Santu Wistin. The
  // raised forecourt sits above the retail floor, in front of the rooms.
  function bayHotel(labels) {
    const x=40487.5,z=19537.5,ry=Math.PI+Math.atan2(41,37),y=13.68;
    const alloy="#e4e9ec",peach="#df9468",glass="#174958",steel="#bbc8d1";
    W3D.put(x,z,m=>{
      m.box(53.2,26.54,1.44,peach,0,-.18,1.13);
      m.box(52,7.68,.34,black,0,3.73,2.05);
      for(let i=-8;i<=8;i++){
        const u=i*3.02;
        for(const h of [3.95,7.53])m.pane(2.92,3.44,glass,u,h,2.27,{trim:5});
        m.box(.11,7.12,.14,"#21343a",u-1.46,3.98,2.32);
      }
      for(const h of [3.89,7.41,11.01])m.box(51.98,.126,.18,black,0,h,2.35);
      // A shallow convex centre section turns back into the end walls.
      for(let i=0;i<4;i++){
        const h=11.56+3.17*i;
        for(let j=-7;j<=7;j++) {
          const u=j*3.01;
          m.box(1.97,2.76,.11,"#454444",u,h+.14,1.91);
          m.pane(1.83,2.56,glass,u,h+.22,1.98,{trim:5});
          m.box(.071,2.61,.061,black,u,h+.18,2.02);
        }
        for(let j=-3;j<=3;j++) {
          const u=j*6.45,d=3.78-.084*j*j,angle=.026*j;
          m.box(6.55,.21,d-1.38,alloy,u,h,(d+1.38)*.5,{ry:angle});
          for(let k=0;k<7;k++)
            m.box(6.55,k===6?.071:.031,.049,k===6?white:steel,u,h+.35+k*.157,d-.11,{ry:angle});
          for(const t of [-3.15,0])m.box(.067,1.09,.056,steel,u+t,h+.19,d-.11-angle*t);
        }
      }
      m.box(52.94,.47,2.63,white,0,25.98,1.67);
      for(let j=-9;j<=9;j++)m.beam([j*2.71,24.29,1.89],[j*2.71,26,2.91],.044,black);
      for(const side of [-1,1]) {
        const u=side*24.42;
        m.box(3.41,13.95,.28,white,u,11.54,1.96);
        for(let i=0;i<4;i++){
          const h=11.91+i*3.18;
          m.pane(2.99,2.93,"#35475d",u,h,2.12,{trim:5});
          m.box(3.27,.165,1.31,alloy,u,h,2.6);
          m.box(3.2,.058,.051,steel,u,h+1.23,3.21);
          for(let j=-7;j<=7;j++) m.box(.03,1.14,.033,black,u+j*.202,h+.1,3.21);
        }
      }
      // Glazed reception doors and the suspended drop-off canopy.
      m.box(6.8,4.34,1.11,"#122730",-10.9,3.91,2.82);
      m.sign(labels.hotel,6.23,1.05,-10.9,7.02,3.39);
      for(const u of [-13.21,-12.14,-11.07,-10,-8.93]){
        m.pane(1.04,3,"#294750",u,3.94,3.38,{trim:5});
        m.box(.061,2.99,.072,steel,u-.52,3.96,3.46);
      }
      m.box(37.23,.22,6.51,"#8a948d",2.32,9.22,5.57);
      m.box(37.46,.22,.17,white,2.32,9.22,8.88);
      for(let j=0;j<10;j++){
        const u=-11.05+j*3.57;
        m.box(.14,.31,6.71,steel,u,9.16,5.64);
        m.beam([u,10.91,2.26],[u,9.39,7.78],.034,silver);
        m.beam([u,3.86,8.06],[u,10.37,10.01],.113,steel);
        m.beam([u,9.27,8.83],[u,10.37,10.01],.048,steel);
        m.beam([u+1.28,4.31,8.37],[u,10.17,9.92],.025,steel);
        m.box(.28,4.89,.56,white,u,-.37,8.06);
        m.box(1.32,.057,.29,"#ecdca8",u,9.13,4.81,{glow:NIGHT});
      }
      m.box(52.96,.21,6.52,"#d0c3af",0,3.74,5.15);
      m.box(52.81,5.27,5.81,"#414949",0,-1.51,5.19);
      for(let j=0;j<12;j++){
        const u=(j-5.5)*4.33;
        m.box(4.25,1.16,.31,j===2?"#b33424":j<3?"#afb5b9":peach,u,2.63,8.22);
        m.pane(4.13,3.42,"#2f4652",u,-.8,8.13,{trim:5});
        m.box(.08,3.52,.11,black,u,-.8,8.21);
        if(j%3===2) {
          // Window display and recessed advertising panel.
          m.box(1.39,2.31,.08,j===2?"#cf2c27":"#36414c",u+.96,.16,8.25);
          m.box(1.03,.81,.052,"#d2c6b3",u+.96,.98,8.31);
          for(let k=0;k<3;k++)m.box(.94-k*.11,.061,.052,white,u+.96,.52+k*.118,8.31);
        }
        m.box(.21,5.16,.15,white,u-2.15,-1.42,8.13);
        if(j>=3) {
          const col=["#486494","#a0305d","#487775","#c29039"][j%4];
          m.box(2.58,.54,.09,col,u,2.86,8.43,{glow:NIGHT});
          for(let k=-4;k<=4;k++)m.box(.14,.18+.12*hash2(k,j),.05,white,u+k*.212,2.97,8.49);
        }
        if(j%3!==0) {
          m.box(2.7,.56,1.03,"#5b5d5a",u,3.92,7.64);
          for(let k=-2;k<=2;k++)
            m.blob(.42,.48,.47,k%2?"#365128":"#647435",u+k*.472,4.5,7.64,{rough:.23,glow:6});
        }
      }
      m.box(50.2,.089,.1,white,.63,4.76,8.29);
      // Limit the palms to the open ends of the drive, clear of the stays.
      for(const u of [-20.7,23.1]){
        m.box(2.35,.61,1.72,"#555750",u,3.95,7.15,{trim:1});
        maltaRoads.palm(m,u,4.49,7.16,Math.floor(u));
      }
    },null,{y,ry});
    const [dx,dz]=turn(0,5.01,ry);
    W3D.block(x+dx,z+dz,52.8,6.6,ry,y-1.52,y+3.95);
    W3D.plat(x+dx,z+dz,52.8,6.6,ry,y+3.95);
    // Cars waiting at reception sit on the upper slab. Skip axle fitting to the ground below. Their collision
    // volumes must never reach down into the retail arcade.
    for(const [u,seed,tint] of [[-18,11,"#eeeae2"],[-5,7,"#b6bdc6"],[8.2,11,"#344d61"]]){
      const [a,b]=turn(u,5.61,ry),car={...maltaCars.spec(seed),paint:tint};
      W3D.put(x+a,z+b,m=>maltaCars.draw(m,car,false,true),m=>maltaCars.draw(m,car,true,true),{y:y+3.95,ry});
      W3D.block(x+a,z+b,car.length,1.68,ry,y+3.95,y+5.45);
    }
    const [px,pz]=turn(-26.53,8.2,ry);
    bayPaving(x+px,z+pz,ry,61,3);
    W3D.put(40467.88,19530.76,m=>maltaRoads.palm(m,0,0,0,17));
    W3D.round(40467.88,19530.76,.39,4.18);
    W3D.put(40460.32,19541.57,m=>maltaRoads.palm(m,0,0,0,12));
    W3D.round(40460.32,19541.57,.39,4.18);
    // Street kiosk opposite the raised drive. Keep the pavement clear
    // in front of the counter and the rounded hotel return behind it.
    W3D.put(40477.22,19518.29,m=>{
      m.cyl(1.92,1.92,1.02,18,"#242632",0,-.1,0);
      m.cyl(2.14,2.11,.24,18,black,0,2.61,0);
      m.cyl(2.31,2.19,.13,18,white,0,2.84,0);
      m.cyl(1.99,1.94,.09,18,"#b4afa5",0,.86,0);
      for(let i=-8;i<9;i++){
        const a=i*.17,[u,v]=turn(0,2.163,a);
        m.box(.13,.09,.054,"#89bc62",u,2.68,v,{ry:a,glow:NIGHT});
      }
      m.box(1.66,1.65,.51,"#494f54",0,.94,-.31);
      for(let i=-2;i<3;i++) m.cyl(.073,.072,.23,6,"#e4dad1",i*.3,.95,1.03);
      for(let i=0;i<6;i++){
        const dx=1.79*Math.cos(i*TAU/6),dz=1.79*Math.sin(i*TAU/6);
        m.cyl(.081,.071,1.77,7,silver,dx,.89,dz);
      }
      m.box(1.53,1.44,.09,white,0,2.96,1.51);
      m.sign(labels.kebab,1.38,.71,0,3.32,1.57);
      for(const s of [-1,1]){
        m.cyl(.17,.17,6.41,10,"#125285",3.04+s*.74,-.14,1.49);
      }
      m.box(1.26,3.39,.18,"#21587c",3.04,1.91,1.49);
      m.box(1.27,.44,.094,white,3.04,2.59,1.55);
      m.sign(labels.logo,1.22,.39,3.04,2.61,1.61);
    },null,{ry:1.87});
    W3D.round(40477.22,19518.29,1.91,3);
  }
  function build(row) {
    blocks(row); nightlife(); square(); stairTerraces(); bayStreet();
  }
  function paving(g,x,z) {
    if(Math.hypot(x-X-110,z-Z-52)>340) return;
    g.save();g.translate(...pos(origin));g.rotate(-angle);
    g.fillStyle="#ff0080";g.fillRect(-4,-6.1,82,12.2);
    g.restore();
  }
  function populate(stand) {
    for(const [x,z,ry] of [[40617.4,19575,.84],[40618.6,19575.4,4.24],[40636,19568.7,1.87],[40647,19578,-1.52],[40657,19582,1.4]])
      stand(x,z,ry,["Down the steps for the bay, or along Wilġa for a bite?"],{s:.93+.1*hash2(x,z)});
    for(const [j,u] of [8,14,18,25,27,36,42,48,53,55,61,67].entries()) {
      const side=j%2?1:-1;
      stand(...pos(lane(u,side*2.06)),angle+(side>0?Math.PI:0)+.7,
        [side>0?"Follow the lights down to Santa Rita Steps.":"The piazza is just up the road."],{s:.94+hash2(j,19)*.17});
    }
  }
  return {include,level,inLane,draw,build,paving,populate};
})();
