// All points use the local east/south metre grid, including the ramparts
// that are terrain or open space in the source building layer.
"use strict";
const harbourSights=(()=>{
  const stone="#c7ab82", pale="#ecd7ad", shade="#a4835a", dark="#423a30";
  const iron="#34383c", white="#f5eee2", blue="#486a86", sides=[-1,1];
  const key=(x,z)=>Math.round(x*10)*1000000+Math.round(z*10);
  const specials=new Map();
  const mark=(x,z,id,height)=>specials.set(key(x,z),{id,height});
  // The parade ground is a paved surface. Its outline and two slivers
  // around the barracks would otherwise read as high-rise buildings.
  for(const [x,z] of [[42019.1,21846.5],[42014.4,21827.5],[42006.6,21890.8],
    [41104.2,20565.5],[42827.2,23229.6]]) mark(x,z,"omit");
  // Small kiosk and terrace outlines on the Spinola quay.
  mark(40676.8,20043.7,"omit");
  mark(40693.5,20023.8,"omit");
  mark(41099.1,20557.7,"carmel",16);
  mark(41038.6,20618.7,"ballutaBuildings",21.4);
  mark(41033.7,20642.3,"omit"); // overlapping wing across the square façade
  // The narrow outline off Balluta's western edge is the pool's return,
  // projecting over the water. It must not receive residential floors.
  mark(40982.4,20475.8,"omit");
  mark(40974.1,20482.8,"pool",3.6);
  mark(40967.4,20496.2,"pool",3.4);
  mark(40980.6,20512.2,"pool",2.2);
  mark(42012.6,21838.4,"chapel",9);
  mark(43150.2,23044.2,"birguChapel",8);
  mark(43251.7,22180.1,"elmo",5);
  // Small terraces for the parade ground, entrances and waterfront squares.
  // Leave shoreline attenuation to the common terrain sampler.
  function level(x,z,h) {
    if(x<40445 || x>43288 || z<19302 || z>23308) return h;
    if(Math.abs(x-42034)<69 && Math.abs(z-21866)<69)
      return lerp(18,h,smooth(42,69,Math.hypot(x-42034,z-21866)));
    if(Math.abs(x-43244)<38 && Math.abs(z-23117)<38)
      return lerp(6,h,smooth(18,38,Math.hypot(x-43244,z-23117)));
    if(Math.abs(x-43240)<37 && Math.abs(z-22204)<37)
      return lerp(9.8,h,smooth(21,37,Math.hypot(x-43240,z-22204)));
    // Gentle rise from Balluta Square to the southern end of the Art
    // Nouveau block. A hill sample behind it otherwise lifts the roof.
    if(x>41001 && x<41107 && z>20609 && z<20731) {
      const [u,v]=turn(x-41056.65,z-20657.4,2.007);
      const fade=smooth(0,14,Math.max(Math.abs(u)-43,-v-18,v-16,-z+20624,x-41093));
      if(fade<1) return lerp(2.83+.021*u,h,fade);
    }
    if(Math.abs(x-41111)<79 && Math.abs(z-20576)<79)
      return lerp(2.3,h,smooth(52,79,Math.hypot(x-41111,z-20576)));
    // Hold the Senglea walk and sentry box at the same terrace elevation.
    if(Math.abs(x-42844)<57 && Math.abs(z-23251)<57)
      return lerp(8,h,smooth(30,57,Math.hypot(x-42844,z-23251)));
    if(Math.abs(x-40890)<47 && Math.abs(z-19737)<47)
      return lerp(15.4,h,smooth(32,47,Math.hypot(x-40890,z-19737)));
    if(Math.abs(x-40820)<54 && Math.abs(z-19775)<73) {
      // Church Street descends gently past the garage. The shopping
      // centre steps meet a lower forecourt at the side of the podium.
      const [u,d]=turn(x-40823.6,z-19775.3,1.884);
      const fade=smooth(0,18,Math.max(-45-u,u-33,-d-11,d-13));
      if(fade<1)return lerp(16.62+.015*u-.96*smooth(1,11,-d),h,fade);
    }
    if(Math.abs(x-40668)<83 && Math.abs(z-20055)<136) {
      // The LOVE apron and the bus lane overlap in the terrain blend.
      // Hold the apron first so the lane can fade smoothly into it.
      h=lerp(2.56,h,smooth(11,20,Math.hypot(x-40675.9,z-20086.8)));
      // Triq San Ġorġ carries a level loading bay and roadside terrace.
      const [t,d]=turn(x-40660.2,z-20062,-1.171);
      const fade=smooth(0,13,Math.max(-5-t,(t-91)*.54,-d-12,d-13));
      if(fade<1) {
        const terrace=smooth(9.4,11.16,d)*(1-smooth(15.7,18,d))*(1-smooth(14.5,18,Math.abs(t-18)));
        return lerp(3.35+.042*Math.max(0,t-33)-1.85*terrace,h,fade);
      }
      return h;
    }
    if(Math.abs(x-40488)<33 && Math.abs(z-19342)<33) {
      const v=(x-40488)*.778-(z-19342)*.628;
      return lerp(1.55-.082*v,h,smooth(24,33,Math.hypot(x-40488,z-19342)));
    }
    return h;
  }
  function prepare(f) {
    if(f.type>=100) return true;
    let spot=specials.get(key(f.x0,f.z0));
    if(spot?.id==="omit") return false;
    if(!spot) {
      const x=(f.x0+f.x1)/2,z=(f.z0+f.z1)/2;
      // Preserve the surveyed perimeter of each range. Suppress modern
      // domestic frontage, penthouses and AC units inside the fort walls.
      if(Math.hypot(x-42036,z-21867)<82 ||
        Math.hypot(x-43228,z-22165)<95 ||
        (Math.hypot(x-43198,z-23059)<93 && z<23118))
        spot={id:"range",height:Math.min(f.val||6.1,8.5)};
    }
    if(spot) { f.harbour=spot.id; f.val=spot.height; }
    return true;
  }
  function put(x,z,ry,fn,y=groundH(x,z)) {
    W3D.put(x,z,m=>fn(m,true),m=>fn(m,false),{y,ry});
  }
  function flag(m,x,y,z) {
    m.cyl(.06,.045,5,7,iron,x,y,z);
    m.cyl(.084,.053,.11,8,"#d9b16e",x,y+5,z);
    // Separate edges at the colour boundary keep the two fields distinct.
    m.room(36,192);
    for(let j=0;j<2;j++) for(let i=0;i<=8;i++) {
      const u=(8*j+i)/16, k=m.n;
      for(let v=0;v<2;v++) m.v(x+u*2.25,y+3.36+1.5*v-.18*u+.07*Math.sin(u*8),
        z+(.12+u*.09)*Math.sin(10*u+v*.38),...rgbOf(j?"#b9383b":white));
      if(i) {
        m.t(k-2,k,k+1);m.t(k-2,k+1,k-1);
        m.t(k-2,k+1,k);m.t(k-2,k-1,k+1);
      }
    }
    m.box(.33,.1,.101,iron,x+.29,y+4.62,z+.115);
    m.box(.1,.33,.101,iron,x+.29,y+4.62,z+.115);
  }
  function arch(m,x,y,z,r,t,col=pale) {
    const point=i=>[x+r*Math.cos(i*Math.PI/14),y+r*Math.sin(i*Math.PI/14),z];
    for(let i=0;i<14;i++) m.beam(point(i),point(i+1),t,col);
  }
  function fortRange(m,f,near,base,top) {
    const poly=f.pts.map(([x,z])=>new THREE.Vector2(x,z));
    const start=m.n,faces=THREE.ShapeUtils.triangulateShape(poly,[]);
    m.room(poly.length,faces.length*3);
    for(const p of poly) m.v(p.x,top,p.y,...rgbOf("#beac8f"));
    for(const [a,b,c] of faces) m.t(start+a,start+c,start+b);
    for(let i=0;i<poly.length;i++) {
      const a=poly[i],b=poly[(i+1)%poly.length],len=a.distanceTo(b);
      if(len<.12) continue;
      m.at((a.x+b.x)/2,top,(a.y+b.y)/2,-Math.atan2(b.y-a.y,b.x-a.x));
      m.box(len+.08,top-base+1,.35,stone,0,base-top-1,0,{trim:1});
      m.box(len+.23,.34,.59,pale,0,-.44);
      m.box(len+.15,.61,.43,stone);
      if(near && len>4) {
        const n=Math.floor(len/3.8);
        for(let j=0;j<n;j++) {
          const u=((j+.5)/n-.5)*len;
          m.box(.69,1.26,.39,dark,u,-3.3);
          m.box(1.01,.19,.52,pale,u,-3.47);
          m.box(.97,.18,.49,pale,u,-2.04);
        }
      }
    }
  }
  function chapel(m,near,large,h) {
    const w=large?13:7, peak=large?5.9:2.5, tower=large?8:3;
    m.box(w*1.34,h+.33,4.2,stone,0,-h-.33,.22,{trim:1});
    m.roof(1,peak,w,stone,0,0,1.98,{ry:Math.PI/2,trim:1});
    m.box(w+.17,.33,.42,pale,0,-.24,2.39);
    for(const s of sides) {
      const u=s*w*.5;
      m.box(w*.28,h+tower+.33,3.44,stone,u,-h-.33,1.53,{trim:1});
      for(const t of sides) m.box(.43,h+tower+.33,.47,pale,u+t*w*.118,-h-.33,3.19);
      m.box(w*.31,.39,3.73,pale,u,tower,1.53);
      for(const y of [-h+.35,-.42]) m.box(w*.32,.42,3.96,pale,u,y,1.53);
      m.box(w*.126,large?3:1.9,3.53,dark,u,large?4:.59,1.53);
      const sill=large?4:.59;
      m.box(w*.214,.19,.5,pale,u,sill-.14,3.29);
      if(near) {
        for(let j=0;j<(large?10:6);j++) m.box(w*.12,.084,.11,"#665744",u,sill+.13+j*.25,3.319);
        for(const t of sides) {
          m.box(.25,tower-sill,.43,pale,u+t*w*.072,sill,3.28);
          m.box(.57,.32,.62,pale,u+t*w*.094,tower-.54,3.24);
          if(large) {
            const x=u+t*1.44;
            m.cyl(.26,.17,4.4,6,stone,x,2.95,3.54);
            m.cyl(.21,.01,1.31,6,pale,x,7.35,3.54);
          }
        }
      }
      if(near) for(const y of large?[-12,-6.6]:[-5.9]) {
        m.box(w*.107,2.59,.11,dark,u,y,3.25);
        m.box(w*.157,.19,.31,pale,u,y-.17,3.32);
        arch(m,u,y+2.59,3.31,w*.056,.078);
        m.box(.075,2.59,.13,pale,u,y,3.32);
      }
      if(large) {
        m.cyl(2,.07,5.8,8,"#ab9372",u,8.39,1.53);
        for(const t of sides) m.cyl(.37,.04,1.8,6,pale,u+t*1.55,8.39,3);
        if(near) {
          for(const t of sides) {
            // Projecting clustered shafts, stepped offsets and pinnacles.
            const x=u+t*1.45;
            m.box(.68,h,.84,stone,x,-h,3.49,{tx:.72,tz:.6,trim:1});
            m.cyl(.214,.141,h+3.2,8,pale,x,-h,3.91);
            for(const y of [-13.3,-8.4,-3.09,.47,2.93]) m.box(.74,.22,.71,pale,x,y,3.69,{tx:.83,tz:.76});
            m.cyl(.325,.024,1.66,6,pale,x,3.15,3.69);
            m.beam([u+.93*t,6.91,3.51],[u,7.86,3.51],.087,pale);
          }
          m.box(.113,3.04,.24,pale,u,3.94,3.48);
          m.box(2.17,.24,.53,pale,u,3.62,3.39);
          for(let j=-2;j<=2;j++) m.box(.21,.26,.28,pale,u+.48*j,3.39,3.44);
        }
      } else m.cyl(1.16,.08,1.39,8,pale,u,3.39,1.53);
    }
    for(const s of sides) m.beam([s*w*.51,0,2.56],[0,large?5.9:2.5,2.56],.31,pale);
    m.box(.19,2,.21,iron,0,large?5.76:2.4,2.58);
    m.box(1.25,.17,.21,iron,0,large?7:3.6,2.58);
    const r=large?2.07:.92;
    // The round window sits in front of the nave wall at z=2.32.
    const rose=(a,d)=>[Math.cos(a)*d,-r-1+Math.sin(a)*d,2.61];
    const n=large?12:8;
    m.blob(r,r,.18,"#34383a",0,-r-1,2.38,{rough:0});
    for(let i=0;i<n;i++) {
      const a=TAU*i/n, b=TAU*(i+1)/n;
      m.beam(rose(a,.26*r),rose(a,r),.056,pale);
      m.beam(rose(a,.26*r),rose(b,.26*r),.059,pale);
      for(let j=0;j<2;j++) m.beam(rose(a+j*Math.PI/n,r),rose(a+(j+1)*Math.PI/n,r),.11,pale);
      if(near && large) for(const t of sides)
        m.beam(rose((a+b)/2,.91*r),rose(t===1?a:b,.59*r),.041,stone);
    }
    const spring=large?-10.5:-4.63;
    m.box(2.8,h+spring,.38,"#493529",0,-h,2.31);
    m.blob(1.4,1.4,.21,"#493529",0,spring,2.33,{rough:0});
    arch(m,0,spring,2.61,1.53,.19);
    m.box(.08,h+spring,.06,shade,0,-h,2.51);
    for(const s of sides) {
      m.cyl(.23,.2,h+spring,8,pale,s*1.56,-h,2.59);
      m.box(.64,.21,.63,pale,s*1.56,spring-.21,2.59);
      m.box(.53,.55,.59,stone,s*1.56,-h,2.59);
      if(near) {
        const height=(h+spring)/3;
        for(let j=0;j<3;j++) {
          m.box(1.09,height-.18,.067,"#674430",s*.698,-h+.095+j*height,2.524,{trim:2});
          m.box(.87,height-.39,.052,"#4f3326",s*.698,-h+.19+j*height,2.581,{trim:2});
        }
        m.blob(.063,.104,.093,"#b8945d",s*.214,1.36-h,2.67);
      }
      if(large) {
        m.box(.61,15,.67,pale,s*3.84,-15,2.41,{trim:1});
        for(const y of [-14.8,-9.04,-5.28,-.34]) m.box(.91,.33,.86,stone,s*3.84,y,2.5);
        m.cyl(.49,.02,2.54,6,pale,s*3.84,0,2.41);
        m.beam([s*2.86,spring,2.67],[0,spring+4.14,2.67],.18,pale);
        m.box(.38,h+spring,.42,pale,s*2.63,-h,2.58);
        if(near) {
          for(let j=0;j<3;j++) {
            const x=s*(1.91+j*.265),z=2.76+.118*j;
            m.cyl(.136,.122,h+spring,8,j===1?stone:pale,x,-h,z);
            m.box(.33,.26,.36,pale,x,spring-.27,z);
            m.beam([x,spring,z],[0,spring+2.61+j*.429,z],.097,j===1?stone:pale);
          }
          for(let j=0;j<5;j++) {
            const x=(.39+.75*j)*s;
            m.box(.17,4.81-Math.abs(x)*.91,.21,pale,x,.04,2.51);
          }
        }
      }
    }
    for(let j=0;j<3;j++) m.box(4.56-j*.44,.16,.42,pale,0,-h+j*.12,3.41-j*.41);
  }
  // Three pointed portals across the west front. Each aisle has its own
  // quatrefoil window. The two clock faces sit higher beside the nave rose.
  function carmel(m,near) {
    const wash="#e3d8c4", edge="#ecdec5", carved="#b6a082", wood="#755132";
    const circle=(x,y,z,r,col,width,n=22)=>{
      const p=i=>[x+r*Math.cos(TAU*i/n),y+r*Math.sin(TAU*i/n),z];
      for(let j=0;j<n;j++) m.beam(p(j),p(j+1),width,col);
    };
    for(const s of sides) {
      const x=10.186*s;
      m.box(4.29,16.08,.58,wash,x,-16.36,2.46,{trim:1});
      m.box(4.29,.19,.89,edge,x,-.41,2.62);
      m.box(2.12,4.04,.31,wood,x,.57-16,2.848,{trim:2});
      m.box(.071,4.19,.121,"#45372c",x,-15.39,3.035);
      for(const a of sides) {
        m.box(.23,4.49,.49,edge,x+a*1.199,-15.44,2.944);
        m.box(.35,.21,.56,carved,x+a*1.199,-11.41,2.983);
        m.beam([x+a*1.27,-11.17,3.09],[x,-9.54,3.09],.137,edge);
        m.beam([x+a*1.76,-10.84,3.067],[x,-8.37,3.067],.123,carved);
      }
      const outer=s*12.18;
      m.box(.62,16.17,.83,edge,outer,-15.98,2.864,{trim:1});
      m.box(.78,.24,1.01,carved,outer,.19,2.864);
      m.cyl(.353,.042,1.72,6,edge,outer,.43,2.864);
      m.blob(1.13,1.13,.13,"#353a3b",x,-6.35,2.801,{rough:0});
      circle(x,-6.35,2.95,1.195,edge,.107);
      const u=s*6.5;
      m.blob(.746,.746,.116,white,u,-2.71,3.485,{rough:0});
      circle(u,-2.71,3.56,.728,carved,.091);
      m.beam([u-.328,-2.906,3.616],[u,-2.71,3.616],.036,iron);
      m.beam([u,-2.71,3.616],[u+.397,-2.382,3.616],.031,iron);
      if(!near) continue;
      for(let j=0;j<4;j++) {
        const a=j*TAU/4;
        circle(x+.487*Math.cos(a),-6.35+.487*Math.sin(a),2.971,.476,edge,.053,12);
        for(const t of sides) {
          const y=-15.19+.94*j;
          m.box(.744,.776,.12,"#956b47",x+t*.516,y,3.065,{trim:2});
          m.box(.541,.569,.078,"#7d5537",x+t*.516,y+.104,3.152,{trim:2});
        }
      }
      for(let j=-6;j<=6;j++) {
        const dx=j*.157;
        m.box(.156,.159+1.28*(1-Math.abs(dx)),.19,"#56432e",x+dx,-11.41,2.963);
      }
      for(let j=0;j<7;j++) {
        m.box(.128,.539,.189,edge,x+(j-3)*.471,-.22,2.828);
        if(j<6) arch(m,x+(j-2.5)*.471,.262,2.829,.232,.047,edge);
      }
      m.box(3.19,.108,.396,edge,x,.507,2.745);
      m.box(.47,.692,.211,white,s*3.084,-14.38,2.746);
      m.box(.62,.097,.31,carved,s*3.084,-13.72,2.791);
    }
    // Blind arcade between the central portal and the main rose.
    for(let j=-2;j<=2;j++) {
      const x=j*1.014;
      m.box(.899,1.93,.07,carved,x,-7.36,2.701);
      m.box(.747,1.763,.07,wash,x,-7.34,2.763);
      for(const s of sides) m.beam([x+s*.494,-5.757,2.89],[x,-5.196,2.89],.062,edge);
    }
    m.box(5.21,.154,.431,edge,0,-7.452,2.814);
    for(let j=0;j<5;j++) {
      m.box(24.81,.124,4.16-j*.485,j%2?"#c0b5a3":"#d4c9b6",0,-16+j*.119,5.321-j*.2425,{trim:3});
      m.box(24.84,.049,.136,edge,0,-15.907+j*.119,7.387-j*.485);
    }
    m.floor(25.02,6.63,"#c3bcb2",0,-15.929,9.49,{trim:3});
    for(let j=-12;j<=12;j++) m.floor(.019,4.41,"#897d6d",j,-15.916,9.57);
  }
  // The rear corners extend uphill. Keep the eaves tied to the front
  // elevation instead of counting the entire slope as an extra floor.
  function roof(f,base) {
    if(f.harbour==="ballutaBuildings") return base+22.42;
  }
  // The three high-arched recesses and paired green windows on the west
  // elevation of Balluta Buildings face the trees across the square.
  function ballutaBuildings(m,near,top,base) {
    m.at(41056.65,top,20657.4,-2.007);
    const h=top-base,relief="#d2b894",shadow="#967456",green="#345047";
    m.box(85.23,h+1,.49,"#ceb492",0,-h-1,.121,{trim:1});
    for(const y of [-17.1,-16.72,-3.67,-.58]) m.box(85.57,.23,.98,relief,0,y,.374);
    for(const u of [-28.12,0,28.12]) {
      m.box(4.89,15.89,.17,"#392b23",u,-h,.465);
      m.blob(2.43,2.38,.21,"#392b23",u,15.84-h,.466,{rough:0});
      arch(m,u,15.84-h,1.21,2.592,.28,relief);
      for(const s of sides) {
        m.box(.38,15.91,1.36,relief,u+s*2.545,-h,.892,{trim:1});
        m.box(.21,15.87,.62,shadow,u+s*2.299,-h,.71);
      }
      for(let j=0;j<4;j++) {
        const y=-17.02+3.16*j;
        m.box(4.52,.238,.586,shadow,u,y,.7);
        m.box(4.52,.109,.123,iron,u,y+.94,.95);
        if(near)for(let i=-11;i<=11;i++)m.box(.044,.74,.047,iron,u+i*.19,y+.225,.95);
      }
      for(const s of sides) {
        for(const x of [2.72,7.49,13.71]) {
          const p=u+s*x;
          m.box(.56,h+.41,.73,relief,p,-h,.721,{trim:1});
          m.box(.84,.36,.95,stone,p,.164,.793);
          if(near) for(const y of [-16.31,-3.55,-.69]) m.box(.77,.34,.84,stone,p,y,.894);
        }
        for(const d of [4.07,6.13,9.12,11.84]) {
          const x=u+s*d;
          for(let j=0;j<5;j++) {
            const y=-15.71+j*3.16;
            m.pane(1.27,2.01,green,x,y,.423,{trim:5});
            m.box(1.72,.214,.54,relief,x,y-.213,.575);
            if(near) {
              m.box(.069,2.06,.113,green,x,y,.52);
              m.box(1.32,.071,.12,green,x,y+1.43,.52);
              m.box(1.69,.174,.52,stone,x,y+2.081,.572);
            }
          }
        }
        for(const d of [5.12,9.23,12.12]) {
          const x=u+s*d;
          m.pane(2.48,3.01,green,x,-19.97,.427,{trim:5});
          m.box(2.61,.288,1.03,shadow,x,-17.05,.82);
        }
        if(near) for(let i=-1;i<=1;i++) {
          const y=-9.85+i*3.16,x=u+s*5.13;
          m.box(4.51,.276,1.42,stone,x,y,.891,{trim:1});
          for(let j=-6;j<=6;j++) m.box(.131,.85,.17,relief,x+.325*j,y+.27,1.49);
          m.box(4.52,.121,.259,relief,x,y+1.11,1.49);
        }
      }
      for(let j=-2;j<=2;j++) {
        m.pane(.636,1.84,green,u+j*.864,-3.16,.491,{trim:5});
        m.box(.709,.193,.77,stone,u+j*.864,-3.39,.76);
      }
    }
  }
  // Fort Manoel's chapel terminates the two loggias with a classical
  // pediment and twin niches, rather than the Gothic towers at Balluta.
  function manoelChapel(m,near) {
    m.box(9.57,9.57,3.7,stone,0,-9.54,1.12,{trim:1});
    m.roof(4.03,2.16,10.08,stone,0,0,1.12,{ry:Math.PI/2,trim:1});
    for(const s of sides) {
      m.beam([s*5.16,.04,3.19],[0,2.29,3.19],.18,pale);
      for(const u of [1.87,4.47]) {
        m.box(.54,8.87,.63,pale,s*u,-9,3.04,{trim:1});
        for(const y of [-8.93,-7.85,-1.08,-.73]) m.box(.82,.28,.83,stone,s*u,y,3.09);
      }
      m.box(1.25,3.24,.16,shade,s*3.15,-6.32,2.98);
      m.box(1.52,.18,.44,pale,s*3.15,-6.4,3.13);
      if(near) {
        arch(m,s*3.15,-3.09,3.19,.69,.13);
        m.cyl(.42,.21,1.68,9,pale,s*3.15,-6.22,3.13);
        m.blob(.32,.44,.23,pale,s*3.15,-4.38,3.14);
        m.blob(.19,.26,.21,stone,s*3.15,-3.85,3.14);
      }
    }
    for(const y of [-.61,-.24,.01]) m.box(10.02,.21,4.48,pale,0,y,1.24);
    m.box(2.31,4.46,.2,"#563928",0,-9,3.04,{trim:2});
    m.box(2.18,1.57,.14,dark,0,-3.69,3.05);
    for(const y of [-4.71,-4.32,-3.91,-2.15]) m.box(3.19,.24,.86,pale,0,y,3.21);
    for(const s of sides) {
      m.cyl(.194,.154,4.47,8,pale,s*1.34,-9,3.38);
      m.box(.17,1.62,.37,pale,s*1.18,-3.69,3.18);
      if(near) for(let j=0;j<3;j++) m.box(.89,1.14,.072,"#402b22",s*.547,-8.67+j*1.31,3.18,{trim:2});
    }
    if(near) {
      for(let j=-7;j<=7;j++) m.box(.25,.28,.33,pale,j*.59,-.88,3.43);
      m.pane(2.03,1.37,"#37352e",0,-3.55,3.14);
      for(let j=-2;j<=2;j++) m.box(.043,1.37,.084,shade,.354*j,-3.55,3.22);
      for(let j=0;j<3;j++) m.box(2.04,.046,.093,shade,0,-3.42+.43*j,3.22);
      m.box(2.88,.22,.81,pale,0,-1.93,3.33);
      m.box(.61,.68,.39,stone,0,-1.97,3.64,{tx:1.36});
      for(const s of sides) {
        m.beam([s*4.15,.29,3.21],[0,2.03,3.21],.082,shade);
        for(const y of [-4.46,-2.13]) {
          m.blob(.232,.269,.249,shade,s*1.31,y,3.59);
          m.blob(.139,.159,.117,pale,s*1.31,y,3.78);
        }
      }
    }
    for(let j=0;j<3;j++) m.box(4.21-j*.32,.16,.44,pale,0,-9+j*.13,4.22-j*.41);
  }
  function arcade(m,near) {
    for(const s of sides) {
      m.box(8.76,8.73,3,stone,9.1*s,-9.34,.78,{trim:1});
      // The west range has a single large portal and small upper lights.
      if(s<0) {
        m.box(9.02,.37,3.61,pale,-9.1,-.86,.88);
        m.box(3.92,3.27,.16,dark,-10.26,-9,2.31);
        m.blob(1.96,1.96,.16,dark,-10.26,-5.77,2.33,{rough:0});
        arch(m,-10.26,-5.77,2.54,2.08,.16);
        for(const a of sides) m.box(.37,3.33,.56,pale,-10.26+a*2.08,-9,2.48);
        for(let i=0;i<3;i++) {
          const u=-6.32-i*2.7;
          m.pane(.97,.86,dark,u,-2.74,2.31);
          m.box(1.31,.15,.51,pale,u,-2.89,2.39);
        }
        m.pane(.67,2.07,dark,-6.46,-7.93,2.31);
        continue;
      }
      for(const y of [-9,-4.82]) {
        m.box(8.89,.34,3.45,pale,9.1*s,y+3.88,.87);
        for(const i of [5,9,13]) {
          m.box(.56,2.65,.72,pale,i*s,y,2.52);
          m.box(.86,.22,.85,pale,i*s,y+2.26,2.52);
        }
        for(const i of [7,11]) {
          m.box(3.35,2.39,.15,dark,i*s,y,2.29);
          m.blob(1.68,1.61,.12,dark,i*s,y+2.27,2.31,{rough:0});
          if(near) {
            arch(m,i*s,y+2.27,2.61,1.74,.17);
            m.box(1.53,2.15,.109,"#28251f",i*s,y,2.383);
            m.box(1.84,.19,.18,shade,i*s,y+2.15,2.399);
            if(y>-5) {
              m.box(3.58,.125,.22,pale,i*s,y+.87,2.78);
              for(let j=-5;j<=5;j++) m.cyl(.087,.059,.89,6,stone,i*s+j*.289,y,2.78);
            }
          }
        }
      }
    }
  }
  function draw(f,m,near,base,top) {
    // Collect the kerb trees with the adjacent large shoreline footprint
    // so the leaf sprites use the same streaming lifetime as their trunks.
    if(f.x0===40729.2&&f.z0===20098.6) {
      const placement=[m.x+m.ox,m.y,m.z+m.oz,m.ry];
      m.at(0,0,0,0);
      for(const [x,z] of [[40761,20090.49],[40776,20099.2],[40787,20106.6],[40800,20115.1],
        [40813,20123.8],[40824,20134.2],[40836,20144.2]])
        maltaCanopy.tree(m,x,groundH(x,z),z,x,3.56+hash2(x,z)*1.15,"broad");
      m.at(...placement);
    }
    if(!f.harbour) return false;
    const old=[m.x+m.ox,m.y,m.z+m.oz,m.ry];
    m.at(0,0,0,0);
    fortRange(m,f,near,base,top);
    if(f.harbour==="carmel") {
      m.at(41106,top,20570,-1.99);
      // Paired spires and the steep nave facing Balluta Bay.
      m.box(13,4.8,45,stone,0,0,-20,{tx:.025,trim:3});
      for(const s of sides) for(let j=0;j<7;j++) {
        m.box(1.1,15,1.35,pale,s*9.9,-15,-3-j*5,{tx:.65,trim:1});
        m.cyl(.57,.03,2.7,6,pale,s*9.9,0,-3-j*5);
      }
      chapel(m,near,true,f.val);
      carmel(m,near);
    } else if(f.harbour==="ballutaBuildings") {
      ballutaBuildings(m,near,top,base);
    } else if(f.harbour==="chapel"||f.harbour==="birguChapel") {
      if(f.harbour==="chapel") {
        m.at(42030.3,top,21852.8,1.014);
        arcade(m,near);
        manoelChapel(m,near);
      } else {
        m.at(43159.6,top,23055.5,-.27);
        chapel(m,near,false,f.val);
      }
    } else if(f.harbour==="elmo") {
      m.at(43259,top,22187,-1.99);
      flag(m,0,.1,0);
    }
    m.at(...old);
    return true;
  }

  // Each curtain has a level cap and a thicker, battered foot. Break long
  // walls into manageable spans, following the grade between bastions.
  function rampart(path,height,width=3.8) {
    for(let i=1;i<path.length;i++) {
      const [a,b]=path[i-1],[c,d]=path[i],len=Math.hypot(c-a,d-b),ry=-Math.atan2(d-b,c-a);
      const count=Math.ceil(len/21),w=len/count;
      for(let j=0;j<count;j++) {
        const f=(j+.5)/count,x=a+(c-a)*f,z=b+(d-b)*f;
        const base=groundH(x,z),y=base+height;
        W3D.block(x,z,w,width,ry,base-3,y);
        put(x,z,ry,(m,near)=>{
          m.box(w+.26,height+4,width+.94,stone,0,-height-4,0,{trim:1,tz:width/(width+.94)});
          m.box(w+.33,.34,width+.61,pale,0,-1.22);
          m.box(w+.29,.23,width+.41,pale,0,-.23);
          if(!near||height<3) return;
          for(let k=0;k<Math.floor(w/4);k++) {
            const u=(k+.5)*4-w/2;
            for(const s of sides) {
              const v=s*(width*.5+1.06/(height+4));
              m.box(.29,.78,.16,dark,u,-2.59,v);
              m.box(.64,.135,.37,shade,u,-2.7,v);
            }
          }
        },y);
      }
    }
  }
  function gate(x,z,ry,h,site) {
    const y=groundH(x,z);
    for(const s of sides) {
      const [a,b]=turn(5.72*s,0,ry);
      W3D.block(x+a,z+b,7,4.5,ry,y-3,y+h);
    }
    W3D.block(x,z,4.5,4.5,ry,y+5.3,y+h);
    put(x,z,ry,(m,near)=>{
      m.box(18.45,h-5.29,4.5,stone,0,5.29,0,{trim:1});
      m.box(18.74,.38,4.89,pale,0,h-.38);
      for(const s of sides) {
        // Step the inner vault up behind the voussoirs, keeping the
        // pedestrian opening unobstructed.
        for(let j=0;j<6;j++) {
          const x=1.1+j*.204,y=3.22+Math.sqrt(2.35**2-x**2);
          m.box(.21,5.34-y,4.49,stone,s*x,y);
        }
        m.box(7.02,8.32,4.5,stone,s*5.72,-3,0,{trim:1});
        m.box(.59,6.1,4.95,pale,s*2.47,-2.72);
        m.box(.93,.36,5.31,pale,s*2.47,3.16);
        if(near) {
          for(let j=0;j<6;j++) m.box(1.2,.56,.62,j%2?pale:stone,s*3.64,j*.6,2.42);
          for(const u of [5.34,7.16]) {
            m.box(.37,1.04,.16,dark,u*s,h-3.77,2.23);
            m.box(.65,.17,.31,pale,u*s,h-3.94,2.28);
          }
          m.box(1.44,.3,.85,pale,s*3.64,3.58,2.38);
          m.box(.72,h-4.66,.59,pale,s*3.64,3.88,2.36);
          m.box(.19,.4,.22,iron,s*3.64,2.89,2.81);
          m.box(.32,.41,.32,"#ffdc96",s*3.64,2.93,3.01,{glow:NIGHT});
          m.box(.41,.21,.41,iron,s*3.64,3.34,3.01,{tx:.39,tz:.39});
        }
      }
      for(const s of sides) {
        arch(m,0,3.22,s*2.33,2.45,.29);
        m.box(.82,.97,.62,pale,0,5.08,2.39*s,{tx:1.18});
        m.box(9.62,.36,.76,pale,0,h-.83,s*2.45);
        if(site==="elmo") {
          // Battered flanks rising to a second parapet, with the shadowed
          // foot inside the existing approach. Keep the arch clear.
          m.box(6.1,9.48,6.71,"#b29a7b",7.39*s,-1.63,0,{tz:.72,trim:1});
          m.box(6.12,.37,5.67,pale,7.39*s,6.63,0);
          m.box(6.09,1.86,4.86,stone,7.39*s,7.83,0,{trim:1});
          m.box(6.27,.22,5.03,pale,7.39*s,9.69,0);
          m.box(6.04,.56,.15,"#78684e",7.39*s,-.11,3.167,{trim:1});
          if(near) for(let j=0;j<6;j++) {
            m.pane(.29,.53,dark,s*(4.91+j*.991),8.41,2.445);
            m.box(.49,.11,.28,pale,s*(4.91+j*.991),8.31,2.486);
          }
        }
        if(site==="birgu") {
          // Deep covered passage behind the gate and rusticated pilasters.
          m.box(2.31,7.14,5.78,"#958168",3.37*s,-.28,-5.09,{trim:1});
          m.box(2.26,1.58,5.78,"#70634e",1.13*s,5.22,-5.09,{trim:1});
          if(near) {
            for(const dz of [-2.61,-5.13,-7.71]) {
              arch(m,0,3.19,dz,2.18,.144,"#776448");
              m.box(.19,3.31,.29,shade,s*2.14,0,dz);
            }
            for(let i=0;i<11;i++) {
              m.box(.66,.343,.39,pale,s*2.51,.364*i,2.48);
              m.box(.76,.253,.84,"#d6b891",s*4.51,.738*i,2.29,{trim:1});
            }
            m.box(.29,7.39,.53,pale,s*4.68,0,2.42);
          }
        }
      }
      if(site==="birgu") {
        m.box(2.74,1.49,.31,shade,0,6.03,2.831,{trim:1});
        m.box(2.37,1.17,.141,stone,0,6.18,3.016);
        for(const y of [5.92,7.47]) m.box(2.99,.197,.7,pale,0,y,2.935);
        for(let j=0;j<4;j++) m.pane(1.85-.11*(j%2),.038,"#9e8867",0,6.469+.166*j,3.093);
      }
      if(site==="rinella") {
        // A low military entrance set into the earth-covered battery.
        for(const s of sides) {
          m.box(7.33,.54,4.47,"#888051",s*5.51,h,0,{tx:.84,tz:.85});
          m.box(.29,3.18,1.46,iron,s*2.17,0,-1.45);
          for(let j=0;j<3;j++) m.box(.42,.154,1.61,"#685647",s*2.16,.21+j*1.28,-1.45);
        }
        m.box(2.58,.48,.28,shade,0,6.03,2.76);
      } else {
        flag(m,0,h,0);
        const crown=site==="elmo"?.48:1.03;
        m.roof(1.23,crown,8.86,stone,0,h-.51,2.19,{ry:Math.PI/2,trim:1});
        for(const s of sides) m.beam([4.52*s,h-.49,2.85],[0,h-.49+crown,2.85],.15,pale);
        if(near) {
          // Raised escutcheon, scrolls and a projecting crown.
          m.box(.97,.81,.31,"#ab8f68",0,h-1.19,2.97,{tx:1.33});
          m.blob(.51,.39,.18,pale,0,h-1.14,2.99,{rough:0});
          m.box(1.42,.14,.48,pale,0,h-.39,2.95);
          for(const s of sides) {
            m.beam([s*.44,h-1.32,2.99],[s*1.18,h-.63,2.92],.138,stone);
            m.blob(.22,.23,.17,pale,s*1.18,h-.63,2.96,{rough:0});
            if(site==="birgu") for(let i=0;i<6;i++)
              m.box(1.04,.48,.76,stone,s*3.64,3.93+i*.58,2.39);
          }
        }
      }
      if(near) {
        // Recessed hinges and alternating stone joints follow the arch.
        for(let i=1;i<14;i++) {
          const a=i*Math.PI/14;
          const p=r=>[r*Math.cos(a),3.22+r*Math.sin(a),2.627];
          m.beam(p(2.17),p(2.71),.016,shade);
        }
        for(const s of sides) for(const v of [-1.7,1.7]) {
          m.box(.08,3.1,.14,dark,s*2.18,.02,v);
          for(let i=0;i<3;i++) m.cyl(.091,.091,.39,8,iron,s*2.13,.14+i*1.17,v);
        }
      }
    },y);
  }
  function forts() {
    // Manoel: landward bastion returns and the seaward entrance.
    rampart([[42062,21907],[42071,21892],[42102,21879],[42098,21844],[42084,21846],[42055,21822],[42052,21798],[42020,21789],[42009,21815],[41980,21858],[41959,21872],[41958,21896],[41988,21905],[42008,21928],[42040,21948],[42053,21928]],6);
    gate(42057,21918,1.02,7.9,"manoel");
    // Valletta: lower sea wall and the upper return behind the forecourt.
    rampart([[43223,22253],[43259,22253],[43284,22233],[43311,22190],[43325,22153],[43305,22126],[43266,22123],[43256,22104]],6.2);
    rampart([[43189,22192],[43215,22167],[43246,22142],[43271,22146],[43282,22170]],5.1);
    rampart([[43232,22189],[43237,22195]],9.4);
    rampart([[43247,22209],[43253,22212]],9.4);
    gate(43242,22202,-.93,7.1,"elmo");
    // St Angelo: a land gate, the angled seafront and a higher inner battery.
    rampart([[43242,23123],[43220,23116],[43182,23097],[43146,23083],[43105,23056],[43097,23032],[43112,22997],[43146,22980],[43178,22998],[43218,23011],[43257,23016],[43288,23034],[43270,23054],[43260,23069],[43251,23075],[43254,23099]],8.3,5.4);
    rampart([[43146,23073],[43129,23045],[43141,23011],[43188,23028],[43217,23028],[43236,23053]],10.1,5);
    rampart([[43252,23114],[43254,23099]],7.8);
    gate(43244,23117,.39,8.5,"birgu");
    for(const s of sides) {
      const [dx,dz]=turn(3.37*s,-5.09,.39);
      W3D.block(43244+dx,23117+dz,2.31,5.78,.39,5.72,12.86);
    }
    const [px,pz]=turn(0,-5.09,.39);
    W3D.block(43244+px,23117+pz,4.52,5.78,.39,11.22,12.8);
    put(43244,23117,.39,m=>{
      for(const s of sides) {
        m.box(1.48,.36,1.51,pale,s*3.64,8.5,2.19);
        m.blob(.57,.62,.57,stone,s*3.64,9.39,2.19,{rough:0});
        for(let j=0;j<4;j++) m.box(.07,1.18,.07,iron,s*2.13,-.11,2.65+j*1.24);
        m.box(.082,.082,3.87,iron,s*2.13,1.05,4.5);
      }
      m.box(1.9,.85,.21,pale,0,6.46,2.39);
      m.blob(.36,.42,.19,shade,0,6.15,2.52,{rough:0});
    });
    rampart([[42814,23267],[42813,23247],[42829,23231],[42848,23216],[42869,23235],[42887,23257]],1.24,1.08);
    put(42829,23231,.72,lookout);
    for(const s of sides) {
      const ry=s===1?.668:Math.PI/4;
      const [dx,dz]=turn(s*8.99,0,ry);
      put(42829+dx,23231+dz,ry,(m,near)=>{
        for(const y of [1.36,1.95,2.09]) m.box(14.61,.046,.054,iron,0,y);
        for(let i=-6;i<=6;i++) {
          const u=i*1.191;
          m.box(.064,.93,.065,iron,u,1.21);
          m.cyl(.083,.019,.147,6,iron,u,2.139);
          if(near && i<6) for(let j=1;j<7;j++) m.box(.024,.762,.028,iron,u+j*.17,1.24);
        }
      },8);
    }
    W3D.round(42829,23231,1.86,5.68);
    rampart([[44422,22922],[44378,22915],[44363,22884],[44389,22852],[44433,22857],[44454,22885],[44438,22904]],4.3);
    gate(44431,22907,.92,6.77,"rinella");
    put(44409,22890,-.78,battery);
    W3D.round(44409,22890,7.15,1.16);
  }

  function lookout(m,near) {
    // Senglea's projecting sentry box and its carved eye and ear.
    m.box(2.17,4.1,2.17,stone,0,-3.3,0,{tx:1.56,tz:1.56,trim:1});
    m.box(3.37,4.06,3.37,stone,0,.81,0,{trim:1});
    for(const y of [1.13,2.08,4.57,4.88]) m.box(3.77,.19,3.77,pale,0,y,0);
    m.blob(1.82,1.37,1.82,stone,0,4.84,0,{rough:0});
    for(const y of [4.37,4.78,5.07]) m.box(3.58,.12,3.58,shade,0,y);
    m.box(3.98,.137,3.98,pale,0,5.16);
    m.cyl(1.78,1.66,.27,18,stone,0,5.29);
    m.cyl(.14,.12,.45,8,pale,0,6.12);
    m.blob(.28,.28,.28,shade,0,6.64,0,{rough:0});
    for(const s of sides) for(const t of sides)
      m.box(.29,3.25,.29,pale,s*1.59,1.35,t*1.59,{trim:1});
    for(let j=0;j<4;j++) {
      const ry=j*Math.PI/2,[x,z]=turn(0,1.69,ry);
      m.box(.88,1.02,.102,dark,x,2.31,z,{ry});
      for(const y of [2.23,3.35,3.52]) m.box(1.28,.13,.26,pale,x,y,z,{ry});
      if(!near) continue;
      for(const s of sides) {
        const [u,v]=turn(s*.489,1.709,ry);
        m.box(.145,1.12,.172,pale,u,2.261,v,{ry});
      }
      const pt=(u,v)=>[x+u*Math.cos(ry)+.104*Math.sin(ry),3.99+v,z-u*Math.sin(ry)+.104*Math.cos(ry)];
      if(j%2===0) {
        for(const s of sides) for(const t of sides) {
          m.beam(pt(t*.571,0),pt(t*.31,s*.194),.063,pale);
          m.beam(pt(t*.31,s*.194),pt(0,s*.241),.063,pale);
        }
        m.blob(.152,.152,.152,dark,...pt(0,0),{rough:0});
      } else {
        const ear=t=>pt(.151*Math.cos(t)+.04*Math.sin(t),.295*Math.sin(t));
        for(let i=0;i<9;i++) m.beam(ear(i*.58),ear((i+1)*.58),.059,shade);
      }
    }
  }
  function battery(m,near) {
    // Circular emplacement with an open loading side. The barrel is a
    // stepped radial profile, hollow at the muzzle, along local -Z.
    m.cyl(7.41,7.22,3.66,36,stone,0,-2.59);
    m.cyl(6.92,6.92,.084,36,"#a49780",0,1.07);
    m.cyl(4.35,4.35,.12,32,iron,0,1.16);
    m.cyl(4.18,4.18,.14,32,"#847965",0,1.16);
    for(let i=-10;i<=10;i++) {
      const a=i*TAU/31;
      const h=i>=5?.36:1.21;
      m.box(1.36,h,.59,pale,6.8*Math.sin(a),1.14,-6.8*Math.cos(a),{ry:-a,trim:1});
      m.box(1.39,.09,.67,stone,6.8*Math.sin(a),1.14+h,-6.8*Math.cos(a),{ry:-a});
    }
    for(const side of sides) {
      m.box(.49,1.85,8.37,"#454a46",side*1.05,1.29,.08,{tz:.66});
      m.box(.57,.16,8.62,iron,side*1.05,1.35,.08);
      for(let i=-3;i<=3;i++) m.box(.06,1.23,.087,iron,side*1.314,1.51,i*.83);
      if(near) {
        m.box(.32,.81,1.74,"#323937",side*1.07,2.94,.45,{tz:.56});
        m.blob(.24,.37,.37,"#555c57",side*1.24,3.47,.43,{rough:0});
        for(let i=-3;i<=3;i++) for(const y of [1.68,2.56])
          m.box(.081,.083,.083,"#82847b",side*1.363,y,i*.83);
      }
    }
    const rings=[[5.02,0],[5,.77],[4.63,.97],[4.47,1.03],[4.24,1.03],[4.18,.97],[2.63,.97],[2.59,1.064],[2.35,1.064],[2.31,.95],
      [1.83,.95],[1.76,1.03],[1.62,1.03],[1.57,.95],[.27,.94],[.19,1],[.046,1],[0,.94],
      [-.31,.94],[-.42,.84],[-1.82,.84],[-1.91,.717],[-3.95,.717],[-4,.595],
      [-4.96,.59],[-5,.65],[-5.28,.65],[-5.28,.275],[-4.95,.275],[-4.95,0]];
    const n=near?28:14;
    m.room(n*rings.length,6*n*(rings.length-1));
    rings.forEach(([v,r],k)=>{
      const start=m.n;
      for(let j=0;j<n;j++) {
        const a=j*TAU/n,c=k>=rings.length-3?15:(r>=1?67:46)+Math.sin(a)*14;
        m.v(r*Math.cos(a),3.55-v*.072+r*Math.sin(a),v,c,c+3,c+3);
      }
      if(!k) return;
      for(let j=0;j<n;j++) {
        const a=start+j,b=start+(j+1)%n;
        m.t(a-n,a,b);m.t(a-n,b,b-n);
      }
    });
    for(let i=0;i<7;i++) m.box(3.16,1.18,.55,pale,0,-.09-i*.16,7.31+i*.5,{trim:1});
  }

  function shadeTable(m,near) {
    m.cyl(.31,.24,.1,10,iron);
    m.cyl(.049,.049,2.76,8,iron);
    m.cyl(1.82,.058,.54,8,white,0,2.31);
    m.cyl(.718,.718,.076,14,"#a97347",0,.73);
    if(!near) return;
    for(let j=0;j<8;j++) {
      const [u,v]=turn(0,1.8,j*Math.PI/4);
      m.beam([0,2.81,0],[u,2.27,v],.019,"#a5967d");
    }
    for(let j=0;j<4;j++) {
      const a=j*Math.PI/2,[x,z]=turn(0,1.09,a);
      m.box(.49,.08,.48,"#705840",x,.465,z);
      m.box(.49,.48,.069,"#826142",x*1.2,.53,z*1.2,{ry:a});
      for(const s of sides) {
        const [dx,dz]=turn(s*.184,0,a);
        m.box(.04,.51,.41,iron,x+dx,.005,z+dz,{ry:a});
      }
    }
  }
  function point() {
    const [x,z,ry]=maltaSites.point;
    for(const s of sides) for(const u of [16,23.5,31]) {
      const [a,b]=turn(s*u,3.42,ry);
      put(x+a,z+b,ry,shadeTable);
      W3D.round(x+a,z+b,1.12,.79);
    }
    // Slender balcony rails sit between, not over, the original columns.
    W3D.put(x,z,m=>{
      for(let i=-8;i<8;i++) {
        const u=(i+.5)*4.75;
        for(const h of [6.07,6.86]) m.box(4.18,.059,.055,iron,u,h,.05);
        for(let j=-7;j<=7;j++) m.box(.032,.83,.032,iron,u+j*.255,6.059,.046);
      }
    },null,{ry,y:15.2});
  }

  function mercury() {
    // Historic entrance to Mercury House, on the shorter, north-facing
    // return of the surveyed L-shaped building.
    put(40604,19614.82,Math.PI+.214,(m,near)=>{
      m.box(19.76,10.13,1.52,stone,0,-1,.145,{trim:1});
      for(const h of [.28,4.6,8.97]) m.box(20.11,.37,2.03,pale,0,h,.28);
      for(let j=-3;j<=3;j++) {
        const x=j*2.73;
        m.box(.59,8.93,.58,pale,x+1.33,0,.87);
        m.pane(1.35,2.04,blue,x,5.85,.942,{trim:5});
        m.box(1.64,.21,.37,pale,x,7.94,1.05);
        m.box(1.87,2.64,.084,dark,x,.16,.931);
        if(!near) continue;
        arch(m,x,2.79,1.053,.94,.115);
        m.blob(.928,.924,.074,dark,x,2.792,.933,{rough:0});
        m.box(.074,2.1,.11,pale,x,5.85,.998);
        m.box(1.51,.19,.44,pale,x,5.64,1.07);
        m.box(1.36,.06,.09,iron,x,6.97,1.018);
        m.pane(1.69,2.54,"#40586a",x,.21,.989,{trim:5,glow:j%3?0:NIGHT});
        m.box(.057,2.59,.103,iron,x,.21,1.037);
        m.box(1.86,.083,.11,iron,x,2.66,1.058);
        for(const s of sides) {
          m.box(.166,2.63,.217,pale,x+s*.977,.149,1.019);
          m.box(.36,.17,.44,pale,x+s*.977,2.66,1.051);
          m.box(.13,2.26,.17,pale,x+s*.718,5.7,1.017);
        }
        for(let k=1;k<6;k++) m.beam([x,2.73,1.067],
          [x+.86*Math.cos(k*Math.PI/6),2.73+.87*Math.sin(k*Math.PI/6),1.067],.027,iron);
      }
      m.box(5.8,.21,1.11,pale,0,9.34,.631);
      m.roof(.92,1.19,5.58,stone,0,9.47,.62,{ry:Math.PI/2,trim:1});
      for(const s of sides) m.beam([s*2.79,9.47,1.14],[0,10.66,1.14],.18,pale);
    },26);
  }
  function portomaso() {
    const ry=-Math.atan2(20.2,20.3);
    for(const s of sides) for(const v of [11.4,17.6]) {
      const [dx,dz]=turn(7.75+s*6.79,-7.58-v,ry);
      W3D.kit("palm_a",40881.9+dx,19739.6+dz,{s:1.31+v*.012,ry:s*v,solid:false});
    }
    const [a,b]=turn(7.75,-7.58,ry);
    put(40881.9+a,19739.6+b,ry+Math.PI,(m,near)=>{
      m.box(11.18,.31,5.32,"#a6b4b4",0,4.54,2.37);
      m.box(11.22,.12,5.37,white,0,4.84,2.37);
      for(const s of sides) {
        m.cyl(.273,.218,5.58,12,"#b05f3d",s*5,-1,4.16);
        m.beam([s*5,4.96,4.74],[s*5,7.27,.1],.073,iron);
        m.cyl(.86,.97,1.02,14,white,s*5,-.27,6.31);
        m.blob(.96,1.11,.96,"#4d7246",s*5,1.19,6.31);
      }
      if(!near) return;
      for(let i=-3;i<=3;i++) {
        m.box(1.26,3.89,.19,blue,i*1.36,0,.15,{trim:5});
        m.box(.085,4.53,.14,iron,i*1.36+.65,0,.25);
        m.box(.17,.06,4.76,white,i*1.36,4.49,2.53,{glow:NIGHT});
      }
    });
  }
  function pace() {
    for(const side of sides) {
      const [a,b]=turn(64,side*3.36,-Math.PI/4);
      W3D.put(40575.4+a,19524.3+b,m=>{
        m.cyl(.05,.043,2.86,7,iron,0,-.18);
        m.blob(.404,.404,.054,white,0,2.39,0,{rough:0});
        m.blob(.373,.373,.062,"#bb2832",0,2.39,.018,{rough:0});
        m.box(.483,.124,.033,white,0,2.32,.089);
        m.box(.106,.074,.184,iron,0,2.11,-.071);
        m.cyl(.14,.11,.106,9,iron);
        m.blob(.373,.373,.062,"#a1a1a2",0,2.39,-.019,{rough:0});
      },null,{ry:-Math.PI*.75});
    }
    // Festoon lighting over the pedestrian approach. Keep palms, shop
    // fascias, and the full width between the bollards unobstructed.
    for(let i=0;i<6;i++) {
      const [a,b]=turn(9.54*i+5.3,0,-Math.PI/4);
      W3D.put(40575.4+a,19524.3+b,m=>{
        m.wire([0,7,-6.4],[0,7,6.4],1.31,iron,.022,16);
        for(let j=-8;j<=8;j++) {
          const z=j*.682,h=5.69+1.31*(z/6.4)**2;
          m.cyl(.04,.04,.218,6,iron,0,h-.22,z);
          m.blob(.073,.124,.073,j%2?"#ffbc72":"#fff8d1",0,h-.25,z,{rough:0,glow:NIGHT});
        }
      },null,{ry:-Math.PI/4});
    }
  }
  // Triq San Ġorġ. Distances along the northbound kerb, positive depth
  // towards the sea. The atlas misses the hotel between two party walls.
  function juliani() {
    const angle=1.171,wall=-8.45;
    const at=(u,d)=>{
      const [dx,dz]=turn(u,d,angle);
      return [40660.2+dx,20062+dz];
    };
    const limestone="#dec49e",joinery="#7b3540",brass="#a7794d",glass="#486175";
    const [x,z]=at(6.6,wall);
    put(x,z,angle,(m,near)=>{
      // Recess the restaurant and lobby behind a colonnade. The upper
      // rooms sit back behind the original limestone house.
      m.box(23,14.8,12.4,limestone,0,-3.4,-8.29,{trim:1});
      m.box(23,7.9,2.16,limestone,0,3.51,-1.07,{trim:1});
      m.box(23,.44,2.96,"#ba905f",0,3.14,-.74,{trim:2});
      m.box(23,.47,2.6,"#dac9b3",0,-.36,-.76,{trim:3});
      for(const h of [3.45,3.78,7.14,10.74,11.18])m.box(23.24,.16,1.14,pale,0,h,-.14);
      m.box(20.5,16.41,10.82,"#e8d8b9",-1,11.39,-7.28,{trim:3});
      m.box(17,.37,7.2,white,-1,27.82,-6.2);
      for(let i=0;i<7;i++){
        const u=i*3.27-9.81;
        if(i===3 && near) {
          m.box(3.24,2.96,.35,"#674939",u,.16,-1.91);
          for(const side of sides) {
            m.box(.88,2.88,.34,"#e6ceab",u+side*.991,.18,-1.67,{trim:1});
            m.box(.68,2.66,.14,"#b68160",u+side*.991,.286,-1.464);
            m.box(.53,1.71,.12,"#fff1ca",u+side*.991,.66,-1.38,{glow:NIGHT});
          }
          m.box(1.16,2.76,.12,brass,u,.14,-1.676);
          m.pane(.97,2.57,"#544b41",u,.197,-1.6,{trim:5});
          m.box(.042,.68,.057,"#fbd9a7",u-.29,1.09,-1.54);
        } else {
          m.pane(3.12,2.91,i%2?glass:"#3d5057",u,.13,-2.072,{trim:5});
          if(near)for(const d of [-1,0,1])m.box(.06,2.97,.08,brass,u+d,.14,-2.02);
        }
        if(near) {
          // Low lamps on the oak soffit. Leave sightlines into the
          // lounge between the stone piers and the upholstered benches.
          m.cyl(.076,.112,.118,8,brass,u,3.029,-.81);
          m.cyl(.146,.136,.144,10,"#ffdf9a",u,2.89,-.81,{glow:NIGHT});
          for(const h of [2.877,2.997])m.cyl(.153,.153,.031,10,brass,u,h,-.81);
          if(i!==3) {
            m.box(.29,2.99,.614,limestone,u-1.46,.14,-1.786,{trim:1});
            m.box(2.97,.307,.41,"#e4c79c",u,2.81,-1.862,{trim:2});
            m.box(2.86,.061,.204,"#ffe3a6",u,2.76,-1.827,{glow:NIGHT});
            for(const s of sides) {
              m.box(.292,2.61,.19,i%2?"#d7b07c":"#e2c89d",u+s*1.185,.16,-1.89);
              m.box(.055,2.6,.09,"#b28f64",u+s*1.118,.16,-1.771);
            }
            m.box(2.71,.348,.68,"#755746",u,.119,-1.606,{trim:2});
            m.box(2.71,.149,.692,"#e2cfb4",u,.459,-1.599);
            m.box(2.69,.51,.198,"#d5be9c",u,.586,-1.804);
            for(const s of sides)m.box(.42,.421,.153,s<0?"#1c8b94":"#2f6771",u+s*.891,.605,-1.609,{rz:s*.115});
            if(!(i%2)) {
              m.box(1.91,1.49,.094,"#997856",u,1.168,-1.914);
              m.pane(1.839,1.43,"#ccb48b",u,1.19,-1.852);
              for(let j=0;j<3;j++){
                const shelf=1.196+j*.457;
                m.box(1.866,.052,.184,"#805636",u,shelf,-1.797,{trim:2});
                for(let k=-4;k<=4;k++){
                  const tone=["#416358","#874733","#e6c47f","#4f4337"][(k+4+j)%4];
                  const h=.171+hash2(j,k)*.093;
                  m.cyl(.058,.051,h,6,tone,u+.192*k,shelf+.049,-1.796);
                  m.cyl(.038,.019,.098,6,tone,u+.192*k,shelf+.049+h,-1.796);
                }
              }
            }
          }
        }
        for(let j=0;j<2;j++) {
          const h=4.17+j*3.43;
          const accent=(i===1||i===3||i===5)&&!j;
          m.pane(1.48,1.96,glass,u,h,.022,{trim:5});
          for(const s of sides) {
            m.box(.43,1.93,.13,accent?joinery:"#637575",u+s*1,h,.06);
            if(near)for(let k=1;k<8;k++)m.box(.405,.032,.044,"#473e3d",u+s,h+k*.234,.134);
          }
          m.box(1.76,.113,.38,pale,u,h-.1,.15);
          m.box(.054,1.96,.09,accent?joinery:white,u,h,.073);
          if(!accent)continue;
          m.box(2.49,.17,1.33,pale,u,h-.146,.64);
          m.box(2.42,.061,.07,iron,u,h+.94,1.26);
          for(const s of sides)m.box(.06,.061,1.18,iron,u+s*1.18,h+.94,.67);
          for(let q=-7;q<=7;q++)m.box(.029,.954,.034,iron,u+q*.166,h,1.26);
          for(let q=0;q<12;q++){
            const p=t=>[u+.79*Math.cos(t*Math.PI/12),h+1.99+.79*Math.sin(t*Math.PI/12),.11];
            m.beam(p(q),p(q+1),.075,white);
          }
          for(let q=-4;q<=4;q++) {
            const height=Math.sqrt(.74*.74-(q*.16)**2);
            m.pane(.163,height,joinery,u+q*.16,h+1.955,.065);
          }
        }
      }
      for(let i=0;i<=7;i++){
        const u=(i-3.5)*3.27;
        m.cyl(.2,.158,3.14,10,"#efdebf",u,0,.01);
        for(const h of [.08,.24,2.94,3.06])m.cyl(.26,.24,.13,10,pale,u,h,.01);
      }
      for(let j=0;j<5;j++){
        const h=11.39+j*3.27;
        m.box(20.56,.18,1.53,white,-1,h,-1.25);
        for(let i=0;i<6;i++){
          const u=i*3.32-9.31;
          m.pane(2.58,2.27,"#536872",u,h+.29,-1.84,{trim:5});
          m.box(.124,3.24,1.38,white,u-1.68,h,-1.23);
          m.pane(3.13,.85,"#7d9297",u,h+.19,-.54,{trim:5});
          m.box(3.31,.047,.047,iron,u,h+1.05,-.53);
        }
      }
      if(!near)return;
      // Raised metal letters on the lintel over the café.
      m.box(7.89,.641,.065,"#f1e6ce",0,3.053,.798);
      m.beam([-1.694,3.62,.859],[-1.591,3.683,.859],.024,"#244452");
      const letters=["44040040","002440 1131","000444 0232","44040040 0232","","0444413001",
        "040110304144","040040","2420","002440 1131","00044044","2420"];
      letters.forEach((letter,i)=>{
        if(!letter)return;
        for(const line of letter.split(" ")){
          const p=j=>[(i-5.5)*.58+(line[j]-2)*.094,3.129+line[j+1]*.121,.858];
          for(let k=2;k<line.length;k+=2)m.beam(p(k-2),p(k),.026,"#244452");
        }
      });
      for(let i=0;i<6;i++){
        const u=(i<3?i-3:i-2)*3.27;
        m.cyl(.36,.36,.05,12,"#bcaa91",u,.85,-.32);
        m.cyl(.06,.076,.78,8,white,u,.11,-.32);
        for(const s of sides) {
          m.cyl(.099,.112,.022,10,white,u+s*.172,.898,-.31);
          m.cyl(.052,.073,.095,10,white,u+s*.172,.918,-.31);
          m.cyl(.064,.064,.006,10,"#643320",u+s*.172,1.012,-.31);
        }
        for(const s of sides){
          const a=u+s*.692;
          m.box(.44,.092,.46,"#e7dbc9",a,.49,-.31);
          for(const b of sides) {
            m.beam([a+s*.236,.76,-.31+b*.216],[a-s*.157,.723,-.31+b*.216],.025,"#495259");
            m.beam([a-s*.157,.723,-.31+b*.216],[a-s*.163,.513,-.31+b*.216],.018,"#495259");
          }
          for(let j=-3;j<=3;j++)m.beam([a+s*.196,.52,-.31+j*.067],[a+s*.258,.979,-.31+j*.067],.019,"#495259");
          for(const h of [.681,.79,.966])m.box(.036,.036,.468,"#495259",a+s*(.196+(h-.52)*.142),h,-.31);
          for(const b of sides)for(const c of sides)m.beam([a+b*.19,.11,-.31+c*.19],[a+b*.14,.5,-.31+c*.14],.024,brass);
        }
      }
      for(const u of [4.93,8.26]){
        m.cyl(.045,.034,2.44,8,iron,u,.04,2.12);
        m.cyl(1.47,.106,.37,8,"#eee0be",u,2.38,2.12);
        m.cyl(1.47,1.47,.166,8,"#ded0ae",u,2.218,2.12);
        m.cyl(.525,.524,.07,10,"#765442",u,.821,2.12);
        for(const s of sides){
          const a=u+s*.77;
          m.box(.486,.08,.47,"#d7c1a5",a,.45,2.13);
          for(const b of sides)for(const c of sides)m.beam([a+b*.206,.012,2.13+c*.21],[a+b*.169,.46,2.13+c*.175],.024,"#836347");
          for(const b of sides)m.box(.39,.037,.046,iron,a+s*.034,.696,2.13+b*.203);
          for(let j=-3;j<=3;j++)m.beam([a+s*.188,.517,2.13+j*.071],[a+s*.253,.917,2.13+j*.071],.028,"#44484b");
          m.box(.05,.052,.489,iron,a+s*.257,.918,2.13);
        }
      }
      m.box(.78,1.02,.092,brass,2.92,.06,2.77,{ry:-.68});
      m.box(.69,.93,.107,"#223a40",2.92,.116,2.77,{ry:-.68});
      for(let i=0;i<8;i++)m.box(i===7?.34:i%3?.48:.414,i===7?.064:.014,.01,"#f6e2c6",2.88,.217+i*.099,2.82,{ry:-.68});
      for(const u of [-9.95,-2.18,9.99]) {
        m.cyl(.24,.31,.49,10,"#957953",u,.13,.36);
        for(let i=0;i<6;i++)m.blob(.179,.376,.179,i%2?"#649041":"#4a692f",u+.201*Math.sin(i),.89+.114*Math.cos(3*i),.36+.219*Math.cos(i));
      }
    },3.35);
    W3D.block(...at(6.6,wall-7),23,14.2,angle,0,32);
    for(const t of [11.53,14.86])W3D.block(...at(t,wall+2.12),1.91,.82,angle);
    // Asphalt lettering at the loading bay, aligned with the kerb.
    put(...at(14,-2.08),angle,(m,near)=>{
      if(!near)return;
      const board={B:"000434433242413000 0232",O:"011030414334140301",A:"002440 1131",R:"000434433202 2240",
        D:"00043443413000",I:"2420 0444 0040",N:"00044044",G:"440400404222"};
      for(const [i,c] of [..."BOARDING"].entries())for(const line of board[c].split(" ")) {
        const p=k=>[(i-3.5)*.892+(line[k]-2)*.135,.022,(2-line[k+1])*.194];
        for(let j=2;j<line.length;j+=2)m.beam(p(j-2),p(j),.022,"#c4bb9d");
      }
      for(let i=-5;i<=5;i++)m.floor(1.13,.09,"#eae1c5",i*1.68,.025,.83);
    },3.35);
    // Parked northbound cars opposite a southbound bus with its doors
    // on the sea side. Leave the lettering and approach to the café clear.
    put(...at(24,2.27),angle,(m,near)=>{
      tritonPlaza.bus(m,near);
      if(!near)return;
      m.box(.046,.147,2.33,"#324048",-5.408,.399);
      m.box(.052,.104,.59,"#f9e5b7",-5.431,.607);
      m.box(.065,.126,2.33,"#435843",-5.408,.938);
      for(const s of sides) {
        m.beam([-5.437,1.08,s*.44],[-5.438,1.64,s*.97],.018,"#242729");
        m.beam([-5.437,1.19,s*.47],[-5.438,1.79,s*1.04],.018,"#242729");
      }
    },3.35);
    W3D.block(...at(24,2.27),10.81,2.5,angle,3.35,6.63);
    for(const [t,seed] of [[22.98,104],[29.13,52]]) {
      const car=maltaCars.spec(seed);
      put(...at(t,-1.83),angle+Math.PI,(m,near)=>maltaCars.draw(m,car,!near));
      W3D.block(...at(t,-1.83),car.length,1.76,angle,3.35,5.02);
    }
    // Projecting bus island, slatted shelter roof and brick lower quay.
    const [a,b]=at(22,10.38);
    put(a,b,angle,(m,near)=>{
      m.box(5.1,.38,3.85,pale,0,-.255,.88,{trim:3});
      m.box(5.18,.079,1.24,"#ad9983",0,-.335,2.18);
      for(const s of sides) {
        m.box(.38,1.69,.89,"#a7947c",s*1.74,-2,1.94,{trim:1});
        m.box(.476,.29,1.08,"#89715b",s*1.74,-1.779,1.96,{trim:1});
        m.beam([s*1.74,-1.43,2.21],[s*1.74,-.413,2.796],.155,"#c4af95");
      }
      m.box(3.9,.114,1.91,"#879291",0,2.53,.12);
      for(const s of sides)for(const d of [-.66,.86])m.box(.088,2.51,.088,"#788485",s*1.84,.08,d);
      m.box(3.7,.091,.38,"#849092",0,.56,.59);
      for(const s of sides)m.box(.08,.58,.37,iron,s*1.29,0,.59);
      if(!near)return;
      for(let i=-11;i<=11;i++)m.box(.04,.07,1.88,white,i*.16,2.64,.12);
      for(let i=0;i<=4;i++)m.box(3.6,.043,.047,"#b9c8c4",0,.67+i*.38,.86);
      m.box(.062,1.91,1.34,"#4b615f",1.83,.39,.08);
      m.box(.075,1.79,1.19,white,1.83,.44,.08);
      m.box(.081,.247,1.19,"#78a63b",1.83,1.983,.08);
      for(let j=0;j<11;j++)m.box(.083,.024,.92,"#77868f",1.83,.65+j*.112,.08);
    },3.35);
    W3D.block(...at(22,11.18),3.74,.69,angle);
    const path=[[-4,10.9],[9,11.9],[19.47,11.9],[19.47,13.08],[24.53,13.08],[24.53,12.27],[34,12.36],[45,13.9]];
    walk(path.map(([t,d])=>at(t,d)).reverse(),false,3.35,[3,4,5]);
    // Carry the road footway over the abrupt break in the coarse
    // shoreline elevation grid, keeping a level path to the shelter.
    put(...at(18,10.51),angle,(m,near)=>{
      m.box(31,3.6,3.16,"#c7ab82",0,-3.55,0,{trim:1});
      m.box(31,.073,3.19,"#dfc8aa",0,.05,0);
      if(!near)return;
      // Dark mortar around the drains and salt-stained coping stones.
      for(let i=-19;i<=19;i++) {
        const u=i*.789;
        m.box(.774,.178,.235,i%3?"#d2bc9e":"#bba488",u,-.181,1.51,{trim:1});
        if(i%5)continue;
        m.pane(.32,.135,"#56493b",u,-.392,1.603);
        for(let j=-3;j<=3;j++) {
          const h=.076+hash2(i,j)*.47;
          m.pane(.041,h,j%2?"#98846a":"#ab906e",u+.048*j,-.392-h,1.591);
        }
      }
    },3.35);
    W3D.plat(...at(18,10.51),31,3.19,angle,3.473);
    W3D.plat(...at(22,12.61),5.1,1.15,angle,3.475);
    // Slabs and benches below the high road, against dressed masonry.
    put(...at(18,14.2),angle,(m,near)=>{
      m.box(31,2.69,4.49,"#b28271",0,-2.66,.01,{trim:3});
      if(!near)return;
      for(let j=0;j<21;j++)m.floor(30.97,.186,j%3?"#a2786c":"#a97f72",0,.036,.2*j-2,{trim:3});
      for(const u of [-12,-6,-.32,8.32,11]){
        for(const s of sides)m.box(.084,.438,.59,iron,u+s*.76,.02,-1.54);
        for(let i=0;i<4;i++){
          m.box(1.89,.058,.111,"#72473d",u,.459,-1.79+.131*i);
          m.box(1.89,.117,.058,"#72473d",u,.541+.132*i,-1.79);
        }
      }
    },1.565);
    W3D.plat(...at(18,14.2),31,4.49,angle,1.601);
    W3D.block(...at(18,12.03),31,.29,angle,-.16,3.72);
    // Carry the lower promenade up to the north end at pavement level.
    for(let i=0;i<10;i++) {
      const t=29.81+i*.39,d=14.43,top=1.601+.175*(i+1);
      put(...at(t,d),angle,m=>{
        m.box(.396,1.93,3.68,"#dbbd90",0,-1.93,0,{trim:1});
        m.box(.093,.057,3.69,"#f2e5c9",-.153,-.057);
      },top);
      W3D.plat(...at(t,d),.393,3.68,angle,top);
    }
  }
  function spinola() {
    // Reading from across the water, the inversion puts the uprights in
    // position to read in the reflection. Use open strokes, no sign texture.
    juliani();
    const loveX=40675.9,loveZ=20086.8,face=Math.PI-.61;
    put(loveX,loveZ,face,(m,near)=>{
      m.box(11.2,3.45,2.2,stone,0,-3.22,0,{trim:3});
      if(near) for(let i=-24;i<=24;i++)
        m.box(.222,.06,2.17,i%3?"#897263":"#9e8168",i*.227,.232,0,{trim:2});
      for(const s of sides) {
        m.box(1.35,.94,1.04,pale,s*4.86,.22,0,{trim:3});
        m.box(5.38,4.1,1.29,stone,s*8.2,-3.92,0,{trim:1});
        m.box(5.48,.16,1.37,pale,s*8.2,.14);
        m.box(5.34,.079,.079,iron,s*8.18,1.31);
        for(let i=0;i<=6;i++) m.cyl(.047,.038,1.07,6,iron,s*(5.54+i*.878),.29);
        if(!near) continue;
        const x=s*9.94;
        m.cyl(.18,.126,.58,8,iron,x,.29);
        m.cyl(.082,.056,2.19,8,iron,x,.86);
        m.cyl(.27,.31,.57,6,"#ffdc9b",x,3.05,0,{glow:NIGHT});
        m.cyl(.44,.07,.38,6,iron,x,3.62);
        for(let i=0;i<28;i++) m.box(.028,.99,.028,iron,s*(5.59+i*.19),.3);
      }
      const travertine="#ded0b9";
      for(const [x,y,w,h] of [[-3.62,.23,.61,3.32],[-2.78,2.98,1.07,.57],
        [2.52,.23,.59,3.32],[3.43,.23,1.23,.55],[3.35,1.64,1.07,.55],[3.43,3,1.23,.55]]) {
        m.box(w,h,1.04,travertine,x,y,0,{trim:1});
        if(near) for(let j=0;j<9;j++) m.pane(.016+.025*hash2(j,4),h,j%2?"#bba891":"#e6d9c9",
          x+w*(.45-.113*j),y,-.526,{ry:Math.PI});
      }
      // A hollow oval and sloping legs extruded to the full slab depth.
      const stroke=(a,b,c,d,cap=false)=>{
        const k=m.n;
        m.room(8,cap?36:24);
        for(const v of [-.52,.52]) for(const p of [a,b,c,d]) m.v(...p,v,...rgbOf(travertine),8);
        for(const [a,b,c,d] of [[0,1,2,3],[7,6,5,4],[4,5,1,0],[2,6,7,3]]) {
          m.t(k+a,k+b,k+c);m.t(k+a,k+c,k+d);
        }
        if(cap) {
          m.t(k+1,k+5,k+6);m.t(k+1,k+6,k+2);
          m.t(k,k+3,k+7);m.t(k,k+7,k+4);
        }
      };
      const oval=(i,r)=>[-1.08+(.61+.48*r)*Math.cos(i*TAU/32),1.893+(1.14+.53*r)*Math.sin(i*TAU/32)];
      for(let i=0;i<32;i++) stroke(oval(i+1,1),oval(i,1),oval(i,0),oval(i+1,0));
      stroke([.025,.23],[.824,3.55],[1.42,3.55],[.638,.23],true);
      stroke([1.67,.23],[.824,3.55],[1.42,3.55],[2.246,.23],true);
      if(near) {
        m.box(12.06,.236,1.32,"#bfa989",0,-.145,-1.704,{trim:3});
        m.box(7.66,.054,1.239,travertine,0,.089,-1.709,{trim:3});
        m.box(12.08,.058,.194,"#dbcbab",0,.088,-2.376);
        for(const s of sides) {
          // Pink paving flanks the travertine apron. Keep the central
          // approach clear between two low cast iron bollards.
          for(let k=0;k<3;k++) {
            m.floor(1.86,.398,k%2?"#b78272":"#ba8778",s*5.086,.143,-1.304-k*.414,{trim:3});
            m.floor(.303,.398,"#d5b99b",s*3.988,.143,-1.304-k*.414,{trim:3});
          }
          const u=s*4.029;
          m.cyl(.158,.122,.239,8,iron,u,.046,-1.841);
          m.cyl(.105,.084,.626,8,iron,u,.279,-1.841);
          m.cyl(.136,.113,.066,8,iron,u,.873,-1.841);
          m.blob(.111,.067,.111,iron,u,.935,-1.841);
          for(const j of sides)m.cyl(.039,.033,.085,6,"#655847",u+.132*j,.787,-1.841);
          for(let j=-10;j<=10;j++) {
            const x=4.86*s+j*.059;
            m.box(.012+.026*hash2(j,s),.85,.008,j%3?"#d5c5ad":"#c1ac92",x,.29,-.523);
          }
          m.box(1.16,.43,.027,"#dfcdb2",4.86*s,.58,-.534);
          for(let j=0;j<4;j++) m.box(.86-.14*(j%2),.021,.012,"#8b7a69",4.86*s,.67+.073*j,-.55);
        }
        for(const y of [.39,1.23,1.32]) m.box(8.49,.054,.069,iron,0,y,.89);
        for(let j=-22;j<=22;j++) m.box(.039,1.036,.039,iron,j*.19,.29,.89);
      }
    });
    const base=groundH(loveX,loveZ);
    W3D.block(loveX,loveZ,11.1,1.16,face,base-.25,base+4);
    for(const s of sides) {
      const [dx,dz]=turn(s*8.2,0,face);
      W3D.block(loveX+dx,loveZ+dz,5.37,.21,face,base-.25,base+1.32);
      W3D.plat(loveX+dx,loveZ+dz,5.37,1.36,face,base+.3);
    }
    for(const [x,z,ry] of [[40758,20065,.66],[40773,20075,1.19],[40810,20098,.65],
      [40797,20089,1.25],[40788,20064,.4],[40822,20105,-.38],[40843,20106,.27],
      [40743,20031,.86],[40756,20044,.56],[40693,20069,.41],[40702,20060,1.36],[40712,20053,1.13],
      [40719,20042,.86],[40722,20064,1.77],[40738,20053,1.27]])
      if(malta.distance(x,z)<-6) W3D.kit("luzzu",x,z,{ry,y:-.55,s:1.21,solid:false});
    // Fishing quay and timber landing alongside the existing luzzu field.
    const ry=-.43;
    put(40865,20046,ry,(m,near)=>{
      m.box(3.21,.34,12.3,"#755941",0,-.3,5.5,{trim:2});
      if(near) for(let i=0;i<30;i++) m.box(3.3,.09,.384,"#b58d66",0,.04,i*.4-.41,{trim:2});
      for(const s of sides) for(let j=0;j<5;j++) {
        const v=j*2.83;
        m.cyl(.139,.144,4.79,8,"#473c37",s*1.49,-4,v);
        m.cyl(.15,.15,.12,8,white,s*1.49,.73,v);
        if(near) m.blob(.19,.46,.19,"#d7d0af",s*1.69,-.38,v,{rough:0});
      }
    },1.88);
    const [dx,dz]=turn(0,5.5,ry);
    W3D.plat(40865+dx,20046+dz,3.28,12.3,ry,2.01);
  }
  // The black double lamps sit on cream piers at intervals along both
  // bays. Fittings and brackets are geometry in the closest street chunks.
  function twinLamp(m,near,x,y,z) {
    const black="#252c30";
    m.cyl(.181,.086,.61,9,black,x,y,z);
    m.cyl(.078,.053,2.94,8,black,x,y+.57,z);
    for(const h of [.53,3.19,3.48]) m.cyl(.114,.114,.109,7,black,x,y+h,z);
    for(const s of sides) {
      const p=(u,h)=>[x+s*u,y+h,z];
      m.beam(p(0,3.25),p(.27,3.65),.043,black);
      m.beam(p(.27,3.65),p(.64,3.74),.044,black);
      m.beam(p(.64,3.74),p(.94,3.67),.044,black);
      m.cyl(.316,.094,.281,10,black,...p(.94,3.407));
      m.cyl(.323,.32,.054,10,black,...p(.94,3.37));
      m.blob(.229,.185,.229,"#ffe3ad",...p(.94,3.352),{rough:0,glow:NIGHT});
      if(near) {
        m.cyl(.042,.042,.13,7,black,...p(.94,3.608));
        m.cyl(.146,.106,.092,8,black,...p(.94,3.547));
      }
    }
  }
  // Approximate landward edge of the coastal parapet from the atlas shore
  // and road lines. Leave breaks at the beach, ramps and swim ladders.
  function walk(path,low=false,fixed=null,overhang=[]) {
    let bay=0;
    for(let i=1;i<path.length;i++) {
      const [x,z]=path[i-1],[u,v]=path[i],dx=u-x,dz=v-z;
      const length=Math.hypot(dx,dz),ry=-Math.atan2(dz,dx);
      const count=Math.ceil(length/4.14),w=length/count;
      for(let j=0;j<count;j++,bay++) {
        const cx=x+dx*(j+.5)/count,cz=z+dz*(j+.5)/count;
        const height=(a,b)=>{
          if(fixed!==null)return fixed;
          const [qx,qz]=turn(a,b,ry);
          return groundH(cx+qx,cz+qz);
        };
        const y=height(0,1.06),l=height(-w/2,1.06)-y,r=height(w/2,1.06)-y;
        const lamp=bay%6===1;
        W3D.block(cx,cz,w,.29,ry,y+Math.min(l,r)-.38,y+Math.max(l,r)+1.07);
        put(cx,cz,ry,(m,near)=>{
          // Form the sea wall and pale rail footing along the actual slope.
          const p=(t,h,b=0)=>[(t-.5)*w,l+(r-l)*t+h,b];
          const wall=(b,h,d,g,col,tag)=>{
            const k=m.n;
            m.room(4,12);
            for(const a of [0,1]) {
              m.v(...p(a,h,b),...rgbOf(col),tag);
              m.v(...p(a,g,d),...rgbOf(col),tag);
            }
            for(const [i,j,k2] of [[0,1,2],[1,3,2],[0,2,1],[1,2,3]]) m.t(k+i,k+j,k+k2);
          };
          const apron=overhang.includes(i);
          wall(-.21,apron?-.32:-3.95,-.21,.27,"#98856c",8);
          wall(.19,apron?-.32:-.69,.19,.27,"#decdb3",8);
          wall(-.21,.27,.19,.27,"#d7c5ac",24);
          const cap=low?.72:1.088;
          m.box(.356,cap+.09,.388,"#ddc9ab",-w*.5,l+.12,0,{trim:3});
          m.box(.401,.134,.441,"#f0eade",-w*.5,l+cap+.152,0,{tx:.75,tz:.75});
          if(low) {
            m.beam(p(0,.74),p(1,.74),.068,"#47504b");
          } else {
            const top=t=>p(t,1.064+.153*Math.sin(Math.PI*t));
            for(let a=0;a<4;a++) m.beam(top(a/4),top((a+1)/4),.034,iron);
            m.beam(p(0,.341),p(1,.341),.024,iron);
            if(near) {
              const n=Math.ceil(w/.168);
              for(let i=1;i<n;i++) m.beam(p(i/n,.308),top(i/n),.016,iron);
            }
          }
          if(lamp) twinLamp(m,near,-w*.5,l+cap+.281,0);
          if(!near) return;
          // A strip of rose and cream flags. Fit each outer edge to its
          // local ground elevation so the path follows the changing grade.
          const width=low?2.23:cx>40860&&cz<20400?2.14:1.91;
          for(let row=0;row<4;row++) {
            const a=.211+row*width/4,b=a+width/4-.016;
            const shade=row===0||row===3?"#c3ae98":"#b99184";
            const k=m.n;
            m.room(4,6);
            for(const t of [-w*.5+.01,w*.5-.01]) for(const d of [a,b])
              m.v(t,height(t,d)-y+.086,d,...rgbOf(shade),24);
            m.t(k,k+1,k+2);m.t(k+1,k+3,k+2);
          }
        },y);
      }
    }
  }
  function dubliner() {
    // The two-storey pub occupies a narrow frontage in a fused outline.
    const x=40766.61,z=20103.59,angle=Math.PI-.487;
    const navy="#234374",wood="#a7573b",glass="#526171";
    const [px,pz]=turn(0,2.41,angle),y=groundH(x+px,z+pz)+.281;
    put(x,z,angle,(m,near)=>{
      m.box(7.63,7.65,6.07,navy,0,-.59,-2.297);
      m.box(7.76,.728,1.779,"#b58d7a",0,-.647,1.546,{trim:3});
      m.box(7.78,.119,.125,"#dec6aa",0,-.038,2.39);
      for(const side of sides) {
        m.box(.112,7.12,5.98,"#c6ae92",side*3.816,-.43,-2.44,{trim:1});
        m.box(.211,.197,6.11,white,side*3.816,6.658,-2.44);
      }
      m.box(7.17,2.34,.083,"#191c24",0,.306,.767);
      m.pane(6.97,2.2,glass,0,3.646,.818,{trim:5});
      m.box(2.83,2.18,.141,"#1b2027",0,3.64,.887);
      m.box(7.61,.219,.53,navy,0,6.92,.897);
      m.box(6.98,.159,.953,"#d3c5a7",0,2.471,1.083);
      for(const y of [2.718,3.512,5.942,6.819])m.box(7.15,.048,.144,white,0,y,.819);
      for(const side of sides) {
        m.box(.067,6.62,.099,white,side*3.561,.149,.821);
        m.box(.116,2.24,.193,navy,side*1.43,3.63,.901);
        for(let i=0;i<4;i++)m.box(.097,2.23,.268,navy,side*(.69+i*.781),.229,.862);
      }
      if(!near)return;
      // Raised letters share the same mesh as the fascia.
      const letters=["00043443413000","040110304144","0004344332413000 0232","040040","2420","00044044","40000444 0232","000434433202 2240"];
      const label=(letters,height,size)=>letters.forEach((paths,i)=>{
        for(const line of paths.split(" ")) {
          const point=j=>[size*((i-(letters.length-1)*.5)*.703+(+line[j]-2)*.124),height+size*(+line[j+1])*.142,.903];
          for(let j=2;j<line.length;j+=2)m.beam(point(j-2),point(j),size*.034,white);
        }
      });
      label(letters,6.096,1);
      const [,u,b,,i,,,r]=letters;
      label([i,r,i,"440402424000","0004 0242 4044","","000434433202",u,b],2.916,.652);
      for(const s of sides) {
        m.pane(.643,1.394,"#39495d",s*.323,.896,.842,{trim:5});
        m.box(.051,2.27,.086,navy,s*.031,.184,.89);
        m.box(.043,.452,.065,"#b8915b",s*.127,1.042,.939);
        for(let j=0;j<3;j++) {
          const a=s*(1.079+j*.781);
          m.pane(.665,1.251,"#455468",a,1.047,.843,{trim:5});
          m.box(.69,.076,.17,navy,a,.974,.928);
        }
      }
      m.box(3.11,.19,.59,iron,0,4.104,1.102);
      for(let j=-9;j<=9;j++) {
        m.box(.033,.69,.049,iron,j*.159,3.577,1.343);
        m.blob(.163,.123,.148,"#465924",j*.161,4.308,1.149);
        m.blob(.075,.064,.076,j%3?"#bf3048":white,j*.159,4.371,1.23);
      }
      for(const side of sides) {
        const u=side*2.24;
        m.cyl(.459,.454,.076,14,wood,u,1.098,1.585);
        m.cyl(.072,.069,1.023,7,iron,u,.079,1.585);
        for(const t of sides) {
          const a=u+t*.606;
          m.cyl(.206,.202,.072,10,wood,a,.743,1.638);
          for(const b of sides)for(const c of sides)
            m.beam([a+b*.163,.078,1.638+c*.163],[a+b*.115,.751,1.638+c*.115],.025,iron);
        }
      }
    },y);
    const [dx,dz]=turn(0,1.546,angle);
    W3D.plat(x+dx,z+dz,7.76,1.779,angle,y+.081);
    const [a,b]=turn(0,-2.297,angle);
    W3D.block(x+a,z+b,7.59,6.06,angle);
    for(const side of sides) {
      const [dx,dz]=turn(side*2.24,1.46,angle);
      W3D.block(x+dx,z+dz,1.76,.75,angle);
    }
  }
  function waterfront() {
    dubliner();
    walk([[40670,20064],[40669,20074],[40667,20080.5]]);
    walk([[40684.8,20093],[40699,20092]]);
    walk([[40725,20081],[40747,20081],[40771,20094],[40813,20122],[40855,20159]],true);
    walk([[40860,20159],[40904,20209],[40950,20260],[40975,20294]]);
    walk([[40978,20298],[40993,20316],[41006,20343],[41015,20369],[41017,20392],
      [41009,20416],[40996,20437],[40972,20465]]);
    walk([[40967,20475],[40970,20520],[40973,20539],[40987,20566]]);
    walk([[41000,20598],[41017,20607],[41040,20611],[41054,20608]]);
    walk([[41056,20606],[41069,20581]]);
    walk([[41091,20532],[41102,20516]]);
    // Low bathing club wall and railing around the pool. The red strip
    // faces the open bay. The apron projects beyond the mapped coastline.
    for(const [x,z,w,ry] of [[40998.4,20477.1,32,.026],[41012.2,20485.6,18,-1.608]]) {
      put(x,z,ry,(m,near)=>{
        m.box(w,1.91,4.33,"#bba585",0,-1.24,0,{trim:1});
        m.box(w,.24,4.51,white,0,.638);
        m.box(w*.83,.336,4.41,"#ae4d42",0,.21);
        for(const y of [1.14,1.78]) m.box(w,.058,.058,iron,0,y,-2.11);
        const n=Math.ceil(w/(near?.19:1.2));
        for(let i=0;i<n;i++) m.box(.044,.981,.044,iron,w*(i/n-.5),.846,-2.11);
      },0);
      W3D.plat(x,z,w,4.47,ry,.878);
    }
    for(const [x,z] of [[41051,20637],[41044,20632],[41036,20635],[41029,20635],
      [41025,20644],[41037,20647],[41020,20632],[41016,20646]]) {
      W3D.kit("tree_oak",x,z,{s:1.15+hash2(x,z)*.36,ry:x,solid:false});
    }
    // Bathing ledge underneath the promenade, on the east side of the bay.
    for(let j=0;j<6;j++) {
      const [dx,dz]=turn(6.17*j,0,1.14);
      const x=41071.1+dx,z=20576.3+dz;
      put(x,z,1.14,(m,near)=>{
        m.box(6.18,.78,4.37,"#c0b498",0,-.71,0,{trim:1});
        m.box(6.18,.42,3.92,"#decfb6",0,2.15,.29);
        m.cyl(.203,.188,2.31,9,"#d4cfbd",-3.083,-.051,-1.562);
        m.box(6.18,.132,.38,pale,0,2.559,-1.504);
        m.box(6.18,.062,.054,iron,0,3.631,-1.504);
        m.box(.274,1.06,.31,stone,-3.085,2.63,-1.504);
        if(near) for(let i=-16;i<=16;i++) m.box(.032,.982,.038,iron,.181*i,2.664,-1.504);
        if(near) for(const s of sides) m.beam([s*3.056,1.72,-1.56],[s*1.45,2.27,-1.56],.16,pale);
      },.09);
      W3D.plat(x,z,6.18,4.37,1.14,.16);
      const [a,b]=turn(0,.29,1.14);
      W3D.plat(x+a,z+b,6.18,3.92,1.14,2.66);
    }
    // The pink-paved head of the steps and a pair of lanterns flank the
    // landing opposite the church. The central path stays open.
    for(const s of sides) {
      const [a,b]=turn(3.18*s,0,-1.99);
      put(41082+a,20558+b,-1.99,(m,near)=>twinLamp(m,near,0,0,0));
    }
    for(let j=0;j<5;j++) {
      const depth=4.16-j*.485;
      const [a,b]=turn(0,5.321-j*.2425,-1.99);
      W3D.plat(41106+a,20570+b,24.81,depth,-1.99,2.424+.119*j);
    }
    // Red dive access cage below the Olivier stop. The mast, glass bus
    // shelter, bench and wheelie bins form one short group on the quay.
    put(40974,20292,-.93,(m,near)=>{
      const red="#ad3134";
      for(const s of sides) {
        for(let j=0;j<4;j++) m.box(.057,4.64,.057,red,1.05*s,-2.69,-.39*j);
        m.box(.101,.071,1.27,red,1.05*s,1.89,-.59);
        m.box(.092,.061,1.29,red,1.05*s,.37,-.59);
        m.box(.104,.75,1.28,red,s*1.06,1.93,-.59);
      }
      m.box(2.22,.75,.11,red,0,1.93);
      m.box(2.23,.087,.16,white,0,2.046);
      m.cyl(.033,.021,6.25,6,iron,-.81,.29);
      m.box(1.216,.609,.042,white,-.213,5.76);
      m.box(1.047,.137,.057,blue,-.213,5.994);
      if(near) for(let j=0;j<8;j++) m.box(1.82,.108,.26,red,0,-.41*j,-.167*j);
    });
    W3D.block(40974.46,20291.68,2.12,1.24,-.93);
    put(40984,20306,-.93,(m,near)=>{
      m.box(4.66,.124,1.42,iron,0,2.46);
      for(const s of sides) {
        for(const t of sides) m.box(.084,2.76,.084,iron,s*2.212,-.183,t*.591);
        m.pane(1.19,2.19,"#75909a",s*2.212,.184,0,{ry:s*Math.PI/2,glow:2});
      }
      m.box(3.28,.118,.47,stone,0,.437,-.187);
      for(const s of sides) m.box(.112,.67,.398,iron,s*1.393,-.163,-.187);
      if(near) for(let i=0;i<3;i++) {
        const x=-4.18-i*.611;
        m.box(.477,1.23,.56,i===1?iron:"#395f59",x,-.19,0,{tx:1.09});
        m.box(.564,.106,.62,iron,x,1.04);
        m.box(.338,.289,.061,"#bd4b39",x,.572,.283);
      }
    });
    W3D.block(40984,20306,4.59,.72,-.93);
    // Small swinging moorings in the sheltered water of Spinola.
    for(let j=0;j<30;j++) {
      const x=40698+hash2(j,29)*130,z=20034+hash2(j,32)*54;
      if(malta.distance(x,z)>-6) continue;
      W3D.put(x,z,m=>{
        m.blob(.173,.24,.173,j%3?white:"#467b9c",0,.052,0,{rough:0});
      },null,{y:-.42});
    }
  }
  function beach() {
    // St George's pocket beach. Face the grouped loungers into the bay,
    // retaining a gap along the line of the guide's arrival.
    const ry=2.25;
    const [a,b]=turn(-4.45,-12.54,ry);
    // Lifeguard chair, ladder and a ring buoy on the landward face.
    put(40488+a,19342+b,ry,(m,near)=>{
      const red="#bd3730";
      for(const s of sides) {
        m.beam([s*.59,-.22,-.91],[s*.59,2.02,-.38],.059,white);
        m.beam([s*.59,-.22,.89],[s*.59,2.02,.38],.059,white);
        m.box(.09,1.63,.09,white,s*.59,1.95,-.38);
        m.box(.091,.091,1.11,white,s*.59,2.36,.05);
        m.box(.091,.48,.091,white,s*.59,1.96,.52);
      }
      m.box(1.45,.17,1.32,red,0,1.84);
      m.box(1.16,.63,.12,red,0,1.94,-.37);
      m.box(1.79,.11,1.73,red,0,3.57);
      for(let i=-2;i<=2;i++) m.box(.17,.12,1.74,white,i*.356,3.566);
      if(!near) return;
      for(let j=0;j<5;j++) m.box(1.17,.078,.17,white,0,.32+j*.31,-.78+j*.074);
      const p=i=>[.39*Math.cos(i*TAU/24),2.07+.39*Math.sin(i*TAU/24),-.69];
      for(let j=0;j<24;j++) m.beam(p(j),p(j+1),.096,j%6<2?white:"#ef511f");
    });
    W3D.block(40488+a,19342+b,1.36,1.74,ry,0,groundH(40488+a,19342+b)+3.68);
    W3D.kit("sailboat",40539,19314,{y:-1.2,ry:.96,s:1.1,solid:false});
    W3D.kit("sailboat",40507,19291,{y:-1.2,ry:2.3,s:1.1,solid:false});
    // Beach boundary rope and marker floats follow the offshore contour.
    for(let j=-9;j<=9;j++) {
      const [dx,dz]=turn(j*3.61,22-.055*j*j,ry);
      const x=40488+dx,z=19342+dz;
      if(malta.distance(x,z)<-4) put(x,z,ry,m=>{
        m.blob(.267,.291,.267,j%2?white:"#e4aa38",0,.037,0,{rough:0});
        m.wire([-1.81,.03,.055*j-.0275],[1.81,.03,-.055*j-.0275],.07,"#f9dfad",.027,4);
      },-.42);
    }
    for(const s of sides) for(let row=0;row<2;row++) for(let j=0;j<5;j++) {
      if(row && s<0 && j===0) continue;
      const [dx,dz]=turn((3.28+j*4.02+row*1.63)*s,-6.66-4.11*row+.42*hash2(j,s),ry);
      const x=40488+dx,z=19342+dz;
      if(malta.distance(x,z)<3) continue;
      put(x,z,ry,(m,near)=>{
        m.cyl(.046,.046,2.18,7,white);
        const cloth=(j+row)%2?white:"#457da4";
        m.cyl(1.53,.09,.473,10,cloth,0,1.76);
        m.cyl(1.558,1.53,.166,10,cloth,0,1.594);
        if(near) for(let i=0;i<10;i++) {
          const a=TAU*i/10;
          m.beam([0,2.19,0],[1.62*Math.cos(a),1.72,1.62*Math.sin(a)],.019,"#cec2ac");
        }
        for(const a of sides) {
          m.box(.73,.088,1.94,white,a*.762,.284,.72);
          m.box(.652,.06,1.51,blue,a*.762,.354,.894);
          if(near && hash2(j+row,a)>.4) {
            m.floor(.53,1.11,a<0?"#f3bf68":"#569fa6",a*.762,.418,.931);
            for(let k=0;k<3;k++) m.floor(.54,.041,white,a*.762,.42,1.19+.086*k);
          }
          for(const u of sides) {
            m.box(.061,.51,1.41,white,a*.762+u*.322,-.17,.67);
            m.beam([a*.762+u*.332,.39,.15],[a*.762+u*.332,.78,-.414],.033,white);
          }
          if(near) for(let i=0;i<6;i++) m.box(.642,.084,.11,blue,a*.762,.398+i*.07,.144-i*.101);
        }
      });
    }
    put(41025,20601,.22,(m,near)=>{
      for(const s of sides) for(let i=0;i<4;i++) {
        const u=s*(6.17+3.54*i);
        m.box(3.5,.161,.68,pale,u,.49,-2.6,{trim:3});
        for(const t of sides) m.box(.26,1.15,.52,stone,u+t*1.3,-.66,-2.6);
        if(near) {
          m.box(3.5,.069,.069,iron,u,1.14,-3.06);
          for(let j=0;j<10;j++) m.box(.04,1.36,.04,iron,u+j*.35-1.59,-.22,-3.06);
        }
      }
    });
  }
  function build() {
    forts();point();mercury();portomaso();pace();spinola();beach();waterfront();
  }
  return {build,prepare,draw,level,roof};
})();
