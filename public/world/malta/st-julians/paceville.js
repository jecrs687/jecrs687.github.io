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
    if(!mercury.prepare(f) || !spinola.prepare(f) || !bayStreet.include(f)) return false;
    if(f.type>=100 || f.x0<X-120 || f.x0>X+360 || f.z0<Z-120 || f.z0>Z+245) return true;
    const id=key(f.x0-X,f.z0-Z);
    if(replaced.has(id)) return false;
    if(id===key(74.6,-29.8)) { f.val=18.3;f.pv="park"; }
    if(id===key(-108.2,-1.6)) { f.val=32;f.pv="voco"; }
    if(id===key(7,-92.8)) { f.val=7.5;f.pv="terrace"; }
    return true;
  }
  // Regrade the cobbled carriageway between the two junctions. Match the
  // stairhead, then blend back into the underlying DEM near the piazza.
  function level(x,z,h) {
    if(x<40500 && z<19490) return bayStreet.level(x,z,h);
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
    return piazza.open(x,z) || bayStreet.inStreet(x,z) || (x>40491 && x<40507 && z>19468 && z<19495) ||
      (u>-5 && u<75 && Math.abs(v)<7) || (x>40611 && x<40662 && z>19563 && z<19594) || (x>40620 && x<40647 && z>=19594 && z<19600) ||
      (x>=40662 && x<40700 && Math.abs(z-19577.8-(x-40629)*.1)<5.25);
  };
  // The houses between the piazza, Triq id-Dragunara, Church Street and Triq Dobbie, one by one, from the aerial photo and
  // the laser heights of 2018: metres from the street to the roof, a kind (malta.kinds), then the corners. The street front
  // comes first. A tenth of the plots has been built on since: their heights are estimates (docs/ST-JULIANS-PACEVILLE.md).
  const plots=[
    // Between Trejqet id-Dragunara, Triq Ball and Triq il-Wilġa
    [18.5,2,151,58.4,171,21.5,180,21,179,54,165,52.5,160.7,62.2],[18,2,180,21,194,21,197,54.5,179,54],
    [14.5,2,160.5,76.4,173,77.8,173,62.4,160.7,62.4],[10.7,1,173,77.8,181.5,78.8,181.5,59,173,59],
    [11,1,181.5,78.8,191,79.6,191,56,181.5,56],[10.3,1,191,79.6,196.5,79.9,199,77,198.8,56,191,56],
    // South of Triq il-Wilġa, between St George's Road and Triq Ball
    [11.2,8,137.7,98.6,141.3,112.8,161,110.5,158.6,97.6],[11,2,177.5,87.2,186.5,88,186.5,108,177.5,108],
    [10.5,1,186.5,88,195,88.9,195,108.5,186.5,108],[12.3,2,195,88.9,200.6,89.6,201.4,117,196.8,117,196.5,108.5,195,108.5],
    [16.5,2,201.4,117.2,201.5,119.5,177,119.5,177,112.5,196.6,112.5,196.6,117.2],[22,2,201.5,119.6,202,130.8,177,131,177,119.6],
    [14.5,8,141.3,113,143.4,119.4,163.3,118.4,161,110.7],[19.5,2,157.6,120.2,157.6,129.2,168.5,127,168.5,118.4],
    [7.5,8,202,131,202.3,135.7,183,135.7,180,131.2],[14.5,1,201,136,201.8,143,188,143,188,136],
    [14.5,2,201.8,143,203,154.5,188,154,188,143],[13.5,1,203,154.5,203.3,161,185.5,161,185.5,154.5],
    [8,8,172,139.5,173,150,160,151,160,141.4],[22.5,2,203.5,161,206,178.5,193,179,192,161],
    [14.5,2,206,178.5,207,199,196,200,193,179],[14.5,1,207,199,209.5,218.6,198,218.4,196,200],
    // Between Triq Ball and Triq Paceville, north and south of Triq il-Wilġa
    [25.5,4,208.3,19,255,17.8,257.6,23,257.3,48,242.5,48,242.5,34,232,34,231.5,55.5,224,56,224,61.3,210.8,60.2],
    [6.5,8,240,48.2,242.4,48.2,242.4,34.1,232.1,34.1,231.6,55.5,238.6,55.5],
    [21,4,212.3,79.6,223,80.8,224,61.5,210.8,60.3,211.4,76],[17.5,2,223,80.8,236.3,82.5,237.5,64,231,64,230.5,56,224,56.2],
    [11,8,256.5,48.3,256.4,60,238,60,240,48.3],[13.5,8,236.3,82.5,245,83.7,246,60,238,60],[13.5,8,245,83.7,253.4,85,256.2,82,256.4,60,246,60],
    [15.8,4,214.5,94.4,228.4,96,228.4,109.3,214.2,109.3,"hotel:ASTE Hotel"],[8.3,1,228.4,96,239.6,97.3,239.6,108,228.4,106.5],
    [12.3,1,239.6,97.3,246.5,98,246.5,108,239.6,108,"market:Mom & Pop"],[13.3,2,246.5,98,255.3,98.8,255.6,111,246.5,111],
    [7.8,1,254.4,111.3,253.9,129.8,245,130,244.5,121,241,119,241,111.3],
    [21.5,4,214.8,130.6,254.1,130.9,253.8,169.5,236,169.5,236,161.5,216,161.5],
    [16,2,216.2,161.7,217.5,177.5,231,177,230.3,161.7],[11,1,217.5,178.2,217.8,184,234,183,234,178.2],
    [10.3,8,217.8,184,219,199,235.5,198.5,232.5,184.5],[13,1,219.3,199,219.6,206,236,204.5,236,199],
    [9.7,1,219.6,206,220,212,238,211,237,205],[14.8,2,220,212,220.5,218.5,238,217.5,238,211],
    [10,1,220.5,218.5,221.5,225.5,232,225.5,231,218.5],
    [8.3,1,251.5,170,250.6,182,239.5,182,239.5,170],[11.3,1,250.6,182,250,194,238,194,238,182],
    [8.5,8,250,194,249.8,208.5,243,208.5,241,194],[8,1,249.6,208.5,248.7,219,241.5,219,242.5,208.5],
    [8,1,248.7,219,248.3,224,240,224,241,219],
    // Between Triq Paceville and Church Street, north of Triq il-Wilġa
    [24,4,267.5,61,267,18.8,283.8,18.8,284,61],[26,4,284,18.8,326,18.8,334,27,338,40.3,319,44,317,41.5,284,41.5],
    [27,2,338,40.3,344,58.3,325,65,318,56,319,44],[8,8,267.7,69.5,267.5,61.2,284,61.2,284,69],
    [8.4,1,266.3,86.4,277.3,87.5,276.5,72.3,266.5,71.3,"villa"],[8.1,1,277.3,87.5,287.5,88.5,286.8,73.2,276.5,72.3,"villa"],
    [8,1,287.5,88.5,297.5,89.5,297,74.2,286.8,73.2,"villa"],[8.2,1,297.5,89.5,307.3,90.5,306.8,75.2,297,74.2,"villa"],
    [8,1,307.3,90.5,317,91.5,316.5,76,306.8,75.2,"villa"],[8.3,1,317,91.5,326.2,92.4,326.2,77,316.5,76,"villa"],
    [17.5,2,326.3,92.4,335.6,93.4,335.6,81.8,326.3,80.5],[22,8,336,97.2,348,95,352.3,90,348.5,85,336,89.5],
    [9.5,1,348,84,343,66.5,329,71,334,81],
    // Between Triq il-Wilġa and Triq Schreiber. The post office block is on the map.
    [9.5,1,282,101.8,288.8,102.5,290,121,289.3,139.3,281.9,138.6],[7,8,288.8,102.9,303,104.4,303,116,289.7,116],
    [11,1,303,104.4,317,105,316.5,121,309,120,309,116,303,116],[6.5,1,317,105.3,322.6,105.8,322.4,120.5,316.6,120.5],
    [14,2,322.6,105.8,329.4,106.4,329.4,127,322.6,127],
    [22,4,335,106,345,106.7,351.5,111.8,354,119,349.5,131.6,335,130.3,329.8,122,329.6,107.3],
    [28,4,289.4,141,316.4,143.6,317,128,308.5,124,290.5,121.2],[7.8,1,316.5,143.6,329.4,145.2,330,133.5,317.2,132.5],
    [8.2,8,329.4,145.2,345,147.4,347.5,136.8,340,132,339,138,330,137],
    // South of Triq Schreiber, behind the pub and the hotel front of malta/st-julians/beggars.js
    [10.3,8,264.8,154.2,264.6,176.5,275.6,177,276.4,155.3],[20,2,276.6,155.4,284.4,156.4,283.5,167.4,275.9,166.6],
    [9,2,284.6,156.4,290.6,157,290,168,283.8,167.4],[25,4,291,160.4,305,161.6,304,185,290,184.5],
    [25,4,305,161.7,328,164.4,326,187,304,185],[24.5,4,339.6,166.6,335.5,186.5,326,186.2,328,165.2],
    [23,4,276,184,275.8,167.6,290,169,290,184.5],[21,4,276.2,190.3,309.5,191.5,309.5,185.6,290,184.6,276,184.1],
    [20,2,310,192.5,333,196,335.5,186.7,310,185.7],[8.5,1,264.6,177,264.8,188,275.7,189,275.6,177.2]
  ];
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
    function houses() {
      for(const [tall,type,...at] of plots) {
        // A last word: the way it is drawn, or the shop at its door as "kind:name".
        const word=typeof at.at(-1)==="string"?at.pop():"",[kind,name]=word.split(":"),pv=name?undefined:word||undefined,pts=[];
        for(let i=0;i<at.length;i+=2) pts.push([at[i],at[i+1]]);
        add(pts,1,type,pv);
        // The height counts from the street, the roof from the highest corner.
        const f=row.at(-1),[a,b]=f.pts,street=groundH((a[0]+b[0])/2,(a[1]+b[1])/2);
        if(name) f.bars=[{kind,name,edge:0,at:Math.hypot(a[0]-b[0],a[1]-b[1])*.45,space:3}];
        f.val=Math.max(2.9,tall+street-Math.max(...f.pts.map(p=>groundH(...p))));
      }
      // Beside the pub: two low houses, a tall one and a low one (malta/atlas.js gives their fronts).
      for(const [id,val] of [[727,10],[726,10],[725,18.5],[724,8.7]]) { const f=row.find(f=>f.id===id); if(f) f.val=val; }
    }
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
    // The low club on the corner of the piazza, and the evacuated block opposite.
    add([[146.4,66.2],[151,58.6],[160.5,62.4],[160.3,76.4],[149.6,75.1]],2.62,8,"corner");
    add([[145.9,84.7],[177.3,87.2],[177.3,101.8],[163.6,101.8],[163,96.8],[137.4,98],[144.6,86.1]],4.8,8,"seaview");
    // Two plots opposite Mercury are building sites. The shop at no. 123
    // stands between them; malta/st-julians/piazza.js fences off the ground they leave.
    add([[146.4,131.4],[157.3,131.8],[159.7,144.2],[149,143]],4,2);
    add([[160,173],[172.4,173],[177.9,192],[167.2,192]],4,2);
    houses();
    parade([177,218],[211,219],[183,239],[212,240],[4,6,5],[1,8,2]);
    add([[223,226],[250,224],[248,239],[223,240]],4,8);
    parade([265,205],[328,209],[263,236],[323,235],[4,7,5,6,4],[2,8,4]);
  }
  const nightclubs=new Set(["clique","havana","footloose","smoke","corner"]);
  const mirrored=new Set(["prism","boutique","infinity","smoke"]);
  const storeys=h=>Math.max(1,Math.round(h/3.27));
  // Which floors of a facade have a deck that stands out .94 m.
  const decked=(style,j)=>j>0 && (/^(resort|sky|express|park)$/.test(style) || style!=="prism" && mirrored.has(style) && j%4!==3);
  function curtain(m,w,h,style,seed,near,front) {
    const club=nightclubs.has(style), glass=mirrored.has(style), prism=style==="prism";
    const retail=style==="eden" || style==="terrace";
    const story=storeys(h), pitch=h/story;
    const count=Math.max(1,Math.round(w/(glass?1.64:3.43))),gap=w/count;
    const resort=style==="resort" || style==="sky", express=style==="express";
    const rail=near && (front || resort || style==="park" || express);
    const color=glass||club?black:resort?"#ecddb7":white;
    const panel=(x,y,wide,tall,z,col)=>m.pane(wide,tall,col,x,y,z,{trim:5});
    for(let j=0;j<story;j++) {
      const y=j*pitch,base=j===0;
      if(club && front && y<7.7) continue;
      const deck=decked(style,j);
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
  // Where a street climbs along a facade, its lowest decks come down to the pavement: there they are terraces with a
  // body. Those over the heads of the passers-by need none.
  function terraces() {
    gardens();
    for(const f of malta.features(X,Z,260)) {
      if(!f.pv || f.mer || f.spi || f.pv==="villa" || f.pv==="seaview" || f.pv==="seven" || nightclubs.has(f.pv)) continue;
      const p=f.pts,top=malta.levels(f,p.map(q=>groundH(...q))).top;
      const area=p.reduce((a,[x,z],i)=>a+x*p[(i+1)%p.length][1]-z*p[(i+1)%p.length][0],0),sign=area<0?1:-1;
      for(let i=0;i<p.length;i++) {
        const [a,b]=p[i],[c,d]=p[(i+1)%p.length],x=(a+c)/2,z=(b+d)/2,w=Math.hypot(c-a,d-b);
        if(w<1.41 || f.pv==="park" && i===3) continue;
        const ry=Math.atan2(sign*(b-d),sign*(c-a)),bottom=Math.min(groundH(a,b),groundH(c,d),groundH(x,z));
        const n=Math.ceil(w/2),pitch=(top-bottom)/storeys(top-bottom);
        for(let j=1;j<4;j++) if(decked(f.pv,j)) for(let k=0;k<n;k++) {
          const t=((k+.5)/n-.5)*w,[u,v]=turn(t,.47,ry),[r,s]=turn(t,.94,ry),y=bottom+j*pitch,over=y-groundH(x+u,z+v);
          if(over<-.9 || over>1.5) continue;
          W3D.mass(x+u,z+v,w/n+.05,.98,ry,y-over-1,y+.19);
          W3D.block(x+r,z+s,w/n+.05,.12,ry,y,y+1.23,false); // the rail
        }
      }
    }
  }
  // Triq il-Wilġa, north side: a terrace of stone houses of two floors with louvred shutters. Each has a porch on two
  // pillars with a balcony on it, and a strip of garden behind a balustrade.
  const GARDEN=2.6,SIDE=2.1, corner=f=>f.x0<X+267, plaster="#eee7d6";
  const villaTone=f=>["#e2b480","#e8c893","#ecd5a8","#dfb27a","#e9cda0","#e6c08c"][f.id%6];
  const villaPaint=f=>corner(f)?"#2c7a55":["#ece6d6","#7b4a2d","#3a624f","#8a6a48","#2f4f63"][f.id%5];
  const villaDoor=(f,w)=>(corner(f)||f.id%2?1:-1)*w*.17;
  function louvres(m,near,x,y,wide,tall,col) {
    m.box(wide+.34,tall+.3,.07,plaster,x,y-.12,.02,{trim:3});
    m.box(wide+.46,.13,.24,plaster,x,y-.2,.08,{trim:3});
    for(const s of [-1,1]) {
      m.box(wide/2-.02,tall,.06,col,x+s*wide/4,y,.075,{trim:2});
      if(near) for(let k=1;k<tall/.115-1;k++) m.box(wide/2-.13,.03,.03,"#1d2a24",x+s*wide/4,y+k*.115,.095);
    }
  }
  // A garden wall from a to b along local x, in steps that follow the pavement.
  function balusters(m,near,a,b,z,ground,tone) {
    const n=Math.max(1,Math.round((b-a)/2.6)),q=(b-a)/n;
    for(let i=0;i<n;i++) {
      const x=a+(i+.5)*q,y=Math.max(ground(x-q/2,z),ground(x+q/2,z)),low=Math.min(ground(x-q/2,z),ground(x+q/2,z));
      m.box(q,y-low+.62,.24,tone,x,low-.2,z,{trim:1});m.box(q,.1,.32,plaster,x,y+.4,z,{trim:3});
      m.box(q,.12,.32,plaster,x,y+.98,z,{trim:3});
      m.box(.32,y-low+1.42,.36,plaster,x-q/2+.16,low-.2,z,{trim:3});
      if(i===n-1) m.box(.32,y-low+1.42,.36,plaster,x+q/2-.16,low-.2,z,{trim:3});
      const k=near?Math.round((q-.4)/.26):Math.round((q-.4)/.6);
      for(let j=0;j<k;j++) {
        const u=x+((j+.5)/k-.5)*(q-.5);
        if(near) { m.cyl(.05,.085,.22,6,plaster,u,y+.5,z,{cap:false});m.cyl(.085,.045,.27,6,plaster,u,y+.72,z,{cap:false}); }
        else m.box(.16,.5,.12,plaster,u,y+.49,z);
      }
    }
  }
  function villa(m,f,i,w,h,near) {
    const front=i===0,side=i===3&&corner(f),back=i===2;
    if(!front && !side && !back) return;
    const col=villaPaint(f),tone=villaTone(f),ox=m.x+m.ox,oz=m.z+m.oz;
    const ground=(u,v)=>{ const [a,b]=turn(u,v,m.ry);return groundH(ox+a,oz+b)-m.y; };
    const floor=Math.max(ground(-w/2,.3),ground(w/2,.3),ground(0,.3))+.18,mid=floor+(h-floor-.75)*.51,up=h-floor-.75-(mid-floor);
    // Plinth, string course, cornice and parapet
    m.box(w,floor+.75,.1,"#cfae82",0,-.5,.01,{trim:1});m.box(w+.04,.16,.16,tone,0,mid-.1,.03,{trim:1});
    m.box(w+.1,.16,.42,plaster,0,h-.86,.1,{trim:3});m.box(w+.06,.12,.28,tone,0,h-1,.07,{trim:1});m.box(w+.06,.13,.3,plaster,0,h-.1,.02,{trim:3});
    if(near) m.beam([-w/2,mid+.18,.12],[w/2,mid+.22,.12],.016,"#2a2a2c");
    if(back) { for(const u of [-.28,.28]) for(const y of [floor+.9,mid+.8]) louvres(m,false,u*w,y,.9,1.4,col); return; }
    if(side) {
      const n=Math.round(w/3.6);
      for(let k=0;k<n;k++) for(const y of [floor+.85,mid+.75]) louvres(m,near,((k+.5)/n-.5)*w,y,.95,1.65,col);
      balusters(m,near,-w/2,w/2,SIDE,ground,tone);
      m.box(w,.5,SIDE-.1,"#bdb29b",0,floor-.62,SIDE/2,{trim:3});
      return;
    }
    const c=villaDoor(f,w),s=Math.sign(c),wide=Math.min(4.3,w/2-Math.abs(c)+w*.17),deep=2;
    for(const y of [floor+.85,mid+.75]) louvres(m,near,-s*w*.32,y,.95,1.65,col);
    // The porch: a door and a window below, a glazed door on the balcony above
    const door=(x,y,tall,panel)=>{
      m.box(1.42,tall+.2,.08,plaster,x,y,.02,{trim:3});m.box(1.06,tall,.08,panel,x,y,.05,{trim:2});
      m.pane(.86,.42,"#53636a",x,y+tall-.5,.1,{trim:5,glow:NIGHT});
      if(near) for(const e of [-.25,.25]) { m.box(.36,.8,.03,panel,x+e,y+.2,.1,{trim:2});m.box(.36,.7,.03,panel,x+e,y+1.15,.1,{trim:2}); }
    };
    door(c-s*wide*.22,floor,2.5,col);louvres(m,near,c+s*wide*.24,floor+.85,.85,1.6,col);
    door(c,mid+.1,2.3,villaPaint(f)==="#ece6d6"?"#cfc8b6":col);louvres(m,near,s*w*.4,mid+.75,.75,1.65,col);
    m.box(wide,.62,deep,"#d5c6a8",c,floor-.62,deep/2,{trim:3});
    for(const e of [-1,1]) {
      const x=c+e*(wide/2-.2);
      m.box(.34,mid-floor-.3,.34,plaster,x,floor,deep-.2,{trim:3});m.box(.46,.14,.46,plaster,x,mid-.44,deep-.2,{trim:3});m.box(.46,.2,.46,plaster,x,floor,deep-.2,{trim:3});
    }
    m.box(wide+.06,.32,deep+.1,plaster,c,mid-.32,deep/2,{trim:3});m.box(wide+.2,.1,deep+.24,plaster,c,mid,deep/2,{trim:3});
    const rail=(x0,z0,l,turned)=>{
      const n=Math.max(2,Math.round(l/(near?.25:.6)));
      m.box(turned?.24:l,.11,turned?l:.24,plaster,x0,mid+.82,z0,{trim:3});m.box(turned?.2:l,.1,turned?l:.2,plaster,x0,mid+.1,z0,{trim:3});
      for(let k=0;k<n;k++) { const t=((k+.5)/n-.5)*l;m.box(near?.09:.16,.64,.09,plaster,x0+(turned?0:t),mid+.19,z0+(turned?t:0)); }
    };
    rail(c,deep-.05,wide,false);for(const e of [-1,1]) rail(c+e*(wide/2-.1),deep/2,deep-.1,true);
    // The garden: tiles, pots, a balustrade and an iron gate below the porch
    const gate=c-s*wide*.22,z=GARDEN;
    m.box(w,.5,z-.1,"#bdb29b",0,floor-.66,z/2,{trim:3});
    balusters(m,near,-w/2+.02,gate-.6,z,ground,tone);balusters(m,near,gate+.6,w/2-.02,z,ground,tone);
    const foot=ground(gate,z);
    if(floor-foot>.25) for(let k=0;k<Math.ceil((floor-foot)/.18);k++) m.box(1.1,.18*(k+1)+.3,.3,"#d8ccb2",gate,foot-.3,z+.05-k*.3,{trim:3});
    for(const e of [-.28,.28]) for(let k=-2;k<=2;k++) if(near||!(k%2)) m.box(.025,1.05,.025,"#25282b",gate+e+k*.11,foot+.08,z);
    for(const y of [.14,1.08]) m.box(1.14,.04,.04,"#25282b",gate,foot+y,z);
    // Low walls towards the neighbours
    for(const e of [-1,1]) if(!(corner(f)&&e<0)) m.box(.2,1.1,z,tone,e*(w/2-.1),floor-.75,z/2,{trim:1});
    if(near) for(let k=0;k<3;k++) {
      const x=-s*w*(.18+.12*k),r=.26+.1*hash2(f.id,k);
      m.cyl(.2,.15,.34,9,"#b5653c",x,floor-.16,z-.62);m.blob(r,r*1.25,r,k%2?"#4c7a3d":"#3a6638",x,floor+.42,z-.62);
      if(k===1) for(let j=0;j<5;j++) m.blob(.06,.06,.06,"#d8506a",x+.2*Math.cos(j*1.3),floor+.6+.1*(j%2),z-.62+.2*Math.sin(j*1.3));
    }
  }
  // The covered terrace of the hotel on Triq Ball: the laser heights show its flat roof, 3 m up, along the whole wall.
  function pergola() {
    const x=X+213.1,frame="#3b3f42",bays=4,l=3.35;
    for(let i=0;i<bays;i++) {
      const z=Z+96.6+l*i,G=[-1,1].map(d=>groundH(x+d,z)),y=Math.max(...G),low=Math.min(...G);
      const draw=near=>m=>{
        m.box(2.1,.5,l,"#b9ad97",0,-.46,0,{trim:3});
        for(const s of [-1,1]) m.box(.1,3.1,.1,frame,-1,0,s*(l/2-.05));
        m.box(2.15,.12,l+.02,"#ece4d2",0,2.95,0,{trim:3});m.box(.1,.24,l,frame,-1.05,2.86,0);
        // A planter towards the street, then a table with two chairs
        m.box(.28,.5,l-.9,"#55483c",-.87,.02,0,{trim:2});
        for(let k=0;k<(near?6:3);k++) m.blob(.19,.22,.3,k%2?"#4d7a3e":"#3c6a37",-.87,.66,((k+.5)/(near?6:3)-.5)*(l-1.1));
        m.cyl(.36,.36,.04,near?14:8,"#8a6340",.15,.74,0,{trim:2});m.cyl(.04,.04,.74,6,frame,.15,0,0);m.cyl(.2,.22,.03,8,frame,.15,.01,0);
        for(const s of [-1,1]) { m.box(.42,.05,.42,"#c07a3c",.15,.44,s*.75,{trim:2});m.box(.42,.5,.05,"#c07a3c",.15,.48,s*.95,{trim:2});if(near) for(const e of [-.18,.18]) for(const d of [.57,.93]) m.box(.04,.44,.04,"#a8652f",.15+e,0,s*d,{trim:2}); }
        if(near) { m.box(.05,.05,l-.3,"#ffd9a0",.6,2.88,0,{glow:NIGHT});m.cyl(.03,.03,.16,6,"#7d9a86",.05,.78,.1); }
      };
      W3D.put(x,z,draw(true),draw(false),{y});
      W3D.mass(x,z,2.1,l,0,low-.5,y+.04);
      W3D.block(x-.87,z,.32,l-.9,0,low-.4,y+1,false);W3D.round(x+.15,z,.4,.8,y);
      for(const s of [-1,1]) W3D.round(x-1,z+s*(l/2-.05),.08,3,y);
    }
  }
  // The garden walls, porches and the boards of their floors are solid.
  function gardens() {
    for(const f of malta.features(X+290,Z+80,90)) if(f.pv==="villa") {
      const [[a,b],[c,d]]=f.pts,w=Math.hypot(c-a,d-b),ry=Math.atan2(b-d,c-a),x=(a+c)/2,z=(b+d)/2,at=(u,v)=>{ const [p,q]=turn(u,v,ry);return [x+p,z+q]; };
      const door=villaDoor(f,w),s=Math.sign(door),wide=Math.min(4.3,w/2-Math.abs(door)+w*.17),gate=door-s*wide*.22;
      const wall=(u,v,l,t)=>{ const p=at(u,v),y=groundH(...p);W3D.block(...p,l,t,ry,y-.5,y+1.15,false); };
      for(const [p,q] of [[-w/2,gate-.62],[gate+.62,w/2]]) wall((p+q)/2,GARDEN,q-p,.3);
      for(const e of [-1,1]) if(!(corner(f)&&e<0)) wall(e*(w/2-.1),GARDEN/2,.2,GARDEN);
      const y=Math.max(...[-w/2,0,w/2].map(u=>groundH(...at(u,.3))))+.18;
      W3D.mass(...at(0,(GARDEN-.4)/2),w,GARDEN-.4,ry,y-1.2,y-.02);
      for(const e of [-1,1]) W3D.block(...at(door+e*(wide/2-.2),1.8),.36,.36,ry,y-.5,y+3,false);
      if(corner(f)) {
        const [p,q]=f.pts[3],l=Math.hypot(p-a,q-b),r2=Math.atan2(q-b,p-a),ux=(p-a)/l,uz=(q-b)/l,g=[(a+p)/2+uz*SIDE,(b+q)/2-ux*SIDE];
        const out=malta.inside(f,...g)?-1:1,m=[(a+p)/2+out*uz*SIDE,(b+q)/2-out*ux*SIDE],y=groundH(...m);
        W3D.block(...m,l,.3,-r2,y-.7,y+1.15,false);
      }
    }
  }
  // The near and far shells share an outline. One local frame per edge
  // keeps balconies and transoms parallel to the actual street.
  function draw(f,m,near,base,top) {
    if(f.site==="house") return piazza.house(f,m,near,base,top);
    if(f.mer) return mercury.draw(f,m,near);
    if(f.spi) return spinola.draw(f,m,near,base,top);
    if(f.bay) return bayStreet.draw(f,m,near,base,top);
    if(!f.pv) return false;
    const before=[m.x+m.ox,m.y,m.z+m.oz,m.ry],p=f.pts;
    const faces=THREE.ShapeUtils.triangulateShape(p.map(([x,z])=>new THREE.Vector2(x,z)),[]);
    const area=p.reduce((a,[x,z],i)=>a+x*p[(i+1)%p.length][1]-z*p[(i+1)%p.length][0],0);
    const sign=area<0?1:-1;
    const wedge=f.pv==="corner" && f.x0>X+120;
    const skin=f.pv==="villa"?villaTone(f):wedge?"#b3b8bb":f.pv==="seaview"?"#cdbf9f":mirrored.has(f.pv)||nightclubs.has(f.pv)?black:f.pv==="park"?"#bf956d":"#cec5b6";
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
      m.box(w+.008,top-base+1,.14,skin,0,base-bottom-1,-.084,{trim:f.pv==="villa"?1:3});
      if(w<1.41) continue;
      if(f.pv==="villa") { villa(m,f,i,w,top-bottom,near); continue; }
      if(f.pv==="park" && i===3) continue;
      if(f.pv==="seaview") {
        const part=["wilga","","","","","front","turn"][i];
        if(part) piazza.seaview(m,w,top-bottom,near,part,f.id+i*19);
        continue;
      }
      if(wedge) {
        if(i===0 || i>2) piazza.corner(m,w,top-bottom,near,i===4?"chamfer":i?"wilga":"dragunara");
        continue;
      }
      if(f.pv==="seven") {
        if(i<4) apartments(m,w,top-bottom,near);
        continue;
      }
      // Avoid facing windows into the next party wall on the strip.
      // The two lots beyond the strip face the square on several sides.
      const square=f.pv==="corner" && (f.z0>Z+61 || i===1);
      if(!square && nightclubs.has(f.pv) && i!==0 && i!==2) continue;
      curtain(m,w,top-bottom,square?"parade":f.pv,f.id+i*19,near,!square && i===0);
      if(square && w>4 && near) arcade(m,w,f.id+i,top-bottom);
    }
    if(wedge) piazza.cornerRoof(m,near,top);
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
  function arcade(m,w,id,h) {
    const n=Math.ceil(w/3),gap=w/n,ink=id%2?"#163a39":"#422331";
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
      for(let k=0;k<6;k++){
        const u=x+gap*((k+.5)/6-.5),col=k%2?ink:cream;
        m.box(gap/6,.14,1.29,col,u,lintel,.73);
        m.box(gap/6,.26,.062,col,u,lintel-.21,1.35);
      }
      m.cyl(.13,.22,.16,7,"#ffcc77",x,lintel-.31,.95,{glow:NIGHT});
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
      // Deep entrance steps before Havana, the highest at the door.
      const span=Math.min(3.62,w*.48),steps=title==="havana"?[0,1,2,3].map(i=>({z:.69+i*.315,top:.62*(1-i/4)})):[];
      for(const {z:v,top} of steps){
        const [dx,dz]=turn(0,v,ry);
        W3D.tread(x+dx,z+dz,span,.331,ry,groundH(x,z)+top);
      }
      // The side walls of those steps, and the lamp urns before the timber front.
      for(const s of [-1,1]){
        const urn=a===30,[dx,dz]=urn?turn(s*w*.356,1.13,ry):turn(s*(span*.5+.17),1.04,ry),y=groundH(x,z);
        if(urn) W3D.round(x+dx,z+dz,.38,1.4);
        else if(steps.length) W3D.block(x+dx,z+dz,.33,1.5,ry,y-.5,y+.68,false);
      }
      // The stone sill under each bay goes down with the street. Emma stands on it, before the glass and the posts.
      const bays=Math.round(w/1.62);
      for(let j=0;j<bays;j++){
        const u=w*((j+.5)/bays-.5),y=groundH(x,z)-.084*u;
        const [sx,sz]=turn(u,.59,ry),[gx,gz]=turn(u,.28,ry);
        W3D.plat(x+sx,z+sz,w/bays,.59,ry,y+.11);
        W3D.block(x+gx,z+gz,w/bays,.5,ry,y-1.4,y+3.2,false);
      }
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
        // Steel hoops and a lit projecting marquee.
        // Keep its toes within the kerbside strip beyond the pedestrian path.
        const blue=title==="havana",pink=a===43;
        const rise=blue?.62:.41;
        steps.forEach(({z,top},i)=>{
          m.box(span,.76,.331,i%2?"#39363c":"#292831",0,top-.76,z,{trim:3});
          m.box(span,.034,.039,silver,0,top-.038,z+.17);
        });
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
      W3D.round(x,z,.62,.333);
      W3D.round(x,z,.2,4);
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
      const [a,b]=turn(0,1.25,angle);
      W3D.streetLamp(x+a,groundH(x,z)+5.5,z+b);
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
    const clubSteps=[0,1,2,3].map(i=>({z:1.21+i*.36,top:.6-i*.139}));
    for(const {z,top} of clubSteps){
      const [dx,dz]=turn(0,z,.135);
      W3D.tread(40628.85+dx,19565.8+dz,2.69,.38,.135,groundH(40628.85,19565.8)+top);
    }
    // The barrel and the menu board beside the steps.
    for(const [u,v,r] of [[2.19,3.49,.38],[-2.1,3.29,.34]]) {
      const [dx,dz]=turn(u,v,.135);
      W3D.round(40628.85+dx,19565.8+dz,r,1.1);
    }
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
      for(const {z,top} of clubSteps)m.box(2.69,.69,.38,"#94867a",0,top-.69,z,{trim:1});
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
        const u=step*(1.45+2.9*i),[a,b]=turn(u,.5,ry),foot=groundH(x+a,z+b);
        W3D.block(x+a,z+b,2.91,1.04,ry,foot-1.5,foot+4.4,false);
        W3D.put(x+Math.cos(ry)*u,z-Math.sin(ry)*u,m=>{
          m.box(2.91,5.63,.97,wood,0,-1.06,.46,{trim:2});
          m.pane(2.58,2.23,"#43342b",0,.94,.963,{trim:5,glow:NIGHT});
          for(let j=-3;j<=3;j++)m.box(.051,2.33,.087,oak,j*.416,.92,1.01);
          m.box(2.91,.09,1.5,"#17171a",0,3.3,.72);m.box(2.91,.3,.05,"#17171a",0,3.02,1.46);
          m.box(2.91,.21,1.18,oak,0,4.4,.56);
          m.box(2.9,.055,.32,oak,0,.92,1.1);
          if(i===1)m.sign(hall,2.57,.74,0,3.54,.98);
          if(i===3 && step<0)m.sign(club,2.59,1.04,0,3.32,1.34);
        },null,{ry});
      }
    }
    W3D.block(40615.3,19576.53,8.13,1.1,0,groundH(40615.3,19576)-1.5,groundH(40615.3,19576)+4,false);
    for(const s of [-1,1])W3D.round(40615.3+s*3.38,19577.16,.4,3.6);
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
      m.sign(myWay,2.54,.51,-1.32,2.9,.299);
    },null,{ry:angle+Math.PI});
    // Cars nose in on the Elija Zammit side; the bays in front of the
    // empty block are fenced off.
    for(const [x,z,seed,ry,paint] of [
      [40615.4,19581.6,7,.62,"#b3bbc0"],[40617.45,19585.45,11,.62,"#8d7f92"]
    ]){
      const car={...maltaCars.spec(seed),paint};
      W3D.put(x,z,m=>maltaCars.draw(m,car),m=>maltaCars.draw(m,car,true),{ry});
      W3D.block(x,z,car.length,1.65,ry,groundH(x,z)-.13,groundH(x,z)+1.46);
    }
    for(const side of [-1,1])for(let i=0;i<12;i++){
      const x=40653+i*2.89,z=19577.8+.1*(x-40629)+side*2.62;
      W3D.put(x,z,m=>{
        m.cyl(.074,.062,.93,8,"#56555a");
        m.cyl(.069,.068,.071,8,"#e6dcc1",0,.72);
        m.cyl(.086,.081,.047,8,silver,0,.91);
      });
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
  function build(row) {
    blocks(row); bayStreet.lots(row); nightlife(); square(); piazza.build(); mercury.build(row); spinola.lots(row); spinola.build(); stJuliansShopfronts.build(); pergola(); stairTerraces(); bayStreet.build();
  }
  function paving(g,x,z) {
    if(Math.hypot(x-X-110,z-Z-52)>340) return;
    g.save();g.translate(...pos(origin));g.rotate(-angle);
    g.fillStyle="#ff0080";g.fillRect(-4,-6.1,82,12.2);
    g.restore();mercury.paving(g);piazza.paving(g);
  }
  function populate(stand) {
    bayStreet.populate(stand);
    for(const [x,z,ry] of [[40617.4,19575,.84],[40618.6,19575.4,4.24],[40636,19568.7,1.87],[40647,19578,-1.52],[40657,19582,1.4]])
      stand(x,z,ry,["Down the steps for the bay, or along Wilġa for a bite?"],{s:.93+.1*hash2(x,z)});
    for(const [j,u] of [8,14,18,25,27,36,42,48,53,55,61,67].entries()) {
      const side=j%2?1:-1;
      stand(...pos(lane(u,side*2.06)),angle+(side>0?Math.PI:0)+.7,
        [side>0?"Follow the lights down to Santa Rita Steps.":"The piazza is just up the road."],{s:.94+hash2(j,19)*.17});
    }
  }
  return {include,level,inLane,draw,build,terraces,paving,populate};
})();
