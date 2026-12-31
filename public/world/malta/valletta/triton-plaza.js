// The basins of the Triton Fountain, in metres from its middle. The square around it is in triton-square.js. The exposed
// shell follows the De Feo restoration photographs. The 32 radial slabs
// and outlets align with the jet angles in valletta-sights.
"use strict";
const tritonPlaza=(()=>{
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
    // One sector runs from the middle of a water outlet to the centre of
    // the adjacent leaf. A tongue lies in a U-shaped channel under each
    // nozzle. The leaf is a tall dome with a rolled lip that dips in two
    // scallops, a hollow field and a stem that flares towards the foot.
    const columns=near?13:6, half=.835, wide=.62, spring=1.98, rise=.48;
    const rows=near?[1.015,1.1,1.17,1.24,1.36,1.55,1.75,1.92,2.03,2.11,2.16,2.21,2.26,2.31,2.36,2.41,2.45,2.49,2.55,2.64,2.794]
      :[1.015,1.25,1.8,2.12,2.24,2.36,2.48,2.794];
    surface(m,64*columns,rows.length,(i,a,s,c)=>{
      const u=1-Math.abs(i%(2*columns)-columns)/columns, x=half*u, dx=half-x;
      const slab=.953+.047*hash2(Math.floor(i/(2*columns)),325);
      for(const y of rows) {
        const e=1-Math.hypot(dx/wide,Math.max(0,y-spring)/rise), leaf=smooth(-.03,.05,e);
        const lipY=2.31-.15*(1-smooth(0,.27,dx))+.07*smooth(.3,.5,dx);
        const lip=leaf*smooth(lipY-.035,lipY+.03,y);
        const hollow=leaf*(1-lip)*smooth(.03,.34,e)*smooth(1.12,1.95,y);
        const w=.03+.19*Math.pow(1-smooth(1,1.95,y),1.6);
        const stem=(1-smooth(w-.035,w,dx))*(1-lip), crease=(1-smooth(.01,.05,Math.abs(dx-w)))*(1-lip);
        // Under the channel the wall is whole again.
        const d=Math.hypot(x,Math.max(0,1.36-y)), channel=(1-smooth(.17,.21,d))*(1-smooth(2.38,2.5,y));
        const tongue=channel*(1-smooth(.09,.15,d))*(1-smooth(2.27,2.36,y));
        const wall=.2*(1-smooth(2.02,2.62,y));
        const face=.215+.17*lip*Math.sqrt(Math.max(.1,Math.min(1,e*3.4)))-.125*hollow+.075*stem*(1-.4*hollow)-.035*crease;
        const solid=Math.max(leaf,y<1.98?1-smooth(.2,.24,d)<.5?1:0:0);
        const depth=(wall+(face-wall)*solid)*(1-channel)+channel*(.07+.1*tongue);
        const under=(1-lip)*leaf*smooth(lipY-.24,lipY-.03,y);
        const shade=slab*(1-.17*hollow-.3*crease-.22*under-.36*(channel-tongue)-.1*tongue-.2*(1-solid)*(1-channel))
          *(y<1.05||y>2.7?.78:1)*(.992+.029*hash2(i,y*90));
        const r=8.306+Math.max(0,depth)*(y>2.75?0:1);
        m.v(s*r,y,c*r,Math.min(254,251*shade),218*shade,177*shade,25);
      }
    });
    if(!near)return;
    // One continuous moulding follows the channel and the dome of the leaf.
    const path=[];
    for(let i=0;i<=8;i++) {
      const a=i*Math.PI/8;
      path.push([-.2*Math.cos(a),1.36-.2*Math.sin(a),8.535]);
    }
    path.push([.205,1.7,8.535],[.213,1.96,8.54]);
    for(let i=1;i<=6;i++) {
      const a=i*Math.PI/12;
      path.push([i===6?TAU*8.522/64:half-wide*Math.cos(a),spring+rise*Math.sin(a),8.545+.12*Math.sin(a)]);
    }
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
  }
  return {basins};
})();
