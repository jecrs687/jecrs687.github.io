// Pjazza Tritoni. Profiles in metres relative to the square. The exposed
// shell follows the De Feo restoration photographs. The 32 radial slabs
// and outlets align with the jet angles in valletta-sights.
"use strict";
const tritonPlaza=(()=>{
  const cx=42316.3,cz=22686.4;
  const shelters=[[-13,38,-.071],[.31,38.97,-.071],[12.62,39.83,-.071],[-37,-9.2,1.5],[-38,4.08,1.5]];
  function paving(g,x,z) {
    if(Math.abs(x-cx)>275||Math.abs(z-cz)>275)return;
    g.save();
    g.translate(cx,cz);
    // The square is pedestrianised as far as the rows of kiosks.
    g.beginPath();
    for(const [u,v] of [[-38,-38],[46,-35],[66,29],[39,34],[-23,29],[-36,16]])
      g.lineTo(u,v);
    g.closePath();g.fillStyle="#ff0080";g.fill();
    g.clip();
    // Wider stripes run across the space between the gate and the mall.
    g.rotate(-.655);
    g.fillStyle="#ff0d80";
    for(let i=-6;i<=8;i++)g.fillRect(7.4*i,-72,.66,144);
    g.restore();
  }

  // Each column of vertices runs continuously up a section, including
  // hollows, undercuts and the back of the rim. Share adjacent columns.
  function surface(m,n,rows,column) {
    const start=m.n;
    m.room(n*rows,n*(rows-1)*6);
    for(let i=0;i<n;i++) {
      const a=i*TAU/n;
      column(i,a,Math.sin(a),Math.cos(a));
      const p=start+i*rows,q=start+(i+1)%n*rows;
      for(let j=0;j<rows-1;j++) {
        m.t(p+j,q+j,p+j+1);
        m.t(p+j+1,q+j,q+j+1);
      }
    }
  }
  function relief(m,near) {
    // From the middle of a water outlet to the centre of the adjacent
    // shell. The narrow channel turns underneath the nozzle in a U.
    // The paired petals curl out towards the viewer and overhang below
    // the cornice. Taper the central crease as it approaches the crown.
    const columns=near?12:5;
    const rows=near?[
      [1.015,0,.67],[1.099,.77,.83],[1.152,.98,.98],[1.206,1,1],
      [1.282,1,1],[1.399,1,1],[1.84,1,.99],[2.126,.94,.99],
      [2.214,.92,.96],[2.263,.95,.98],[2.313,1,1],[2.368,.93,1],
      [2.41,.47,.96],[2.477,0,.84],[2.794,0,.72]
    ]:[[1.015,0,.68],[1.265,.98,.94],[1.97,1,1],[2.364,.88,.97],[2.48,0,.81],[2.794,0,.68]];
    surface(m,64*columns,rows.length,(i,a,s,c)=>{
      const u=1-Math.abs(i%(2*columns)-columns)/columns;
      const nozzle=1-smooth(.06,.18,u),petal=smooth(.19,.79,u);
      const fold=smooth(.822,1,u),slab=.953+.047*hash2(Math.floor(i/(2*columns)),325);
      for(const [y,bulge,ao] of rows) {
        const foot=1-smooth(1.16,1.85,y),tip=smooth(2.067,2.384,y);
        // Use the distance to a rounded rectangle for the double groove
        // curving under each outlet. Its bottom lies above the waterline.
        const d=Math.hypot(.833*u,Math.max(0,1.324-y));
        const groove=(1-smooth(.012,.065,Math.abs(d-.142)))*(1-tip*.71);
        const ridge=(1-smooth(.007,.059,Math.abs(d-.208)))*(1-tip*.84);
        const crease=fold*(1-smooth(1.639,2.28,y));
        const bead=smooth(2.145,2.313,y)*(1-smooth(2.315,2.418,y));
        const crown=smooth(2.252,2.32,y)*(1-smooth(2.313,2.481,y));
        const lift=(.184*petal+.049*nozzle)*tip*(1-smooth(2.48,2.79,y));
        const depth=bulge*(.208+.056*petal-.043*groove+.021*ridge-.117*crease
          +crown*(.065+.126*petal)+.063*foot*(1-nozzle));
        const r=8.306+depth;
        const h=y+lift-.089*fold*bead+.042*fold*foot;
        const shade=slab*ao*(1-.481*groove-.326*crease+.034*ridge)
          *(.992+.029*hash2(i,y*90));
        m.v(s*r,h,c*r,Math.min(254,251*shade),218*shade,177*shade,25);
      }
    });
    if(!near)return;
    // Curl the narrow moulding back up both sides of the channel. The
    // trough casts a deep contact shadow beneath the two cusp returns.
    const path=[];
    for(let i=0;i<=8;i++) {
      const a=i*Math.PI/8;
      path.push([-.175*Math.cos(a),1.348-.174*Math.sin(a),8.539]);
    }
    path.push([.17,1.83,8.53],[.186,2.118,8.521],[.201,2.253,8.52],
      [.257,2.331,8.561],[.315,2.397,8.607],[.427,2.452,8.684],
      [.526,2.47,8.732],[.626,2.451,8.755],[.731,2.422,8.766],
      [TAU*8.522/64,2.406,8.776]);
    const span=TAU*8.522/32;
    for(let i=path.length-2;i>8;i--) {
      const [u,y,r]=path[i];
      path.push([span-u,y,r]);
    }
    const edge=[[-.057,-.05,.49],[-.028,.018,.92],[.014,.032,1],[.047,-.052,.57]];
    const count=path.length;
    surface(m,count*32,edge.length,i=>{
      const j=i%count,[u,y,r]=path[j];
      const [x0,y0]=path[(j+count-1)%count],[x1,y1]=path[(j+1)%count];
      const dx=x1-x0+(j===0||j===count-1?span:0),dy=y1-y0,len=Math.hypot(dx,dy);
      for(const [t,d,f] of edge) {
        const a=TAU*Math.floor(i/count)/32+(u-t*dy/len)/8.522;
        m.v((r+d)*Math.sin(a),y+t*dx/len,(r+d)*Math.cos(a),244*f,218*f,172*f,25);
      }
    });
  }

  function basins(m,near) {
    const n=near?192:64;
    const profile=(path,tag=24,count=n)=>{
      const rows=path.map(([r,y,col])=>[r,y,...rgbOf(col)]);
      surface(m,count,rows.length,(i,a,s,c)=>{
        const tint=(tag===4?1:.955+.055*hash2(Math.floor(i*32/count),22));
        for(const [r,y,red,green,blue] of rows)
          m.v(s*r,y,c*r,red*tint,green*tint,blue*tint,tag);
      });
    };
    const stone="#c3b6a8",trav="#b6a79a",cream="#eedcc2",joint="#998168";
    // The paired mosaic waves run along the single broad terrace below
    // the projecting seat. Two shallow nosings lead off the square.
    profile([[19.32,-.093,joint],[19.32,.021,trav],[18.89,.023,stone],
      [18.89,.113,trav],[18.854,.142,cream],[18.56,.142,stone],
      [18.56,.244,trav],[18.53,.266,cream],[18.38,.266,stone],
      [16.63,.266,trav],[16.414,.266,joint]]);
    profile([[16.414,.264,"#c1b6ad"],[16.414,.292,"#faf7f3"],[16.414,.557,"#f9f6f1"],
      [16.414,.598,"#cdbfb3"],[16.414,.608,"#948370"]],27);
    profile([[16.414,.608,joint],[16.638,.608,trav],[16.638,.779,"#b3a69c"],
      [16.603,.806,"#aa9e99"],[15.097,.806,"#988c89"],[15.067,.782,cream],[15.067,.704,"#dbdacf"],[15.157,.688,"#766b5d"],[15.157,.42,"#718c8d"]],26);
    if(near) {
      for(const [radius,col] of [[17.376,"#976f59"],[17.658,"#858889"]]) {
        surface(m,512,2,(i,a,s,c)=>{
          const t=radius+.153*Math.sin(32*a);
          for(const r of [t+.037,t-.037])m.v(r*s,.272,r*c,...rgbOf(col),24);
        });
      }
    }
    profile([[15.261,.616,"#9dd7d7"],[14.82,.616,"#97d9dd"],
      [11.333,.616,"#7cc4c9"],[10.197,.616,"#5a9093"]],4);
    // Dark mineral buildup at the lower waterline. Broken, narrow bands
    // of different heights keep the stains from reading as block courses.
    if(near) {
      const levels=[.49,.546,.568,.583,.603,.619,.637,.682,.799,.928,1.037];
      surface(m,256,levels.length,(i,a,s,c)=>{
        const damp=.29+.67*hash2(Math.floor(i/8),701);
        for(const [j,y] of levels.entries()) {
          const opacity=(j===0||j===10)?.07:j===3||j===6?.249:.41+.39*hash2(i,j);
          const fade=1-damp*opacity*.53;
          m.v(10.461*s,y+.018*(hash2(i,j)-.5),10.461*c,226*fade,211*fade,189*fade,24);
        }
      });
    } else profile([[10.46,.49,joint],[10.46,1.03,trav]]);
    profile([[10.464,1.018,cream],[10.464,1.153,trav],[10.442,1.173,cream],
      [10.081,1.173,stone],[10.051,1.151,trav],[10.051,.985,joint]]);
    profile([[10.067,1.032,"#80b4b1"],[9.44,1.032,"#75a3a0"],[8.302,1.032,"#566d67"]],4);
    relief(m,near);
    // A squared-off, cantilevered travertine slab with a slightly rolled
    // edge and a smaller wet ledge inside the annulus.
    profile([[8.284,2.749,"#73614e"],[8.918,2.739,"#91785f"],[8.941,2.756,trav],
      [8.941,3.041,stone],[8.918,3.071,cream],[8.079,3.071,stone],
      [8.036,3.121,trav],[8.036,3.221,stone],[8.009,3.238,cream],[7.912,3.233,stone],
      [7.905,3.158,joint]]);
    profile([[7.917,3.205,"#7bbfc0"],[6.314,3.205,"#78c3c3"],[4.149,3.205,"#639a9a"]],4);
    profile([[4.17,3.16,trav],[4.17,3.427,stone],[4.126,3.486,cream],
      [3.135,3.486,stone],[3.075,3.51,cream],[2.783,3.51,trav],[2.76,3.443,joint]]);
    profile([[2.786,3.49,"#93bbbb"],[1.322,3.49,"#7f9e93"]],4,96);
    m.cyl(1.35,.75,.45,64,"#607e6d",0,3.48);
    if(!near)return;
    for(let i=0;i<32;i++) {
      const a=i*TAU/32,s=Math.sin(a),c=Math.cos(a);
      const block=(r,y,w,h,d,col)=>m.box(w,h,d,col,s*r,y,c*r,{ry:a});
      block(17.513,.264,.013,.009,2.056,joint);
      block(15.858,.801,.013,.012,1.478,joint);
      block(16.634,.617,.013,.164,.011,joint);
      block(16.413,.278,.012,.314,.011,"#cbc9c0");
      block(10.26,1.161,.012,.018,.362,joint);
      block(10.458,.52,.014,.637,.016,trav);
      block(8.938,2.754,.017,.289,.013,joint);
      block(8.503,3.064,.014,.015,.819,joint);
      block(3.619,3.478,.012,.014,.969,joint);
      // Inset dark socket underneath the cornice, bronze nozzle and the
      // brass foot of its partner near the perimeter of the main pool.
      block(8.44,2.483,.088,.195,.269,"#927d61");
      block(8.594,2.486,.078,.067,.089,"#534938");
      m.cyl(.068,.061,.029,8,"#aa9c81",14.89*s,.611,14.89*c);
      m.cyl(.046,.033,.106,7,"#817869",14.89*s,.613,14.89*c);
    }
    square(m);
  }
  function square(m) {
    // Surveyed rows of trees flank the two bus terminal approaches. Use
    // the shared canopy pass so their leaves give way to distant geometry.
    const trees=[[-23,-36],[-24,-29],[-25,-21],[-25,-14],[-25,-7],[-26,-1],[-26,8],
      [-16,25],[-10,25],[-3,26],[5,27],[11,27],[18,28],[25,29],[33,30],
      [30,14],[31,19],[33,24],[-34,-24],[-34,-17],[-35,-10],[-35,-3],[-36,4],[-36,13],[-28,12],
      [-24,31],[-17,32],[-10,33],[-4,33],[32,36],[-31,-35],[-17,-28]];
    const old=[m.x+m.ox,m.y,m.z+m.oz,m.ry];
    m.at(0,0,0,0);
    for(const [u,v] of trees) {
      const x=cx+u,z=cz+v,y=groundH(x,z);
      maltaCanopy.tree(m,x,y,z,x*77+z,5.31+1.674*hash2(u,v),"broad");
      m.box(1.72,.247,1.72,"#bdb09b",x,y-.186,z,{ry:-.06});
      m.floor(1.525,1.525,"#565044",x,y+.069,z,{ry:-.06});
    }
    for(const [u,v] of [[-34,-31],[-32,19],[-14,28],[26,33],[33,-27],[35,19]]) {
      const x=cx+u,z=cz+v,y=groundH(x,z);
      m.cyl(.111,.062,9.64,7,"#727675",x,y-.23,z);
      for(let i=0;i<3;i++) {
        const a=i*TAU/3;
        const p=(r,h)=>[x+r*Math.sin(a),y+h,z+r*Math.cos(a)];
        m.beam(p(0,8.38),p(.408,8.7),.048,"#615f5a");
        m.box(.405,.303,.284,"#706c65",...p(.457,8.61),{ry:a});
        m.pane(.367,.211,"#e7e4d6",...p(.611,8.65),{ry:a,glow:NIGHT});
      }
    }
    // Short rails and bins break up the edges of the forecourt. Keep the
    // central walking routes and the two bus approaches clear.
    for(const s of [-1,1]) {
      for(const side of [-1,1]) {
        const [dx,dz]=turn(29.6*s,-12+side*4.7,-.946);
        const x=cx+dx,z=cz+dz;
        m.at(x,groundH(x,z),z,-.946);
        m.cyl(.32,.364,1.02,10,"#43403b",0,0,0);
        m.cyl(.388,.34,.094,10,"#58524a",0,1.02,0);
        m.box(.34,.152,.063,"#252528",0,.799,.337);
        for(let j=0;j<4;j++) {
          m.cyl(.067,.067,1.03,7,"#515049",side*(j+1)*1.47,0,.11);
          m.cyl(.091,.091,.064,7,"#a5987d",side*(j+1)*1.47,.965,.11);
        }
        for(const y of [.51,.91])m.beam([side*1.47,y,.11],[side*5.88,y,.11],.049,"#58534e");
      }
    }
    m.at(...old);
  }
  // Bus bays sit beyond the line of kiosks at the southern approach.
  // Narrow glass windbreaks and cantilever roof leave the footway open.
  function shelter(m) {
    m.box(8.44,.155,2.91,"#e3e5e2",0,2.743,0);
    m.box(8.46,.137,2.94,"#52605e",0,2.618,0);
    for(let j=-1;j<=1;j++) {
      m.box(.114,3.1,.16,"#565d5a",j*3.422,-.361,.942);
      m.beam([3.422*j,1.988,.942],[3.422*j,2.669,-.968],.073,"#656960");
      if(j===1)continue;
      for(const s of [-1,1])m.pane(3.268,2.188,"#798e91",j*3.422+1.71,.366,.942+s*.019,{ry:s<0?Math.PI:0,trim:5});
      m.box(2.88,.095,.517,"#a49b87",j*3.422+1.71,.469,.41);
    }
  }
  // Two buses standing in the terminal. Specify each axle height from
  // the local road so tyres meet the slope below the long wheelbase.
  function bus(m,near) {
    const green="#8ac23d",glass="#293641",white="#eeede5",black="#25292d";
    m.box(10.67,.574,2.436,green,0,.397,0,{tx:1.01,tz:1.015,glow:1});
    m.box(10.776,1.91,2.47,glass,0,.964,0,{tx:.979,tz:.99});
    m.box(10.602,.208,2.47,white,0,2.857,0,{tx:.986,tz:.93});
    m.box(4.82,.234,2.18,"#cccdc6",1.74,3.045,0,{tx:.937,tz:.92});
    m.box(.136,.582,2.43,white,-5.329,.428,0);
    for(const s of [-1,1]) {
      m.box(10.786,.171,.058,white,0,.967,1.228*s);
      for(let j=0;j<7;j++) {
        const u=-4.389+j*1.448;
        m.pane(1.379,1.348,"#384752",u,1.346,s*1.243,{ry:s<0?Math.PI:0,trim:5});
      }
      for(const u of [-3.11,3.11]) {
        const [x,z]=turn(u,s*1.106,m.ry);
        const y=groundH(m.x+m.ox+x,m.z+m.oz+z)-m.y;
        const circle=(r,d,col)=>{
          const steps=near?16:8;
          m.room(steps+1,steps*3);
          const p=m.v(u,y+.489,s*d,...rgbOf(col));
          for(let i=0;i<steps;i++) {
            const a=TAU*i/steps;
            m.v(u+r*Math.cos(a),y+.489+s*r*Math.sin(a),s*d,...rgbOf(col));
            m.t(p,p+1+i,p+1+(i+1)%steps);
          }
        };
        m.box(.901,.442,.347,black,u,y+.033,s*1.056);
        circle(.49,1.261,black);
        if(near){circle(.302,1.265,"#a9a8a1");circle(.139,1.272,"#625e58");}
      }
      m.box(.054,.146,.32,"#ede9de",-5.412,.704,s*.92,{glow:NIGHT});
      if(!near)continue;
      m.box(.115,.57,.089,white,-5.032,2.054,s*1.372);
      m.box(.103,.065,.351,black,-5.03,2.623,s*1.295);
      m.box(.104,.433,.159,"#a7312e",5.321,.782,s*1.123);
      if(s===1)for(const u of [-4.476,.716]) {
        m.box(1.293,2.298,.053,"#161b1c",u,.387,1.265);
        for(const b of [-1,1])m.pane(.558,2.019,glass,u+b*.314,.593,1.31,{trim:5});
      }
    }
    if(!near)return;
    m.pane(2.265,1.358,"#3d515b",-5.393,1.034,0,{ry:-Math.PI/2,trim:5});
    m.box(.112,.322,2.219,"#161a1b",-5.339,2.421,0);
    m.box(.075,.135,.533,"#e6e3c8",-5.401,.497,0);
    for(let i=0;i<19;i++)m.box(.021,.052+.068*hash2(i,47),.059,"#c5923f",-5.399,2.52,-.77+i*.086,{glow:NIGHT});
  }
  function props() {
    for(const [u,v,ry] of [[11.85,43.52,.015],[-41.43,-8.72,1.515]]) {
      const x=cx+u,z=cz+v;
      W3D.put(x,z,m=>bus(m,true),m=>bus(m,false),{ry});
      const y=groundH(x,z);
      W3D.block(x,z,10.79,2.48,ry,y-.49,y+3.22);
    }
    for(const [u,v,ry] of shelters) {
      const [a,b]=turn(0,.751,ry),x=cx+u+a,z=cz+v+b;
      const y=groundH(cx+u,cz+v);
      W3D.put(cx+u,cz+v,shelter,shelter,{ry,y});
      W3D.block(x,z,6.944,.879,ry,y-.32,y+2.81);
    }
    for(const [u,v] of [[-34,23],[-30,29],[-25,36]]) {
      const x=cx+u,z=cz+v,y=groundH(x,z);
      W3D.put(x,z,m=>{
        m.cyl(.36,.274,3.35,9,"#685241",0,-.24);
        maltaRoads.palm(m,0,3.04,0,u);
      },null,{y});
      W3D.round(x,z,.312,7);
    }
  }
  return {basins,paving,props,bus};
})();
