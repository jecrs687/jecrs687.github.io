// Valletta. Coordinates are metres east and south, rotations about local Y.
// Reference photographs, measured outlines and approximations in docs/MALTA-VALLETTA.md.
"use strict";
const vallettaSights=(()=>{
  const stone="#daba8a", light="#efdab4", shade="#b99b73", iron="#363838", both=[-1,1];
  const gate=[42394.1,22626.1,-.946], palace=[42945,22214.1,-2.472];
  const terrace=[42681.5,22790.3,1.091];
  // Measured heights: the street at City Gate, the arches of Upper Barrakka, the Saluting Battery below them
  const STREET=48, GARDEN=54, BATTERY=47;
  // Half the length of the wall between the two bastions, on both sides of the gate
  const CURTAIN=62.4;
  function point([x,z,ry],u,v) {
    const [dx,dz]=turn(u,v,ry);
    return [x+dx,z+dz];
  }
  function level(x,z,h) {
    h=vallettaWalls.cut(x,z,vallettaGround.level(x,z,h));
    // The survey is rounded to whole metres. Triton Fountain stands level.
    const d=Math.hypot(x-42316.3,z-22686.4);
    if(d<40) return lerp(46,h,smooth(24,40,d));
    if(Math.abs(x-gate[0])<64 && Math.abs(z-gate[1])<64) {
      // The bridge carries the street over the ditch, and both its ends meet the paving without a step.
      const [u,v]=turn(x-gate[0],z-gate[1],-gate[2]), wide=5.4+9*smooth(38,42,v);
      return lerp(stairGround(u,v,h),STREET,(1-smooth(wide,wide+.4+3*smooth(38,42,v),Math.abs(u)))*smooth(-16,-4,v)*(1-smooth(40,56,v)));
    }
    if(Math.abs(x-42661)<94 && Math.abs(z-22770)<90) {
      const [u,v]=turn(x-terrace[0],z-terrace[1],-terrace[2]);
      // Both drops fall inside a retaining wall. Platforms carry the lookout
      // and the battery out to the edges of the coarse grid.
      const height=lerp(lerp(GARDEN,BATTERY,smooth(4.2,4.6,v)),Math.min(h,BATTERY-18),smooth(19.6,20,v));
      return lerp(height,h,smooth(0,14,Math.max(Math.abs(u)-31,v-23,-v-47)));
    }
    if(x>43098 && x<43206 && z>22420 && z<22518) {
      // Lower Barrakka stands on a bastion. The harbour road keeps its own
      // level at the foot, and the drop falls inside the wall.
      const out=(43184-x)*.518+(22435-z)*.855;
      return lerp(h,12,smooth(1.6,3.4,bastionInset(x,z))*(1-smooth(0,11,out)));
    }
    if(Math.abs(x-42945)<34 && Math.abs(z-22214)<34) {
      const [u,v]=turn(x-42945,z-22214,-palace[2]);
      return lerp(35+.092*u,h,smooth(0,10,Math.max(Math.abs(u)-15,v-6,-v-5)));
    }
    return h;
  }
  // The Granaries in front of Fort St Elmo. A slightly tilted paved square
  // above the road, held by a wall on its south and east sides.
  const granary=[[43186,22071],[43199.1,22082.4],[43216.3,22094.3],[43234.2,22107.4],[43255.6,22127.1]];
  const granaryTop=(x,z)=>14.1-.065*(x-43226)-.012*(z-22060);
  function granaryInset(x,z) {
    let i=1;
    while(i<granary.length-1 && x>granary[i][0]) i++;
    const [a,b]=granary[i-1],[c,d]=granary[i],k=(d-b)/(c-a);
    const south=(b+(x-a)*k-z)/Math.hypot(1,k);
    return Math.min(south,z<22089?43268-x:z<22105.6?43263.6-x:(43263.4-x-.363*(z-22105.6))*.94);
  }
  const bastion=[[43113,22483],[43121,22509],[43198,22495],[43199.2,22491],[43184.6,22435]];
  // Distance inside the south, east and west sides. The outline is convex.
  function bastionInset(x,z) {
    let d=99;
    for(let i=1;i<bastion.length;i++) {
      const [a,b]=bastion[i-1],[c,e]=bastion[i];
      d=Math.min(d,((x-a)*(e-b)-(z-b)*(c-a))/Math.hypot(c-a,e-b));
    }
    return d;
  }
  function granaryLevel(x,z,h) {
    if(x<43186||x>43270||z<22014||z>22130) return h;
    // The drop to the road falls under the paved strip along the wall.
    const t=smooth(1.6,3.4,granaryInset(x,z))*(1-smooth(0,18,43206-x))*(1-smooth(0,12,22030-z));
    return lerp(h,granaryTop(x,z),t);
  }
  function paving(g,x,z) {
    if(Math.abs(x-43225)<240 && Math.abs(z-22080)<240) {
      g.fillStyle="#ff0080";g.beginPath();
      for(const [a,b] of [[43190,22048],[43257,22048],[43259,22072],[43263,22074],[43263.4,22105.6],...granary.slice(1).reverse()]) g.lineTo(a,b);
      g.fill();
    }
    if(Math.abs(x-42755)<275 && Math.abs(z-22280)<255){
      // Keep the terrace paving continuous up to the recessed restaurant
      // fronts where the lane's centre line bends between two blocks.
      g.save();g.translate(strait[0],strait[1]);g.rotate(-strait[2]);
      g.fillStyle="#ff0080";g.fillRect(-9,-1.15,55,4.42);
      g.fillRect(43,-.35,92,5.1);g.fillRect(133,-1.27,44,4.69);
      g.restore();
    }
    if(Math.abs(x-43145)<240 && Math.abs(z-22481)<240) {
      g.save();g.translate(43133.5,22485.9);g.rotate(-.309);
      g.fillStyle="#ff0080";g.fillRect(-13,-7.9,41,15.8);g.restore();
    }
    if(Math.abs(x-42680)<250 && Math.abs(z-22790)<250) {
      g.save();g.translate(terrace[0],terrace[1]);g.rotate(-terrace[2]);
      g.fillStyle="#ff0080";g.fillRect(-32,-23,64,30);g.fillRect(-32,16,64,7);g.restore();
    }
    if(Math.abs(x-42350)>350 || Math.abs(z-22650)>340) return;
    tritonSquare.paving(g,x,z);
    g.save();g.fillStyle="#ff0080";
    g.translate(gate[0],gate[1]);g.rotate(-gate[2]);
    g.fillRect(-17,-110,34,111);g.fillRect(-5,-2,10,45);g.fillRect(-95,-19,90,12);g.fillRect(5,-26,91,18);g.restore();
  }

  // A tapered sculptural sweep. Transport the cross section along the path
  // so even the curled fins and flexed wrists keep a continuous silhouette.
  function sweep(m,rows,c,n=9,tag=0,bronzeYaw) {
    const path=rows.map(([x,y,z])=>new THREE.Vector3(x,y,z)), rgb=rgbOf(c);
    const bronze=bronzeYaw!==undefined, axis=bronzeYaw||0;
    const tangent=new THREE.Vector3(),u=new THREE.Vector3(Math.cos(axis),0,-Math.sin(axis)),v=new THREE.Vector3();
    let prev=0,tip=false;
    m.room(n*rows.length,6*n*(rows.length-1));
    for(let j=0;j<rows.length;j++) {
      const [x,y,z,r,b=r,shade=1]=rows[j], k=m.n,point=bronze&&r===0;
      tangent.subVectors(path[Math.min(j+1,path.length-1)],path[Math.max(0,j-1)]).normalize();
      if(Math.abs(u.dot(tangent))>.999) {
        if(Math.abs(tangent.z)>.95) u.set(1,0,0);
        else u.set(0,0,1);
      }
      v.crossVectors(tangent,u).normalize();u.crossVectors(v,tangent);
      for(let i=0;i<(point?1:n);i++) {
        const angle=TAU*i/n, s=r*Math.cos(angle),t=b*Math.sin(angle);
        const X=x+s*u.x+t*v.x,Y=y+s*u.y+t*v.y,Z=z+s*u.z+t*v.z;
        if(bronze) {
          // Weathering in sculpture space continues across the cast pieces.
          // Shallow warm flecks break through the blue-green oxide.
          const wave=Math.sin(8*X+3*Y+Math.sin(11*Z))*Math.sin(9*Z-4*Y);
          const wear=Math.max(0,wave+.24*Math.sin(33*X+29*Y+21*Z));
          const a=shade*(.98+.079*wave+.048*Math.sin(17*Y-19*X+11*Z));
          m.v(X,Y,Z,rgb[0]*a+31*wear,rgb[1]*a+7*wear,rgb[2]*a-10*wear,tag);
        } else {
          const a=.96+.039*Math.sin(i*3+j*2+x*7);
          m.v(X,Y,Z,rgb[0]*a,rgb[1]*a,rgb[2]*a,tag);
        }
      }
      // Shared poles give the lit sculpture a single normal at each tip.
      if(j) for(let i=0;i<n;i++) {
        const l=(i+1)%n;
        if(!tip) m.t(prev+i,prev+l,point?k:k+i);
        if(!point) m.t(k+i,tip?prev:prev+l,k+l);
      }
      prev=k;tip=point;
    }
  }
  function triton(m,near,i) {
    const bronze="#789583", edge="#89a692", recess="#567368", hair="#516c60";
    const a=i*TAU/3+1.32;
    const hip=[4.54,4.28,4.35][i],neck=[5.97,5.84,5.88][i],lift=neck-5.91;
    // Transport the section in the sculptor's frame, then turn the whole
    // piece. Rotating only the centreline makes two chests appear edge-on.
    const cast=(rows,col=bronze,n=10,yaw=0)=>sweep(m,rows.map(([x,y,z,...rest])=>{
      // Sit out at the edge of the plinth, arch inward to take the load.
      // Follow the dish's radial rise at the heel of the palm and fingers.
      const outward=.24+.66*Math.min(1,Math.max(0,(6.59-y)/2.26));
      const rise=.187*(Math.hypot(x,z+outward)-Math.hypot(x,z));
      const [u,v]=turn(x,z+outward,a);
      return [u,y+rise*Math.max(0,Math.min(1,(y-6.2)/.36)),v,...rest];
    }),col,near?n:Math.min(n,7),0,a+yaw);
    // A kneeling Triton between two seated figures. The ribcage leans
    // against the cant of the hips and the weight falls on the raised arm.
    cast([[.28,hip-.42,1.21,.21,.19,.76],[.24,hip-.21,1.28,.457,.38],
      [.19,hip,1.33,.482,.388],[.125,hip+.22,1.36,.414,.321,.93],
      [.062,hip+.38,1.39,.388,.304],[-.012,5.1+lift,1.416,.424,.327],
      [-.072,5.29+lift,1.456,.491,.358],[-.108,5.42+lift,1.477,.544,.351,.87],
      [-.146,5.54+lift,1.49,.594,.379],[-.164,5.67+lift,1.495,.601,.341],
      [-.17,5.76+lift,1.496,.535,.262],[-.186,neck-.064,1.494,.326,.209],
      [-.194,neck,1.49,.203,.178,.83],[-.198,neck+.2,1.467,.182,.163,.74]],bronze,20);
    // A long, nearly horizontal upper arm and a bent, flared forearm.
    const elbow=[5.96,5.81,5.89][i],ex=[-1.22,-1.1,-1.235][i];
    cast([[-.425,5.648+lift,1.466,.147],[-.595,5.73+lift,1.467,.223],
      [-.731,5.762+lift,1.47,.209],[-.88,5.78+lift,1.489,.168],
      [-1.006,elbow-.065,1.475,.143],[ex+.045,elbow,1.454,.126],
      [ex,elbow+.113,1.439,.144],[ex+.014,elbow+.209,1.408,.153],
      [-1.151,6.333,1.349,.121],[-1.153,6.456,1.307,.097],
      [-1.152,6.58,1.271,.086],[-1.146,6.636,1.229,.135,.072],
      [-1.123,6.673,1.144,.154,.061],[-1.109,6.674,1.069,.122,.046]],bronze,13);
    const reach=[.04,-.31,.21][i],arm=(x,y,z,r,b)=>[x,y+lift+reach*Math.max(0,x-.48),z,r,b];
    cast([arm(.185,5.664,1.489,.134),arm(.366,5.615,1.526,.219),
      arm(.487,5.526,1.55,.204),arm(.607,5.366,1.588,.165),
      arm(.73,5.215,1.641,.176),arm(.853,5.072,1.681,.13),
      arm(.91,5.003,1.726,.114),arm(1.02,4.94,1.811,.146),
      arm(1.127,4.871,1.901,.139),arm(1.303,4.749,2.027,.087),
      arm(1.39,4.687,2.079,.081),arm(1.464,4.638,2.11,.121,.061),
      arm(1.555,4.549,2.124,.101,.053),arm(1.579,4.515,2.123,.048)],bronze,12);
    // Swept fish tail and the second, folded haunch. Keep the flukes
    // silhouetted against the sky on the opposite side from the free arm.
    const bend=[.13,-.025,.04][i];
    cast([[.226,hip+.15,1.326,.304,.321],[.092,hip-.068,1.503,.473,.401],
      [-.133,hip-.239,1.727,.458,.382],[-.435,3.926+bend,1.962,.395,.326],
      [-.71,3.748,2.092,.332,.286],[-1.009,3.672,2.153,.272,.218],
      [-1.314,3.689,2.137,.214,.185],[-1.53,3.797,2.063,.156],
      [-1.686,3.97,1.969,.123],[-1.721,4.118+bend,1.932,.116]],bronze,16);
    cast([[.275,hip+.095,1.261,.366],[.52,hip-.092,1.495,.36],
      [.643,3.904+bend,1.559,.299],[.554,3.657,1.502,.236],
      [.328,3.557,1.299,.218],[-.06,3.554,1.129,.204],[-.539,3.61,.887,.103]],recess,11);
    for(const s of both) {
      const y=4.075+bend;
      cast([[-1.677,y-.12,1.96,.109],[-1.719+s*.09,y,1.928,.149,.077],
        [-1.728+s*.18,y+.119,1.907,.194,.058],[-1.725+s*.286,y+.219,1.934,.151,.049],
        [-1.71+s*.436,y+.303+s*.067,1.987,.078,.034],[-1.66+s*.598,y+.412+s*.085,2.041,0]],bronze,9);
      if(near) for(let j=0;j<3;j++) {
        const d=.11*j;
        cast([[-1.704,y-.079,2.008,.019],[-1.731+s*(.116+d*.56),y+.114,1.972,.021],
          [-1.721+s*(.163+d),y+.225+s*.043,1.987,.013],[-1.69+s*(.249+d),y+.315+s*.054,2.033,0]],edge,5);
      }
    }
    // Tapered lateral fins folded back from the hips.
    for(let j=0;j<3;j++) {
      const d=.117*j;
      cast([[.454+d,hip+.139-d,1.534,.054],[.542+d,hip-.074-d,1.745,.104,.057],
        [.601+d,hip-.242-d,1.814,.093,.045],[.73+d,hip-.329-d,1.89,.066,.024],
        [.859+d,hip-.49-d,1.974,0]],j===1?bronze:edge,7);
    }
    // Head in its own tilted frame. Profiles have a strong jaw, a recessed
    // orbit and swept-back hair rather than an oval placed on the neck.
    const yaw=[.63,-.51,.34][i],pitch=[.158,.291,.232][i],c=Math.cos(pitch),s=Math.sin(pitch);
    const head=(rows,col=bronze,n=9)=>cast(rows.map(([x,y,z,...rest])=>{
      const [p,q]=turn(x,c*z-s*y,yaw);
      return [p-.195,neck+.259+c*y+s*z,q+1.5,...rest];
    }),col,n,yaw);
    head([[0,-.312,.101,0],[0,-.277,.082,.121,.137],[0,-.214,.047,.177,.204],
      [0,-.086,.026,.212,.231],[0,-.019,.014,.231,.232],[0,.056,.001,.232,.226,.84],
      [0,.112,-.004,.241,.247],[0,.219,-.022,.212,.216],[0,.287,-.045,.127,.146],[0,.322,-.05,0]],bronze,15);
    head([[0,-.173,-.175,.122,.097],[0,-.042,-.112,.248,.206],
      [0,.098,-.087,.278,.258],[0,.198,-.064,.251,.26],
      [0,.287,-.074,.179,.197],[0,.335,-.097,0]],hair,13);
    head([[0,.105,.217,.025],[0,.037,.249,.036],[0,-.036,.284,.047],
      [0,-.074,.286,.056,.03],[0,-.099,.249,0]],edge,7);
    // Cast bearing plate. Its normal follows the gradient of the dish.
    const [cx,cz]=turn(-1.127,1.389,a);
    const r=Math.hypot(cx,cz),h=6.645+.187*(r-1.22);
    sweep(m,[[-.041,0],[-.04,.186],[-.029,.238],[-.004,.252],[.012,.232]].map(([t,w])=>
      [cx*(1-.187*t/r),h+t,cz*(1-.187*t/r),w]),recess,near?18:9,0,a);
    if(!near) return;
    for(const d of both) {
      // Shallow pectoral planes, collar tendons and the spine on the back.
      cast([[-.101+.198*d,5.407+lift,1.738,0],[-.13+.236*d,5.474+lift-.028*d,1.721,.224,.107],
        [-.155+.25*d,5.582+lift-.046*d,1.711,.268,.139],
        [-.168+.253*d,5.701+lift-.047*d,1.659,.246,.101],
        [-.168+.281*d,5.769+lift-.061*d,1.564,0]],bronze,11);
      cast([[-.179+.177*d,neck+.153,1.482,.027],[-.176+.122*d,neck,1.604,.04],
        [-.162+.058*d,neck-.128,1.701,.031],[-.173,neck-.21,1.781,0]],edge,6);
      cast([[.02+.056*d,5.066+lift,1.1,0],[-.071+.064*d,5.307+lift,1.122,.059],
        [-.152+.084*d,5.591+lift,1.149,.077],[-.19+.132*d,neck-.073,1.301,0]],bronze,7);
      // Heavy brow and narrow shaded eyelid, cheek and ear ridges.
      head([[.017*d,.052,.229,.021],[.078*d,.076,.228,.035],
        [.153*d,.085,.181,.03],[.213*d,.065,.093,0]],bronze,6);
      head([[.035*d,.026,.227,0],[.098*d,.039,.216,.019],[.158*d,.032,.167,0]],recess,6);
      head([[.207*d,-.126,.002,.009],[.228*d,-.067,.002,.041],
        [.246*d,.001,-.014,.042],[.216*d,.048,-.047,0]],bronze,7);
      // Overlapping scallops on the sides of the head and longer nape.
      for(let j=0;j<3;j++) {
        const h=.103*j;
        head([[.135*d,.232-h,.141,0],[.224*d,.203-h,.092,.063],
          [.262*d,.173-h,-.051,.078,.051],[.239*d,.156-h,-.187,.067,.043],
          [.178*d,.192-h,-.303,.039],[.084*d,.233-h,-.328,0]],j===1?hair:recess,7);
      }
    }
    head([[-.092,-.139,.232,0],[-.035,-.13,.252,.016],[.033,-.13,.252,.016],[.092,-.139,.232,0]],recess,6);
    head([[-.081,-.145,.224,0],[0,-.158,.251,.021],[.081,-.145,.224,0]],bronze,6);
    for(let j=-2;j<=2;j++) {
      const x=.079*j,h=.026*Math.abs(j);
      head([[x-.022,.176-h,.163,.034],[x,.267-h,.119,.061],
        [x+.026,.309-h,-.042,.064],[x,.263-h,-.212,.049],[x-.031,.172-h,-.286,0]],recess,7);
    }
    // Spread fingertips along the inclined underside with separate thumbs.
    for(let j=0;j<4;j++) {
      const dx=(j-1.5)*.065,len=[.138,.19,.201,.171][j];
      const finger=(x,z,r)=>[x,6.621+.19*(Math.hypot(x,z)-1.22),z,r];
      cast([[-1.144+dx,6.642,1.17,.039],finger(-1.105+dx,1.084,.033),
        finger(-1.089+dx*1.44,1.061-len*.49,.029),finger(-1.07+dx*1.76,1.061-len,.021),
        finger(-1.064+dx*1.83,1.045-len,0)],bronze,6);
      cast([arm(1.521+dx*.7,4.593+dx*.5,2.11-dx*.47,.033),
        arm(1.57+dx*.8,4.525+dx*.67,2.138-dx*.67,.028),
        arm(1.592+dx+len*.43,4.52+dx-len*.75,2.139-dx,.023),
        arm(1.599+dx*1.38+len*.54,4.52+dx-len,2.08-dx,0)],bronze,6);
    }
    cast([[-1.05,6.619,1.269,.041],[-.962,6.644,1.224,.039],
      [-.9,6.664,1.162,.033],[-.861,6.666,1.123,0]],edge,6);
    cast([arm(1.444,4.651,2.156,.039),arm(1.492,4.596,2.236,.035),
      arm(1.531,4.521,2.261,.026),arm(1.562,4.478,2.262,0)],bronze,6);
  }
  function fountain(m,near) {
    tritonPlaza.basins(m,near);
    m.cyl(2.41,2.39,.044,near?128:64,"#6fd7d8",0,6.96,0,{water:true});
  }
  const barracks=new Set([43242.2,43231.6,43239.9,43229.1,43222.8,43226.4,43227.9,43225.5,43263.1,43294.8,
    43273.6,43271.9,43255.5,43276.5,43261.5,43274.2,43280.6,43164]);
  // Outlines from satellite pictures that are bastion terraces, ruins and paving: the laser survey sees nothing standing there.
  const flat=new Set(["42265.8,22455.3","42269.7,22514.6","42280.5,22594.3","42306.5,22615.3","42308.7,22571.7","42314.9,22576.8",
    "42321.9,22719","42329,22719.5","42335.7,22720.4","42356.7,22726.2","42365.2,22725.1","42374.5,22729.9","42367.6,22787.9","42377.1,22798",
    "42228.7,22850.3","42432.2,22680.4","42447.5,22612.9","42454.2,22617.4","42457.8,22621.8","42482,22821.3","42497.6,22790.4","42504,22798.9",
    "42584.3,22808","42595.5,22729.2"]);
  function prepare(f) {
    const at=(x,z)=>f.x0===x && f.z0===z;
    if(f.type<100 && flat.has(f.x0+","+f.z0)) return false;
    if(at(42962.8,22454.4)) f.site="ursulaCorner";
    if(at(42934,22205.4)) f.site="rocca";
    // The outline of the Granaries is an open square. North of it lies the
    // fort, whose church (type 3) keeps the standard drawing.
    if(at(43174.5,22051.8)) return false;
    // The Siege Bell is an open temple, drawn by siegeBell below.
    if(at(43215.6,22454.8)) return false;
    if(f.type<100 && f.type!==3 && f.x0>43095 && f.x1<43392 && f.z0>21865 && f.z1<22090) {
      f.site=barracks.has(f.x0)?"elmoBarrack":"elmoWall";
      f.parapet=f.site==="elmoWall"?1.25:.55;
    }
    // Roof levels on either side of the gate line up with the gallery and ashlar faces.
    if(at(42366.3,22529)) f.site="gateGallery";
    if(at(42420.1,22626.4)||at(42431.1,22618.8)) f.site="parliament";
    if(at(42430.3,22669.4)) f.site="gateWall";
    // Duplicate outlines on the monument steps and the City Gate ramparts.
    return !(at(42658.7,22794.5)||at(43147.2,22480.8)||at(43143.6,22484.9)||at(42392.9,22619.3)||at(42383.3,22616.4)
      ||at(42337.7,22561.1)||at(42401.5,22631.8));
  }
  // Sawn ashlar on a flat face. The corners run anticlockwise from the lower
  // left as seen from outside. Every slab has its own tone and an open joint.
  function slabs(m,corners,cols,rows,col,near,seed=0,tag=24) {
    const [A,B,C,D]=corners.map(p=>new THREE.Vector3(...p)), rgb=rgbOf(col);
    const at=(s,t)=>A.clone().lerp(B,s).lerp(D.clone().lerp(C,s),t);
    const quad=(p,k)=>{
      m.room(4,6);
      const f=m.n;
      for(const q of p) m.v(q.x,q.y,q.z,rgb[0]*k,rgb[1]*k,rgb[2]*k,tag);
      m.t(f,f+1,f+2);m.t(f,f+2,f+3);
    };
    if(!near) return quad([A,B,C,D],.97);
    const back=B.clone().sub(A).cross(D.clone().sub(A)).normalize().multiplyScalar(-.024);
    quad([A,B,C,D].map(q=>q.clone().add(back)),.52);
    const w=.007/A.distanceTo(B), h=.007/A.distanceTo(D);
    for(let j=0;j<rows;j++) {
      const cuts=[0];
      for(let i=0;i<=cols;i++) {
        const c=(i+(j%2?.5:0)+.34*(hash2(i+seed,j*7+3)-.5))/cols;
        if(c>.04 && c<.96) cuts.push(c);
      }
      cuts.push(1);
      for(let i=1;i<cuts.length;i++) {
        const a=cuts[i-1]+w,b=cuts[i]-w,c=j/rows+h,d=(j+1)/rows-h;
        quad([at(a,c),at(b,c),at(b,d),at(a,d)],.9+.14*hash2(i*5+seed,j+11));
      }
    }
  }
  // A sheet with corners given in order around its outline, in the X plane.
  function plate(m,x,t,outline,col) {
    const rgb=rgbOf(col),n=outline.length,f=m.n;
    m.room(n*2,n*12);
    for(const d of [-t/2,t/2]) for(const [y,z] of outline) m.v(x+d,y,z,...rgb,0);
    for(let i=1;i<n-1;i++) {
      m.t(f,f+i,f+i+1);m.t(f,f+i+1,f+i);
      m.t(f+n,f+n+i,f+n+i+1);m.t(f+n,f+n+i+1,f+n+i);
    }
    for(let i=0;i<n;i++) {
      const j=(i+1)%n;
      m.t(f+i,f+j,f+n+j);m.t(f+i,f+n+j,f+n+i);
      m.t(f+i,f+n+j,f+j);m.t(f+i,f+n+i,f+n+j);
    }
  }
  // Roman capitals built from strokes on a 4 by 6 grid. They stand in for
  // cut or painted letters without taking room on the shared sign sheet.
  const strokes={G:["4636 1605 0110 3041 43 23"],H:["0006","4046","0343"],K:["0006","4603","1440"],W:["0610 2430 46"],Y:["0623 46","2320"],"&":["4005 1626 0301 1020 42"],B:["0006","0636","3634","0434","0444","4440","4000"],C:["4636 1605 0110 3041"],
    D:["0006 2645 4120 00"],E:["4000 0646","0333"],I:["0006"],L:["0600 40"],M:["0006 2246 40"],N:["0006 4046"],O:["1001 0516 3645 4130 10"],
    P:["0006 3645 4333 03"],Q:["1001 0516 3645 4130 10","2241"],R:["0006 3645 4333 03","2340"],S:["4636 1605 0413 3342 4130 1001"],T:["2026","0646"],
    U:["0601 1030 4146"],V:["0620 46"],X:["0046","0640"],Z:["0646 0040"],"1":["1026"],"6":["3616 0501 1030 4142 3303"],".":["2021"]};
  strokes["0"]=strokes.O;strokes["2"]=["0516 3645 4400 40"];strokes["3"]=["0516 3645 4433 13","3342 4130 1001"];strokes["4"]=["3036 0242"];
  strokes["5"]=["4606 0334 4341 3010 01"];strokes["7"]=["0646 10"];strokes["8"]=["1304 0516 3645 4433 13","1302 0110 3041 4233"];strokes["9"]=["4333 1304 0516 3645 4130 10"];
  strokes.A=["0026 40","1232"];strokes.B=["0006 3645 4433 03","3342 4130 00"];
  function letters(m,text,x,y,z,h,col) {
    const k=h/6, wide=c=>c===" "?2.4:c==="I"||c==="."||c==="1"?2.2:5.4;
    let u=x-k*[...text].reduce((n,c)=>n+wide(c),0)/2;
    for(const c of text) {
      const shift=c==="I"?.6:c==="."||c==="1"?-1.4:.5;
      for(const line of strokes[c]||[]) {
        const p=line.replace(/ /g,"").match(/../g).map(q=>[u+k*(+q[0]+shift),y+k*q[1],z]);
        for(let i=1;i<p.length;i++) m.beam(p[i-1],p[i],k*.32,col);
      }
      u+=k*wide(c);
    }
  }
  function arch(m,x,y,z,r,width,depth,segments=16,tones=[light,stone]) {
    // Individual voussoirs. Cut each block to the radial joint.
    for(let i=0;i<segments;i++) {
      const k=m.n, col=rgbOf(tones[i%3?0:1]);
      m.room(8,36);
      for(const d of [-depth/2,depth/2]) for(const a of [i,i+1]) {
        const t=a*Math.PI/segments;
        for(const b of [r,r+width]) m.v(x+b*Math.cos(t),y+b*Math.sin(t),z+d,...col,8);
      }
      for(const [a,b,c,d] of [[4,5,7,6],[0,2,3,1],[0,4,6,2],[1,3,7,5],[2,6,7,3],[0,1,5,4]]) {
        m.t(k+a,k+b,k+c);m.t(k+a,k+c,k+d);
      }
    }
  }
  const inscriptions=["ALEXANDRO IOAN. BALL EQ. BAR.","SIMBOLIS PRIVATIS OB MER. P.P.","ET SUORUM DESIDERIUM"];
  function memorial(m,near) {
    const prev=[m.x+m.ox,m.y,m.z+m.oz,m.ry];
    m.box(10.4,1.6,10.4,"#c9a878",0,-.24,0,{trim:1});
    m.box(10.74,.2,10.74,light,0,1.3);
    m.box(9.86,.86,9.86,stone,0,1.5,0,{trim:3});
    m.box(10.06,.3,10.06,light,0,2.36);
    const rise=1.48;
    for(let j=0;j<4;j++) {
      m.at(prev[0],prev[1]+rise,prev[2],prev[3]+j*Math.PI/2);
      if(near) {
        slabs(m,[[-5.22,-1.6,5.225],[5.22,-1.6,5.225],[5.22,-.18,5.225],[-5.22,-.18,5.225]],6,3,"#e0c494",true,j*31);
        m.box(1.9,1.12,.06,light,0,-1.36,5.24,{trim:3});
      }
      for(const x of [-3.72,-1.24,1.24]) {
        m.cyl(.51,.4,5.72,near?20:12,light,x,1.18,3.72);
        m.cyl(.41,.6,.21,near?20:12,"#e6cda2",x,6.9,3.72);
        m.box(1.25,.2,1.25,light,x,7.11,3.72);
        if(near) for(let i=0;i<20;i++) {
          const a=i*TAU/20,u=Math.sin(a),v=Math.cos(a);
          m.beam([x+.506*u,1.185,3.72+.506*v],[x+.4*u,6.9,3.72+.4*v],.022,"#d6b987");
        }
      }
      // Architrave with cut letters, triglyphs over every column and gap,
      // guttae below the taenia and mutules under the cornice.
      m.box(8.5,.72,1.16,"#e4cca0",0,7.31,3.72,{trim:3});
      if(near && j<3) letters(m,inscriptions[j],0,7.5,4.3,.36,"#665440");
      if(near) for(let i=-3;i<=3;i++) {
        const x=i*1.316;
        m.box(.53,.74,.09,"#e2c99c",x,8.15,4.285);
        for(const d of [-.15,0,.15]) m.box(.05,.66,.02,"#a08058",x+d,8.17,4.334);
        m.box(.56,.055,.1,light,x,7.94,4.32);
        for(let k=-2;k<=2;k++) m.box(.05,.05,.06,light,x+k*.11,7.89,4.32);
        for(const d of [0,.658]) if(i<3||!d) m.box(.5,.07,.34,"#d2b482",x+d,8.86,4.52);
      }
      // A draped figure in each niche of the cella, under a wreathed disc.
      m.box(1.5,3.05,.05,"#8d6f49",0,2.02,2.02);
      if(!near) continue;
      for(let i=-5;i<=5;i++) m.box(.137,Math.sqrt(.75**2-(i*.137)**2)+.02,.05,"#8d6f49",i*.137,5.05,2.02);
      arch(m,0,5.05,2.05,.75,.17,.16,14);
      for(const s of both) m.box(.17,3.05,.16,light,s*.835,2.02,2.05);
      m.box(1.5,.44,.62,"#dcc194",0,1.6,2.3,{trim:3});
      const turnBy=[-.09,.11,.05,-.05][j];
      sweep(m,[[0,2.04,2.3,.4,.27],[0,2.5,2.31,.35,.25,.93],[turnBy*.4,3.1,2.32,.31,.23],
        [turnBy*.7,3.5,2.32,.29,.21,.9],[turnBy,3.95,2.32,.34,.21],[turnBy,4.25,2.32,.33,.18],
        [turnBy,4.38,2.32,.17,.13],[turnBy,4.46,2.33,.09,.09]],"#e8d2aa",14);
      m.blob(.15,.2,.17,"#ead5af",turnBy*1.3,4.66,2.36,{rough:.05});
      m.blob(.17,.13,.18,"#c9ab7a",turnBy*1.3,4.77,2.31);
      for(const s of both) {
        const y=j%2===(s>0?1:0)?3.45:3.82;
        m.beam([turnBy+s*.31,4.2,2.35],[turnBy+s*.4,3.72,2.5],.075,"#e6cfa5");
        m.beam([turnBy+s*.4,3.72,2.5],[turnBy+s*.13,y,2.63],.062,"#ead5af");
      }
      for(let i=0;i<7;i++) m.beam([turnBy+.27-i*.07,4.12-i*.05,2.49],[-.31+i*.1,2.08,2.55+.03*(i%2)],.032,i%2?"#c8a978":"#ecd7b0");
      m.box(1.32,1.14,.06,"#d9bd8e",0,6.02,2.02,{trim:3});
      for(let i=0;i<18;i++) {
        const p=k=>[.41*Math.cos(k*TAU/18),6.59+.41*Math.sin(k*TAU/18),2.08];
        m.beam(p(i),p(i+1),.062,i%2?"#e9d2a8":"#bd9c6b");
      }
      m.beam([-.22,6.4,2.07],[.22,6.78,2.07],.035,light);
      m.beam([.22,6.4,2.07],[-.22,6.78,2.07],.035,light);
      for(let i=-28;i<=28;i++) m.box(.025,1.09,.025,iron,.192*i,-rise,5.38);
      for(const y of [.18,.9]) m.box(10.81,.038,.038,iron,0,y-rise,5.38);
    }
    m.at(prev[0],prev[1]+rise,prev[2],prev[3]);
    m.box(4,6.15,4,stone,0,1.18,0,{trim:1});
    m.box(7.4,.3,7.4,"#a88961",0,7.34);
    m.box(8.66,.085,8.66,light,0,8.03);
    m.box(8.44,.8,8.44,"#d8bd8e",0,8.1,0,{trim:3});
    m.box(9.5,.25,9.5,light,0,8.92);
    m.roof(9.62,1.5,9.62,stone,0,9.16,0,{ry:Math.PI/2,trim:1});
    for(const d of both) {
      for(const s of both) {
        m.beam([s*4.86,9.23,d*4.76],[0,10.74,d*4.76],.115,light);
        // Mask between two reversed torches in the tympanum.
        if(near) {
          sweep(m,[[s*.3,9.95,d*4.84,.07],[s*1.6,9.6,d*4.84,.1],[s*1.72,9.57,d*4.84,.17],[s*2,9.5,d*4.84,.12],[s*2.35,9.44,d*4.84,.03]],"#dcc193",7);
          m.beam([s*.35,9.7,d*4.84],[s*1.5,9.5,d*4.84],.05,"#dcc193");
        }
      }
      if(near) {
        m.blob(.27,.33,.13,"#e6cea2",0,9.93,d*4.84,{rough:.05});
        m.blob(.33,.17,.12,"#b8976a",0,10.18,d*4.83);
      }
    }
    m.at(...prev);
  }

  // One bay of a plain ashlar arcade. The wall runs unbroken over the arch
  // and the soffit is as deep as the wall.
  function vault(m,{w,h,r,spring,depth,col,n=14,foot=0}) {
    const rgb=rgbOf(col), D=depth/2;
    const quad=(p,k=1)=>{
      m.room(4,6);
      const f=m.n;
      for(const q of p) m.v(...q,rgb[0]*k,rgb[1]*k,rgb[2]*k,8);
      m.t(f,f+1,f+2);m.t(f,f+2,f+3);
    };
    for(const s of both) {
      const z=s*D, face=(a,b,c,d)=>quad(s>0?[a,b,c,d]:[b,a,d,c]);
      for(const e of both) {
        const a=Math.min(e*r,e*w/2),b=Math.max(e*r,e*w/2);
        face([a,-foot,z],[b,-foot,z],[b,spring,z],[a,spring,z]);
        face([a,spring,z],[b,spring,z],[b,h,z],[a,h,z]);
      }
      for(let i=0;i<n;i++) {
        const p=k=>[-r*Math.cos(k*Math.PI/n),spring+r*Math.sin(k*Math.PI/n)];
        const [a,b]=p(i),[c,d]=p(i+1);
        face([a,b,z],[c,d,z],[c,h,z],[a,h,z]);
        if(s>0) quad([[a,b,-D],[c,d,-D],[c,d,D],[a,b,D]].reverse(),.8);
      }
      quad(s>0?[[r,-foot,D],[r,-foot,-D],[r,spring,-D],[r,spring,D]].reverse()
        :[[-r,-foot,-D],[-r,-foot,D],[-r,spring,D],[-r,spring,-D]].reverse(),.86);
    }
    quad([[-w/2,h,D],[w/2,h,D],[w/2,h,-D],[-w/2,h,-D]]);
  }
  function arcade(x,z,y,ry,bays,width,memorials=[]) {
    // Plain piers with one thin impost. The arch ring stands a few
    // centimetres proud. There is no roof and hardly any coping.
    const r=width/2-.96, spring=4.05, h=7.65, col="#d9b47c";
    for(let i=0;i<bays;i++) {
      const [a,b]=point([x,z,ry],(i-(bays-1)/2)*width,0);
      function bay(m,near) {
        vault(m,{w:width+.02,h,r,spring,depth:1.5,col,n:near?20:10,foot:.4});
        for(const s of both) {
          m.box(1.99,.42,1.62,"#c9a269",s*(width/2),-.2,0,{trim:1});
          m.box(2.14,.13,1.72,"#e6c897",s*(width/2),spring-.13);
          if(near) m.box(2.04,.1,1.61,"#d2ab73",s*(width/2),spring-.24);
        }
        m.box(width+.02,.15,1.6,"#a98d62",0,h);
        if(near) {
          arch(m,0,spring,0,r,.36,1.58,19,["#e0bd88","#d5ae76"]);
          if(memorials.includes(i)) tribute(m,r,spring,i);
          if(i%3===1) {
            m.box(.34,.22,.3,"#26282a",width*.32,h+.3,.3);
            m.cyl(.03,.03,.3,5,iron,width*.32,h+.1,.3);
          }
        }
      }
      W3D.put(a,b,m=>bay(m,true),m=>bay(m,false),{ry,y});
      for(const s of both) W3D.block(...point([a,b,ry],s*width/2,0),1.92,1.5,ry,y-.2,y+7.6);
      if(memorials.includes(i)) W3D.block(a,b,2*r,1.4,ry,y-.2,y+3);
    }
  }
  // Monuments of the British governors fill some of the arches. A niche,
  // a tapered pedestal with a bust and a low railing.
  function tribute(m,r,spring,seed) {
    const pale="#e9d2a4";
    m.box(2*r,spring,.7,"#cda56c",0,-.2,-.2,{trim:1});
    for(let i=-7;i<=7;i++) {
      const w=2*r/15;
      m.box(w,Math.sqrt(r*r-(i*w)**2),.7,"#cda56c",i*w,spring-.2,-.2,{trim:1});
    }
    arch(m,0,3.7,.2,1.28,.2,.22,14);
    m.box(2.4,3.7,.04,"#b48d57",0,0,.17,{trim:3});
    for(const s of both) m.box(.22,3.7,.26,pale,s*1.38,0,.2);
    m.box(1.6,.35,.9,pale,0,0,.55,{trim:3});
    m.box(1.15,1.5,.66,pale,0,.35,.5,{trim:3,tx:.86,tz:.86});
    m.box(1.2,.14,.76,"#f1dfba",0,1.85,.5);
    m.box(.72,.56,.03,"#f3e6cb",0,.86,.8);
    if(seed%2) {
      sweep(m,[[0,1.99,.5,.17],[0,2.14,.5,.13],[0,2.24,.5,.33,.19],[0,2.52,.5,.36,.2],[0,2.68,.5,.14,.12],[0,2.78,.5,.11]],"#f0e0bf",12);
      m.blob(.16,.21,.18,"#f3e4c5",0,2.98,.53,{rough:.05});
    } else {
      m.box(.84,.5,.4,pale,0,1.99,.5,{tx:.7,trim:3});
      m.blob(.42,.2,.2,"#f0e0bf",0,2.6,.5,{rough:.1});
    }
    for(let i=-8;i<=8;i++) {
      m.box(.026,1.05,.026,"#25342e",i*.24,0,1.3);
      m.cyl(.035,.004,.12,4,"#25342e",i*.24,1.05,1.3);
    }
    for(const y of [.14,.92]) m.box(4,.035,.035,"#25342e",0,y,1.3);
  }
  function gun(m) {
    for(const s of both) {
      m.box(.21,.74,1.79,"#574a3d",s*.39,.21,.04,{trim:2});
      for(const z of [-.55,.52]) {
        m.box(.29,.39,.38,iron,s*.46,.047,z);
        m.box(.048,.162,.16,shade,s*.629,.145,z);
      }
    }
    m.box(1.06,.16,1.94,iron,0,.36);
    const section=[[0,.91,-1.22,.014],[0,.92,-1.12,.14],[0,.93,-1.03,.105],[0,.94,-.94,.27],
      [0,.95,-.85,.325],[0,.99,-.48,.32],[0,1.004,-.43,.357],[0,1.009,-.39,.313],
      [0,1.08,.32,.27],[0,1.09,.37,.31],[0,1.1,.42,.254],[0,1.23,1.68,.189],
      [0,1.25,1.82,.238],[0,1.26,1.92,.241],[0,1.26,1.92,.124],[0,1.23,1.63,.118]];
    sweep(m,section,"#33393b",16);
    sweep(m,[[0,1.23,1.64,.12],[0,1.23,1.64+.002,0]],"#141716",16);
  }
  function hedge(m,x,z,width) {
    m.box(width,.31,1.88,shade,x,-.04,z,{trim:1});
    m.box(width+.14,.13,1.99,light,x,.27,z);
    const n=Math.ceil(width/.51);
    for(let j=0;j<n;j++) {
      const u=x+width*((j+.5)/n-.5);
      m.blob(.57,.31+.16*hash2(j,x),.9,j%2?"#58743b":"#405a2e",u,.568,z,{rough:.27,glow:6});
      if(j%3===0) for(let k=0;k<2;k++) m.blossom(u+.3*k-.15,.9,z-.55+.12*k,.3,"#c05a78");
    }
  }
  // Dark volcanic setts crossed by pale limestone frames, one per bay.
  function terraceFloor(m,near) {
    m.box(63,.07,19.7,"#5a5250",0,.005,-3.55,{trim:3});
    m.box(34,.07,10.2,"#5a5250",0,.005,-18.4,{trim:3});
    if(!near) return;
    const dark=["#59514f","#665d58","#4f4846","#6f655f","#605751"];
    for(let j=0;j<41;j++) for(let i=0;i<62;i++) {
      const u=(i-30.7+(j%2)*.5)*1.02;
      if(Math.abs(u)>31.2) continue;
      m.floor(1,.458,dark[Math.floor(hash2(i,j)*5)],u,.081,6.05-j*.478,{trim:3});
    }
    for(let j=41;j<61;j++) for(let i=14;i<48;i++) {
      const u=(i-30.7+(j%2)*.5)*1.02;
      if(Math.abs(u)<16.5) m.floor(1,.458,dark[Math.floor(hash2(i,j)*5)],u,.081,6.05-j*.478,{trim:3});
    }
    const pale="#c8b898";
    const strip=(u,v,len,w,ry,col=pale,y=.086)=>m.floor(len,w,col,u,y,v,{ry,trim:3});
    for(const v of [-13.2,-1.35,1.35,6]) strip(0,v,62.6,.62,0);
    for(const s of both) for(const u of [2.4,16.75]) strip(s*u,-18.3,10,.42,Math.PI/2);
    strip(0,-23.3,34,.42,0);
    for(let i=0;i<5;i++) {
      const c=(i-2)*12.46;
      for(const s of both) {
        for(const d of both) {
          strip(c+d*1.72,-7.3+s*1.72,4.86,.86,s*d*Math.PI/4);
          strip(c+d*.98,-7.3+s*.98,2.5,.24,s*d*Math.PI/4,"#4d4346",.088);
        }
        strip(c+s*4.86,-7.3,2.9,.86,0);
        strip(c,-7.3+s*4.52,2.2,.86,Math.PI/2);
      }
      m.floor(1.7,1.7,"#b6a88d",c,.0875,-7.3,{ry:Math.PI/4,trim:3});
      m.floor(1.5,1.5,"#9c8d78",c+6.23,.0875,-7.3,{ry:Math.PI/4,trim:3});
    }
  }
  function gardens() {
    W3D.put(...point(terrace,0,0),m=>terraceFloor(m,true),m=>terraceFloor(m,false),{ry:terrace[2],y:GARDEN});
    W3D.plat(...point(terrace,0,-3.55),63,19.7,terrace[2],GARDEN+.08);
    W3D.plat(...point(terrace,0,-18.4),34,10.2,terrace[2],GARDEN+.08);
    W3D.plat(...point(terrace,0,13.9),62.6,16.4,terrace[2],BATTERY+.04);
    // The top of the outer curtain stands a step higher than the gun line behind it.
    W3D.plat(...point(terrace,0,21.1),62.6,2.6,terrace[2],BATTERY+.3);
    // Benches and terracotta troughs between the piers.
    for(let i=0;i<9;i++) {
      const [x,z]=point(terrace,(i-4)*6.23,-1.32);
      W3D.put(x,z,m=>{
        if(i%2) {
          for(let k=0;k<3;k++) m.box(1.62,.035,.12,"#8a5f38",0,.5,-.2+k*.145,{trim:2});
          for(let k=0;k<4;k++) m.box(1.62,.1,.03,"#8a5f38",0,.6+k*.13,.24,{trim:2});
          for(const s of both) {
            m.box(.07,.66,.07,"#744e2e",s*.78,.08,-.24);
            m.box(.07,1.02,.07,"#744e2e",s*.78,.08,.24);
            m.box(.08,.04,.55,"#744e2e",s*.78,.72,0);
          }
        } else {
          m.box(1.35,.42,.5,"#a9593a",0,.08,0,{tx:1.08,tz:1.1,trim:3});
          m.box(1.5,.08,.6,"#b96a48",0,.47,0);
          for(let k=0;k<6;k++) {
            m.blob(.2,.2,.24,k%2?"#4f6b36":"#5d7a40",(k-2.5)*.23,.68,0,{glow:6});
            m.blossom((k-2.5)*.22,.87,-.12+.08*(k%3),.22,k%2?"#d2475f":"#f0c0c6");
          }
        }
      },null,{ry:terrace[2],y:GARDEN});
      W3D.block(x,z,1.6,.5,terrace[2],GARDEN,GARDEN+.6,false);
      if(i%2) W3D.seats(x,z,GARDEN+.535,terrace[2],[[-.4,.06,Math.PI],[.4,.06,Math.PI]]);
    }
    // Both gardens stay open after dark.
    const posts=[[-21.8,-1.3],[-9.35,-1.3],[3.1,-1.3],[15.6,-1.3],[-3.6,-11.6],[7.5,-11.6]];
    lanterns(posts.map(p=>point(terrace,...p)),terrace[2],GARDEN+.08);
    lanterns([[-6.4,-39],[7,-39]].map(([u,v])=>point(terrace,13.7+u,v)),terrace[2]);
    lanterns([[-9,-5],[-9,5],[3.6,-7.4],[3.6,7.4],[18,-7.4],[18,7.4]].map(p=>point([43133.5,22485.9,.309],...p)),.309);
    // Two levels of arches along the harbour face, with an open lookout.
    const ry=terrace[2];
    for(const [u,v] of [[-21,-6],[-12,-6],[1.5,-6],[11,-6],[20,-6],[-9,-13],[2,-13]]) {
      const [x,z]=point(terrace,u,v);
      W3D.put(x,z,m=>hedge(m,0,0,5.22),null,{ry,y:GARDEN});
      W3D.block(x,z,5.22,1.88,ry,GARDEN-.2,GARDEN+.91,false);
      const size=1.19+.53*hash2(x,z);
      maltaCanopy.plant("ficus",x,z,size*3.9,{y:GARDEN});
    }
    arcade(terrace[0],terrace[1],GARDEN+.05,ry,10,6.23);
    arcade(42670.7,22742.3,GARDEN,-1.066,7,6.38,[1,3,4]);
    for(let j=0;j<10;j++) {
      const t=(j-4.5)*6.23;
      function wall(m,near) {
        // The lookout beyond the arches stands on the vaulted stores of
        // the battery. A green iron rail follows its edge.
        const green="#3b5a4d";
        vault(m,{w:6.25,h:6.78,r:1.7,spring:2.35,depth:1.1,col:"#cfa971",n:near?14:8,foot:.6});
        m.pane(3.5,4.4,"#3a322a",0,-.3,-.35);
        if(near) for(const s of both) {
          m.box(1.36,2.6,.1,"#3f5a4a",s*.72,0,-.28,{trim:2});
          m.box(.3,.16,.2,light,s*1.9,2.3,.6);
        }
        if(near) arch(m,0,2.35,.52,1.7,.3,.14,15);
        m.box(6.25,6.6,2.4,shade,0,-.4,-1.6,{trim:1});
        m.box(6.26,.3,1.5,light,0,6.76,-.1);
        m.box(6.25,.05,.06,green,0,8.14,.3);
        m.box(6.25,.04,.04,green,0,7.24,.3);
        for(let k=0;k<(near?32:8);k++) m.box(.022,.9,.022,green,(k-(near?15.5:3.5))*(near?.195:.78),7.25,.3);
        for(const s of both) m.box(.06,1.16,.06,green,s*3.1,7.04,.3);
        // Two lawns and a paved gun line, on the outer curtain.
        m.floor(6.25,8.9,"#474a33",0,.06,5.6,{glow:6});
        m.floor(6.25,8.9,"#3b3e29",0,.04,5.6);
        m.floor(6.25,4.6,"#b9a98d",0,.06,12.35,{trim:3});
        m.box(6.24,26.4,2.6,stone,0,-26.1,15,{trim:1});
        m.box(6.25,.62,.7,"#d6b27b",0,.05,15.9,{trim:1});
        m.box(6.25,.1,.82,light,0,.67,15.9);
      }
      W3D.put(...point(terrace,t,6.1),m=>wall(m,true),m=>wall(m,false),{ry,y:BATTERY});
    }
    W3D.put(...point(terrace,0,11.7),m=>m.floor(2.6,9,"#a8987e",0,.075,0,{trim:3}),null,{ry,y:BATTERY});
    W3D.block(...point(terrace,0,6.4),62.3,.2,ry,GARDEN-.4,GARDEN+1.1,false);
    W3D.block(...point(terrace,0,6.2),62.3,1,ry,BATTERY-.5,GARDEN-.4,false);
    // A garden wall follows the slope beside the lane north of the battery.
    const edge=[[42703.4,22766.6],[42701,22763.2],[42699.4,22760.2],[42699.6,22757.2],[42699.6,22754],[42699.2,22751],[42699.4,22748.6],[42702.6,22746.8],[42705.8,22744],[42704.4,22740],[42700.6,22736.6],[42697,22734.6]];
    for(let i=1;i<edge.length;i++) {
      const [a,b]=edge[i-1],[c,d]=edge[i], len=Math.hypot(c-a,d-b), turned=Math.atan2(-(d-b),c-a), y0=groundH(a,b), y1=groundH(c,d), low=Math.min(y0,y1)-3, high=Math.max(y0,y1)+1.05;
      W3D.put((a+c)/2,(b+d)/2,m=>{ m.box(len+.1,high-low,.42,stone,0,0,0,{trim:1}); m.box(len+.16,.1,.54,light,0,high-low,0,{trim:3}); },undefined,{ry:turned,y:low});
      W3D.block((a+c)/2,(b+d)/2,len+.3,.5,turned,low,high+.1,false);
    }
    // A parapet closes both ends of the lookout, where it stands over the lane and the battery.
    for(const s of both) {
      const end=point(terrace,s*31.45,3.4);
      W3D.put(...end,m=>{ m.box(.5,8.1,7.4,stone,0,-7,0,{trim:1}); m.box(.64,.12,7.5,light,0,1.1,0,{trim:3}); },undefined,{ry,y:GARDEN});
      W3D.block(...end,.5,7.4,ry,BATTERY-.5,GARDEN+1.2,false);
    }
    W3D.block(...point(terrace,0,22),62.3,.7,ry,BATTERY-.5,BATTERY+.7,false);
    for(const [x,z] of [[42692.3,22808.8],[42693.6,22805.7],[42695.3,22802.9],[42696.8,22800.3],
        [42698.3,22796.6],[42699.9,22793.8],[42701.2,22790.6],[42702.6,22787.8]]) {
      W3D.put(x,z,gun,gun,{ry,y:BATTERY+.05});
      W3D.block(x,z,1.1,2,ry,BATTERY,BATTERY+1.1,false);
    }
    {
      const [x,z,r]=[42653.1,22760.1,4.37];
      W3D.round(x,z,r,.64);
      W3D.put(x,z,m=>{
        m.cyl(r,r,.61,56,stone,0,-.12);
        m.cyl(r+.04,r+.02,.092,56,light,0,.481);
        m.cyl(r-.29,r-.29,.059,56,"#86d5c9",0,.56,0,{water:true});
        m.cyl(.43,.24,.65,14,shade,0,.603);
        for(let j=0;j<16;j++) {
          const a=j*TAU/16;
          sweep(m,Array.from({length:12},(_,i)=>{
            const t=i/11,d=.13+2.02*t;
            return [Math.sin(a)*d,1.22-.61*t+2.9*t*(1-t),Math.cos(a)*d,.02];
          }),"#d3efff",4,5);
        }
      });
    }
    // Lower Barrakka: a low blue-rimmed pool with one frothing jet, a ring
    // of clipped hedge and a dark green fence with arrowhead pickets.
    const px=43133.5,pz=22485.9;
    W3D.round(px,pz,5.05,1.2);
    W3D.put(px,pz,m=>{
      const r=3.35,green="#23382f";
      m.cyl(r+.34,r+.3,.44,64,"#e6e4da",0,-.1);
      m.cyl(r+.32,r+.32,.05,64,"#8fcbd2",0,.34);
      m.cyl(r,r,.02,64,"#6fae8c",0,.385,0,{water:true});
      m.cyl(.16,.1,.3,10,"#8b8f86",0,.38);
      for(let j=0;j<9;j++) {
        const a=j*TAU/9,q=hash2(j,43);
        sweep(m,[[0,.62,0,.05],[.03*Math.sin(a),1.5,.03*Math.cos(a),.06],
          [.09*Math.sin(a),2.35+.5*q,.09*Math.cos(a),.045],[.2*Math.sin(a),2.2+.4*q,.2*Math.cos(a),.03],
          [.34*Math.sin(a),1.1,.34*Math.cos(a),.02],[.42*Math.sin(a),.42,.42*Math.cos(a),.012]],"#e2efee",5,5);
      }
      for(let j=0;j<20;j++) {
        const a=(j+.5)*TAU/20;
        m.blob(.72,.36,.42,j%2?"#4a6230":"#3f562b",4.36*Math.cos(a),.3,4.36*Math.sin(a),{rough:.1,glow:6});
      }
      const n=88,p=(i,y,q=5)=>[q*Math.cos(i*TAU/n),y,q*Math.sin(i*TAU/n)];
      for(let i=0;i<n;i++) {
        m.beam(p(i,-.1),p(i,1.1),.013,green);
        m.cyl(.045,.004,.13,4,green,p(i)[0],1.09,p(i)[2]);
        for(const y of [.12,.95]) m.beam(p(i,y),p(i+1,y),.017,green);
        if(i%11===0) m.beam(p(i,-.1),p(i,1.24),.03,green);
      }
    });
    // Two clipped balls stand before the monument.
    for(const s of both) {
      const [x,z]=point([43133.5,22485.9,.309],11.4,s*2.5);
      W3D.put(x,z,m=>{
        m.cyl(.07,.06,.5,6,"#5c4a38",0,-.05);
        m.blob(.78,.72,.78,"#48612e",0,.95,0,{rough:.05,glow:6});
      });
      W3D.round(x,z,.6,1.6);
    }
    for(const s of both) for(let k=0;k<4;k++) {
      const x=43133.5+7.2*k+s*2.62,z=22485.9-2.31*k+s*8.61;
      // Canary date palms on tall stems.
      if(k%2) {
        maltaCanopy.plant("date",x,z,6.6+hash2(k,s));
        W3D.round(x,z,.4,6);
      }
      W3D.put(x,z,m=>{
        m.box(6.74,.45,1.5,stone,0,-.16,0,{trim:1});
        for(let j=0;j<12;j++) {
          const u=(j-5.5)*.54;
          m.blob(.58,.41,.73,j%2?"#4b692e":"#567137",u,.48,0,{rough:.21});
          if(j%3===0) for(let q=0;q<2;q++) m.blossom(u+.26*q-.13,.86,-(.3+.1*q)*s,.3,j%2?"#cc4470":"#f2d1ad");
        }
      },null,{ry:.309});
      W3D.block(x,z,6.74,1.5,.309,groundH(x,z)-.5,groundH(x,z)+.8,false);
    }
  }

  // Stone bays frame groups of three glazed galleries opposite Parliament.
  // Submit with the regional building mesh so the facade remains visible
  // from the opposite edge of the plaza even on short view distances.
  function gateFront(m) {
    const steel="#687176";
    const prev=[m.x+m.ox,m.y,m.z+m.oz,m.ry];
    const [gx,gz]=point(gate,0,1.32);
    m.at(gx,STREET,gz,gate[2]);
    m.box(56,19.72,4.86,"#dcc098",-47,-1,-21.37,{trim:1});
    for(const y of [10.48,14.3,18.18]) {
      m.box(56.22,.21,5.23,"#ac8c69",-47,y,-21.37);
      m.box(56.41,.27,5.44,light,-47,y+.2,-21.37);
    }
    for(let j=0;j<13;j++) {
      const u=-72+j*4.16;
      if(j%4===0) {
        m.box(3.48,8,1.04,stone,u,10.7,-18.63,{trim:1});
        for(const y of [11.54,15.43]) {
          m.pane(1.05,1.68,"#524839",u,y,-18.09);
          m.box(1.96,.28,.74,light,u,y+1.71,-18.13);
        }
      } else for(const y of [11.04,14.88]) {
        m.box(3.42,2.88,1.17,"#365b4a",u,y,-18.52);
        m.box(3.69,.21,1.46,"#f3dbb6",u,y+2.86,-18.52);
        for(let k=-1;k<=1;k++) m.pane(.88,1.68,"#5a7a72",u+k*1.053,y+.83,-17.91,{trim:5});
      }
    }
    // Between Parliament and the stairs lies a strip of the lower street.
    m.box(40,19.15,4.91,"#f0ddbb",40,-1,-24.2,{trim:1});
    m.box(11.7,6.85,1.83,"#40525a",31.13,11.33,-21.34);
    for(let j=0;j<10;j++) m.box(.107,6.9,.33,steel,25.7+1.2*j,11.3,-20.34);
    m.box(12.68,.36,2.36,iron,31.13,18.18,-21.3);
    for(let j=0;j<21;j++) {
      const u=37.65+j*1.052,h=2.34+1.7*Math.sin(j*.23);
      m.pane(.68,h,"#a39383",u,14.01-h*.5,-21.71);
      m.box(.29,h+.71,.65,light,u+.35,13.68-h*.5,-21.46);
    }
    m.at(...prev);
  }
  function gateBridge() {
    const steel="#687176",ry=gate[2];
    W3D.block(...point(gate,-47,-20.05),56,4.86,ry,STREET-1,STREET+18.72);
    W3D.block(...point(gate,40,-22.88),40,4.91,ry,STREET-2,STREET+18.15);
    // Paired lighting masts on the cross-axis of the fountain.
    for(const s of both) {
      const [x,z]=point(gate,s*25.5,88);
      function mast(m) {
        m.cyl(.49,.49,.62,12,light);
        m.cyl(.117,.072,8.77,8,"#888983",0,.6);
        for(let j=0;j<3;j++) {
          const u=j%2===0?.32:-.32,y=7.28+j*.91;
          m.beam([0,y,0],[u,y+.15,.13],.038,steel);
          m.box(.42,.206,.39,"#474e50",u,y+.1,.16);
          m.pane(.38,.149,"#f4ead0",u,y+.127,.36,{glow:NIGHT});
        }
      }
      W3D.put(x,z,mast,mast,{ry});
      W3D.round(x,z,.49,8);
      W3D.streetLamp(x,groundH(x,z)+8.4,z,{r:18});
    }
    // Low stone walls close the drop between the end of each railing and the wall along the ditch.
    const ends=[[4.6,36.1,4.6,38.6],[4.6,38.5,7,38.3],[-4.6,36.1,-4.6,38.6],[-4.6,38.5,-11.2,40]].map(([a,b,c,d])=>
      ({u:(a+c)/2,v:(b+d)/2,len:Math.hypot(c-a,d-b),angle:-Math.atan2(d-b,c-a)}));
    function bridge(m,near) {
      for(const {u,v,len,angle} of ends) {
        m.box(len+.3,4.7,.36,stone,u,-3.9,v,{trim:1,ry:angle});
        m.box(len+.4,.13,.48,light,u,.8,v,{trim:1,ry:angle});
      }
      // A pale stone deck on the older, broader arches. The recess of each
      // arch is a dark panel because solid ground carries the walkway.
      m.box(9.24,1.14,38,stone,0,-1.16,18,{trim:1});
      m.box(9.02,.115,37.6,"#d9cbb3",0,0,18,{trim:3});
      if(near) for(let j=0;j<44;j++) for(let i=0;i<=6;i++) {
        const w=1.5,a=Math.max(-4.46,(i-3)*w-(j%2?.75:0)-w/2),b=Math.min(4.46,(i-3)*w-(j%2?.75:0)+w/2);
        if(b-a<.1) continue;
        const tone=hash2(i+3,j*3);
        m.floor(b-a-.016,.834,tone<.3?"#cdbda3":tone<.76?"#ddd0ba":"#e5dac6",(a+b)/2,.124,-.56+j*.85,{trim:3});
      }
      for(const s of both) {
        m.box(3.5,16.8,36.4,shade,s*6.28,-18,17.9,{trim:1});
        m.box(3.62,.34,36.6,stone,s*6.28,-1.24,17.9);
        for(const v of [6,18,30]) {
          const f=m.n;
          m.room(18,48);
          for(const [y,z] of [[-17.4,-4.7],...Array.from({length:15},(_,i)=>[-6.5+4.7*Math.sin(i*Math.PI/14),-4.7*Math.cos(i*Math.PI/14)]),[-17.4,4.7]])
            m.v(s*8.06,y,v+z,...(y<-14?[62,53,43]:[31,27,23]),0);
          for(let i=1;i<16;i++) {
            if(s>0) m.t(f,f+i,f+i+1);
            else m.t(f,f+i+1,f+i);
          }
        }
        m.box(.26,.17,36.4,"#cbbca2",s*4.5,.012,18);
        // Closely spaced flat bars under a broad steel handrail.
        m.box(.15,.05,36.4,"#7d7c79",s*4.45,1.155,18);
        m.box(.05,.05,36.4,steel,s*4.45,.19,18);
        if(!near) {
          m.box(.02,.94,36.4,"#7a7b7a",s*4.45,.21,18);
          continue;
        }
        for(let j=0;j<182;j++) m.box(.013,.94,.075,j%14?"#75777a":"#5f6468",s*4.45,.21,-.1+j*.2);
      }
    }
    W3D.put(...point(gate,0,0),m=>bridge(m,true),m=>bridge(m,false),{ry,y:STREET});
    W3D.plat(...point(gate,0,18),9.02,37.6,ry,STREET+.12);
    for(const {u,v,len,angle} of ends) W3D.block(...point(gate,u,v),len+.3,.36,ry+angle,STREET-3.9,STREET+.93,false);
    for(const s of both) for(const v of [6,18,30]) {
      const [x,z]=point(gate,s*8.12,v);
      W3D.put(x,z,m=>arch(m,0,-6.5,0,4.68,.62,.3,20),null,{ry:ry+Math.PI/2,y:STREET});
    }
    for(const s of both) {
      // A cut block, a tall steel sheet, then the weathered bastion. The
      // Parliament side has a second block behind a deep steel recess.
      const here=(u,v)=>point(gate,u*s,v), old=s>0?28.2:14.1;
      W3D.block(...here(4.434,18),.173,36,ry,STREET,STREET+1.13,false);
      W3D.block(...here(8.8,-3.94),9.4,8.3,ry,STREET-18,STREET+8.9);
      W3D.block(...here((13.5+CURTAIN)/2,-4.05),CURTAIN-13.5,8.1,ry,STREET-18,STREET+8.7);
      function blade(m,near) {
        const cut="#eadac0",sheet="#959ca3";
        // Swap the corners on the mirrored side to keep them anticlockwise.
        const face=(p,...rest)=>slabs(m,(s>0?p:[p[1],p[0],p[3],p[2]]).map(([u,y,v])=>[u*s,y,v]),...rest);
        function block(a,b,lean,top,v0,v1,seed) {
          const l=a+lean;
          face([[a,0,v1],[b,0,v1],[b,top,v1],[l,top,v1]],4,8,cut,near,seed);
          face([[b,0,v0],[a,0,v0],[l,top,v0],[b,top,v0]],4,8,cut,near,seed+5);
          face([[a,0,v0],[a,0,v1],[l,top,v1],[l,top,v0]],4,8,cut,near,seed+9);
          face([[b,0,v1],[b,0,v0],[b,top,v0],[b,top,v1]],1,1,cut,false);
          face([[l,top,v1],[b,top,v1],[b,top,v0],[l,top,v0]],3,3,cut,near,seed+2);
        }
        block(4,13.42,3.2,8.9,-7.96,.13,3);
        m.box(9.3,18,8.09,"#cdb48d",8.85*s,-18,-3.915,{trim:1});
        plate(m,s*13.74,.17,[[-18,.52],[11.8,.52],[8.8,-8.2],[-18,-8.2]],sheet);
        if(s>0) {
          m.box(4.2,9.2,.3,"#50575d",15.9,0,-4.4);
          m.box(4.3,18.1,8,"#3f4448",15.9,-18.1,-4.4);
          m.box(4.2,.16,4.9,"#8b8e90",15.9,-.02,-2);
          m.pane(1.5,2.5,"#4a5a62",15.2,.14,-4.23,{trim:5});
          m.pane(4,1.08,"#6d8087",15.9,.14,.3,{trim:5});
          if(near) for(let j=0;j<7;j++) m.box(.07,9.2,.14,"#6b7278",14.1+j*.6,0,-4.2);
          block(18.1,27.3,1.15,8.5,-7.9,-.28,21);
          m.box(9.3,18,7.7,"#cdb48d",22.75,-18,-4.09,{trim:1});
          plate(m,27.6,.17,[[-18,.34],[11,.34],[8.6,-8],[-18,-8]],sheet);
        }
        // Rough, honey-coloured courses of the sixteenth-century work.
        const w=CURTAIN-old,c=(CURTAIN+old)/2;
        m.box(w,26.3,8.1,"#c39d6b",c*s,-18,-4.05,{trim:1});
        m.box(w+.1,.42,8.3,"#d4b283",c*s,8.3,-4.05);
        m.box(w,.36,.4,"#caa677",c*s,6.1,.05);
        // The masts stand on V-shaped struts pinned to the top of the block.
        const x=s*4.95,z=-1.1;
        m.cyl(.05,.125,2.6,near?10:6,"#d7dadb",x,6.1,z);
        m.cyl(.125,.03,17.2,near?10:6,"#e2e4e4",x,8.7,z);
        for(const d of both) {
          m.beam([x,6.3,z],[s*7.6,7.9,z+d*1.1],.045,"#c4c8ca");
          m.beam([x,9.9,z],[s*7.95,8.9,z+d*1.1],.045,"#c4c8ca");
        }
      }
      W3D.put(...here(0,0),m=>blade(m,true),m=>blade(m,false),{ry,y:STREET});
    }
  }

  // The two flights behind the curtain wall, from the street at City Gate up to the streets on the bastions:
  // Pope Pius V Steps on the left as one walks in, Saint George Preca Steps on the right. Steps, foot and top are
  // measured; u runs away from the gate, v across the flight.
  const flights=[
    {side:-1,steps:65,u:[14.6,50.2],y:[48,54.9],v:[-17.4,-8.2]},
    {side:1,steps:67,u:[19.6,61.4],y:[47,55.6],v:[-17.9,-8.2]}
  ];
  const climb=({u:[a,b],y:[lo,hi]},u)=>lerp(lo,hi,clamp((u-a)/(b-a),0,1));
  // The ground under the steps, a little below them. Parliament's side stays low right up to the wall of the flight.
  function stairGround(u,v,h) {
    for(const f of flights) {
      const w=u*f.side;
      if(w<f.u[0]-1 || w>f.u[1]+3.4 || v<-25 || v>-6) continue;
      if(f.side>0 && v<f.v[0]+2.4) { if(w<f.u[1]+.6) h=Math.min(h,f.y[0]); }
      else if(w<f.u[1]) h=climb(f,w)-.22;
      else h=Math.max(h,f.y[1]-.1);
    }
    return h;
  }
  function gateStairs() {
    const steel="#687176", ry=gate[2];
    for(const f of flights) {
      const {side,steps,u:[a,b],y:[lo,hi],v:[v0,v1]}=f;
      const going=(b-a)/steps, rise=(hi-lo)/steps, width=v1-v0, mid=(v0+v1)/2;
      const foot=(i,k=.5)=>a+(i+k)*going, top=i=>lo+(i+1)*rise;
      for(let i=0;i<steps;i++) W3D.tread(...point(gate,side*foot(i),mid),width,going+.01,ry+Math.PI/2,top(i));
      // Eight steps to a piece, so that a long flight is only drawn as far as one can see it.
      for(let i=0;i<steps;i+=8) {
        const n=Math.min(8,steps-i), u=foot(i+n/2,0), base=lo-1.6;
        const piece=(m,near)=>{
          for(let k=0;k<n;k++) {
            const x=side*(foot(i+k)-u), y=top(i+k)-base, tone=["#dcc7a0","#e2cfab","#d6c097"][Math.floor(3*hash2(i+k,side+3))];
            m.box(going+.004,y-.05,width,tone,x,0,0,{trim:3});
            m.box(going+.03,.05,width,near?"#e9dcc0":tone,x-side*.012,y-.05,0,{trim:3});
          }
          // A solid wall holds the open side, with a coping at the height of a railing. A steel rail follows both sides.
          const y0=top(i)-base, y1=top(i+n-1)-base, half=n*going/2;
          if(side>0) for(let k=0;k<n;k+=2) {
            const x=foot(i+k+1,0)-u, y=top(Math.min(i+k+1,steps-1))-base+.62;
            m.box(2*going+.01,y,.42,stone,x,0,-width/2-.2,{trim:1});
            m.box(2*going+.03,.12,.54,light,x,y,-width/2-.2);
          }
          for(const z of [-width/2+.16,0,width/2-.16]) {
            m.beam([-side*half,y0+.93,z],[side*half,y1+.93,z],.026,steel);
            for(const k of near?[0,4]:[0]) if(k<n) m.beam([side*(foot(i+k)-u),top(i+k)-base,z],[side*(foot(i+k)-u),top(i+k)-base+.95,z],.02,steel);
          }
        };
        W3D.put(...point(gate,side*u,mid),m=>piece(m,true),m=>piece(m,false),{y:base,ry});
        if(side>0) W3D.block(...point(gate,u,v0-.2),n*going+.02,.42,ry,lo-2,top(i+n-1)+.75,false);
      }
    }
    // The landing at the head of the flight. The ground below it falls towards the lower street.
    const f=flights[1], wide=f.v[1]-f.v[0], landing=point(gate,f.u[1]+2,(f.v[0]+f.v[1])/2);
    W3D.put(...landing,m=>m.box(4.1,.3,wide,"#d6c4a4",0,0,0,{trim:3}),undefined,{y:f.y[1]-.3,ry});
    W3D.plat(...landing,4.2,wide,ry,f.y[1]);
  }

  // Enclosed timber galleries, with a projecting sill and turned brackets.
  function gallery(m,x,y,z,w,paint,near) {
    const sill="#a88f6e",panel="#192e29";
    m.box(w+.33,.22,1.39,stone,x,y-.21,z+.58,{trim:1});
    m.box(w,2.78,1.22,paint,x,y,z+.56,{trim:2});
    m.box(w+.42,.12,1.56,"#8b5f43",x,y+2.82,z+.58);
    m.box(w+.28,.094,1.42,panel,x,y+2.74,z+.55);
    for(const h of [.03,.74,2.6]) m.box(w+.17,.081,1.36,paint,x,y+h,z+.56);
    if(near) for(const s of both) {
      const u=x+s*(w/2+.011);
      m.pane(.91,1.74,"#546d70",u,y+.81,z+.56,{ry:s*Math.PI/2,glow:2});
      for(const h of [1.33,1.99]) m.box(.07,.049,.93,paint,u,y+h,z+.56);
      m.box(.07,1.76,.043,paint,u,y+.8,z+.56);
    }
    const n=Math.round(w/.72);
    for(let i=0;i<n;i++) {
      const u=x+((i+.5)/n-.5)*w;
      m.pane(w/n-.095,1.74,"#506265",u,y+.81,z+1.181,{glow:2});
      if(!near) continue;
      m.pane(w/n-.151,.47,panel,u,y+.173,z+1.184);
      m.pane(w/n-.233,.39,paint,u,y+.206,z+1.194,{trim:2});
      m.pane(w/n-.33,.243,"#426258",u,y+.276,z+1.208,{trim:2});
      m.box(.063,2.63,.099,"#36574b",u-w/n*.5,y+.04,z+1.201);
      m.box(w/n-.087,.081,.184,paint,u,y+2.515,z+1.227);
      for(const h of [1.33,1.99]) m.box(w/n,.044,.053,paint,u,y+h,z+1.21);
      m.box(.034,1.76,.05,paint,u,y+.801,z+1.21);
      if(i%2===0 || i===n-1) {
        m.box(.31,.38,1.14,sill,u,y-.576,z+.48,{trim:1});
        m.beam([u,y-1.03,z],[u,y-.33,z+.87],.146,stone);
      }
    }
  }
  // Filled arch in a wall plane, for lunettes and segmental door heads.
  function fan(m,x,y,z,rx,ry,col,n=18) {
    const rgb=rgbOf(col),f=m.n;
    m.room(n+2,n*3);
    m.v(x,y,z,...rgb,24);
    for(let i=0;i<=n;i++) m.v(x+rx*Math.cos(i*Math.PI/n),y+ry*Math.sin(i*Math.PI/n),z,...rgb,24);
    for(let i=1;i<=n;i++) m.t(f,f+i,f+i+1);
  }
  function rocca(m,near) {
    // A long, plain two-storey front. The street falls to the left. The
    // large closed balcony hangs over the coach door, the small one over
    // the servants' entrances, and grey hardstone frames the main door.
    const paint="#22382f",dark="#1a2c26",wall="#e3cfae",grey="#858c92",top=9.3;
    const base=x=>.092*x;
    m.box(28.05,top+5,12.88,wall,0,-5,-6.44,{trim:1});
    m.box(7.57,top+4.9,10.75,stone,-10.23,-5,-18.21,{trim:1});
    m.box(28.2,.13,.42,light,0,8.42,.05);
    m.box(28.3,.12,.62,light,0,8.55,.05);
    // Balustrade over the full width of the frontage.
    m.box(28.1,.2,.42,light,0,top,-.1,{trim:3});
    m.box(28.2,.13,.42,light,0,top+.88,-.1);
    for(let i=0;i<=7;i++) m.box(.46,.72,.38,stone,-13.8+i*3.943,top+.18,-.1,{trim:3});
    const n=near?92:46;
    for(let i=0;i<n;i++) {
      const x=((i+.5)/n-.5)*27.4;
      if(!near) {m.box(.2,.68,.12,"#dcc49c",x,top+.2,-.1);continue;}
      m.cyl(.06,.1,.27,6,light,x,top+.2,-.1,{cap:false});
      m.cyl(.1,.05,.24,6,light,x,top+.47,-.1,{cap:false});
      m.cyl(.05,.08,.17,6,light,x,top+.71,-.1,{cap:false});
    }
    const lunette=(x,y,rx,ry)=>{
      fan(m,x,y,.03,rx,ry,"#bfa57d");
      fan(m,x,y,.045,rx*.93,ry*.84,"#d8c29b");
      if(near) for(let i=0;i<16;i++) {
        const p=k=>[x+(rx+.09)*Math.cos(k*Math.PI/16),y+(ry+.09)*Math.sin(k*Math.PI/16),.06];
        m.beam(p(i),p(i+1),.06,light);
      }
    };
    gallery(m,7.4,4.25,.1,5.3,paint,near);
    lunette(7.4,7.1,2.35,.95);
    gallery(m,-7.6,3.85,.1,2.9,paint,near);
    lunette(-7.6,6.7,1.25,.8);
    // The coach door under a low, whitewashed segmental arch.
    {
      const x=7.4,y=base(x),w=1.72,h=2.45;
      m.box(2*w,h+3,.1,paint,x,y-3,.03,{trim:2});
      fan(m,x,y+h,.08,w,.62,paint);
      const q=t=>[x+(w+.15)*Math.cos(t*Math.PI),y+h+.74*Math.sin(t*Math.PI),.09];
      for(let i=0;i<14;i++) m.beam(q(i/14),q((i+1)/14),.15,"#efe6d4");
      for(const s of both) m.box(.3,h+3,.3,"#efe6d4",x+s*(w+.15),y-3,.09);
      if(near) {
        for(let i=-8;i<=8;i++) {
          const u=i*.2;
          m.box(.013,h+.58*Math.sqrt(Math.max(0,1-(u/w)**2)),.02,"#131f1a",x+u,y,.09);
        }
        m.box(.05,h+.6,.05,dark,x,y,.1);
        for(const t of [.35,1.35,2.3]) m.box(2*w-.05,.1,.045,dark,x,y+t,.095);
        for(const s of both) m.blob(.04,.06,.05,"#8d7a4f",x+s*.16,y+1.2,.14);
      }
    }
    // Main doorway: grey pilasters, a round head, frieze and cornice.
    m.box(2.62,4.45,.16,grey,0,-.4,.06,{trim:3});
    for(const s of both) {
      m.box(.36,3.35,.3,"#939a9f",s*.98,-.3,.1,{trim:3});
      m.box(.48,.5,.42,grey,s*.98,-.4,.12,{trim:3});
      m.box(.46,.16,.4,"#a3a9ad",s*.98,3,.1);
    }
    arch(m,0,2.82,.18,.72,.2,.18,15,["#969da2","#8a9196"]);
    m.box(1.46,3,.05,dark,0,-.2,.16);
    fan(m,0,2.8,.2,.73,.72,"#16231f");
    m.box(2.75,.34,.36,grey,0,3.72,.1,{trim:3});
    m.box(3.05,.13,.56,"#a3a9ad",0,4.06,.18);
    m.box(3.25,.12,.7,"#949a9f",0,4.19,.22);
    // Tall shuttered window standing on the door cornice.
    m.box(1.72,2.72,.14,grey,0,4.35,.05,{trim:3});
    m.box(1.96,.15,.34,"#a3a9ad",0,7.07,.12);
    m.pane(1.24,2.36,"#26342f",0,4.55,.135,{trim:2.75});
    m.box(.03,2.36,.03,"#141c19",0,4.55,.14);
    if(near) {
      for(let i=-4;i<=4;i++) m.beam([0,2.82,.215],[.7*Math.sin(i*.37),2.82+.7*Math.cos(i*.37),.215],.012,iron);
      for(const s of both) {
        for(let i=0;i<3;i++) {
          m.pane(.56,.72,"#0f1a17",s*.35,.08+i*.92,.19,{trim:2});
          m.pane(.46,.62,"#203029",s*.35,.13+i*.92,.196,{trim:2});
        }
        m.blob(.035,.05,.05,"#ae8244",s*.09,1.12,.21);
      }
      // Marble plaque and the notices to the right of the door.
      m.box(.95,.36,.05,"#e9e4d8",2.35,1.85,.03,{trim:3});
      m.box(.56,.62,.03,"#f3f1ea",2.35,1.08,.03);
      m.box(.26,.34,.03,"#b5302f",1.86,1.3,.03);
    }
    // Barred window by the coach door and the small lower-left entrances.
    m.box(1.02,1.02,.1,light,11.9,3,.02);
    m.pane(.82,.82,"#3a413c",11.9,3.1,.08);
    m.box(.72,.34,.08,paint,11.9,2.2,.03);
    for(const [x,w,h] of [[-6.5,.95,2.35],[-10.4,.95,2.3]]) {
      const y=base(x);
      m.box(w+.3,h+2.2,.1,"#efe6d4",x,y-2,.02);
      m.box(w,h+2,.1,paint,x,y-2,.05,{trim:2});
      fan(m,x,y+h,.055,w/2+.15,.26,"#efe6d4",10);
      fan(m,x,y+h,.105,w/2,.17,paint,10);
      if(near) m.box(.025,h,.03,dark,x,y,.11);
    }
    m.box(.62,.72,.05,"#2b2f2d",-5.15,1.05,.03);
    m.box(1.1,1.5,.08,light,-3.6,1.35+base(-3.6)-.3,.01);
    m.pane(.9,1.3,"#6b5a44",-3.6,1.45+base(-3.6)-.3,.06,{trim:2});
    for(const [x,y] of [[-5.6,2.75],[-11.6,5]]) {
      m.pane(.72,1.25,"#3b3f3a",x,y,.05);
      m.box(1,.13,.26,light,x,y-.13,.08);
      for(const s of both) m.pane(.36,1.25,paint,x+s*.55,y,.06,{trim:2.75});
    }
    gallery(m,-12.35,2.05,.08,1.75,paint,near);
    if(near) {
      m.cyl(.045,.045,top-.2,6,"#8f8672",3.45,.3,.12);
      for(const x of [-9,1.9]) {
        m.beam([x,2.55,.05],[x,2.75,.32],.018,iron);
        m.box(.17,.27,.17,"#e6cf98",x,2.42,.36,{glow:NIGHT,tx:.7,tz:.7});
        m.box(.2,.05,.2,iron,x,2.69,.36);
      }
    }
  }
  function corner(m,near) {
    // St Ursula at Archbishop Street, viewed from the St Michael niche.
    const ochre="#b98a43", wood="#633f31", honey="#cfac79";
    m.box(7.81,18.02,9.52,honey,0,-1,-4.76,{trim:1});
    m.box(7.89,4.5,9.66,"#dfcdaa",0,-1,-4.76,{trim:1});
    for(const y of [.38,3.36,7.52,11.62,16.42]) m.box(8.04,.157,9.77,light,0,y,-4.76);
    for(const s of both) {
      const x=s*1.99;
      m.pane(1.45,2.86,wood,x,.32,.107,{trim:2});
      m.pane(1.23,1.55,"#596968",x,1.12,.135,{glow:2});
      for(const t of both) {
        m.box(.61,1.78,.104,wood,x+t*1.04,1.03,.172,{trim:2});
        if(near) for(let j=0;j<14;j++) m.box(.53,.058,.044,"#402e27",x+t*1.04,1.13+j*.112,.239);
      }
      for(const y of [4.22,8.38,12.52]) gallery(m,x,y,.13,3.12,y===8.38?ochre:wood,near);
      if(near) {
        m.box(.103,16.51,.122,"#66554a",3.76*s,0,.23);
        for(let i=0;i<6;i++) m.box(.171,.093,.174,iron,3.76*s,1.02+i*2.86,.23);
        m.box(1.71,.16,.36,light,x,2.94,.18);
        m.box(.066,1.58,.091,wood,x,1.12,.16);
        m.box(1.23,.071,.091,wood,x,1.92,.16);
      }
    }
    const prev=[m.x+m.ox,m.y,m.z+m.oz,m.ry], [a,b]=turn(3.92,-4.76,m.ry);
    m.at(prev[0]+a,m.y,prev[2]+b,m.ry+Math.PI/2);
    for(const y of [4.22,8.38,12.52]) {
      gallery(m,-1.97,y,.079,4.91,y===8.38?ochre:wood,near);
      m.pane(1.34,2.39,wood,2.77,y,.105,{trim:2});
      m.box(1.72,.165,.47,light,2.77,y-.158,.136);
      m.box(1.81,.271,.44,light,2.77,y+2.37,.144);
      if(near) {
        m.pane(1.18,2.22,"#546269",2.77,y+.069,.131,{glow:2});
        for(const s of both) {
          const u=2.77+s*.951;
          m.box(.57,2.37,.128,wood,u,y,.205,{trim:2});
          for(let j=0;j<16;j++) m.box(.51,.069,.061,"#84543e",u,y+.13+j*.135,.279);
          m.box(.16,.29,.48,stone,2.77+s*.683,y+2.091,.131);
        }
        m.box(.085,2.33,.121,wood,2.77,y,.219);
        for(const h of [.73,1.47]) m.box(1.23,.06,.08,wood,2.77,y+h,.218);
      }
    }
    m.at(...prev);
  }
  // Ramparts of Fort St Elmo: a battered wall, a heavy round cordon and a
  // parapet with square musket holes. Barracks have green shutters instead.
  function elmoRange(f,m,near,base,top) {
    const prev=[m.x+m.ox,m.y,m.z+m.oz,m.ry], wall=f.site==="elmoWall";
    const n=f.pts.length, area=f.pts.reduce((s,[x,z],i)=>{const [a,b]=f.pts[(i+1)%n];return s+x*b-a*z;},0);
    const pts=area>0?f.pts:[...f.pts].reverse(), deck=top-f.parapet, waist=top-2.75, foot=base-1;
    m.at(0,0,0,0);
    const poly=pts.map(([x,z])=>new THREE.Vector2(x,z)), faces=THREE.ShapeUtils.triangulateShape(poly,[]), k=m.n;
    m.room(n,faces.length*3);
    for(const q of poly) m.v(q.x,deck,q.y,...rgbOf(fortDeck(f)),29);
    for(const [a,b,c] of faces) m.t(k+a,k+c,k+b);
    const out=pts.map(([x,z],i)=>{const [a,b]=pts[(i+1)%n],l=Math.hypot(a-x,b-z)||1;return [(b-z)/l,-(a-x)/l,l];});
    // Mitred foot of the batter at each corner.
    const lean=wall?Math.min(1.1,.085*(waist-foot)):0;
    const feet=pts.map(([x,z],i)=>{
      const a=out[(i+n-1)%n],b=out[i],q=Math.max(.45,1+a[0]*b[0]+a[1]*b[1]);
      return [x+(a[0]+b[0])/q*lean,z+(a[1]+b[1])/q*lean];
    });
    const rgb=rgbOf(wall?"#d2ab72":"#dfbd86");
    for(let i=0;i<n;i++) {
      const j=(i+1)%n,[x,z]=pts[i],[a,b]=pts[j],[u,v,len]=out[i];
      if(len<.12) continue;
      m.at(0,0,0,0);m.room(4,6);
      const q=m.n, high=wall?waist:top;
      m.v(...[feet[j][0],foot,feet[j][1]],...rgb,8);m.v(feet[i][0],foot,feet[i][1],...rgb,8);
      m.v(x,high,z,...rgb,8);m.v(a,high,b,...rgb,8);
      m.t(q,q+1,q+2);m.t(q,q+2,q+3);
      m.at((x+a)/2,top,(z+b)/2,Math.atan2(u,v));
      if(!wall) {
        m.box(len+.3,.28,.5,light,0,-.62,0);
        m.box(len+.02,.62,.4,stone,0,-.55,-.2,{trim:1});
        m.box(len+.1,.1,.52,light,0,.02,-.2);
        if(near && len>4.5) {
          const c=Math.floor(len/4.1),rows=Math.min(3,Math.floor((top-base-1.6)/3.3));
          for(let r=0;r<rows;r++) for(let t=0;t<c;t++) {
            const w=((t+.5)/c-.5)*len,y=-2.75-3.3*r;
            m.box(1.3,1.85,.08,light,w,y-.12,0);
            m.box(1.4,.13,.26,light,w,y-.2,.06);
            m.pane(1,1.6,"#27503f",w,y,.045,{trim:2.75});
            m.box(.035,1.6,.02,"#16302a",w,y,.05);
          }
        }
        continue;
      }
      m.box(len+.1,2.72,.75,"#dcb880",0,-2.72,-.375,{trim:1});
      m.box(len+.16,.13,.9,light,0,0,-.375);
      m.box(len+.1,.12,.2,shade,0,-3.12,.05);
      m.at(0,0,0,0);
      m.beam([x+u*.06,waist-.06,z+v*.06],[a+u*.06,waist-.06,b+v*.06],.25,"#cfae7c");
      if(!near||len<3) continue;
      m.at((x+a)/2,top,(z+b)/2,Math.atan2(u,v));
      const c=Math.floor((len-.8)/1.42);
      for(let t=0;t<c;t++) {
        // Every seventh hole is a wider gun port with a sloping sill.
        const w=((t+.5)/c-.5)*(len-.8);
        if(t%7===5) {
          m.box(1.05,.84,.06,"#b8925e",w,-1.62,.01);
          m.pane(.72,.55,"#2a251e",w,-1.48,.05);
          m.box(.95,.12,.2,light,w,-1.64,.05);
        } else m.pane(.36,.42,"#2f281f",w,-1.02,.012);
      }
    }
    m.at(...prev);
  }
  function draw(f,m,near,base,top) {
    if(f.site==="ursulaCorner") {
      const prev=[m.x+m.ox,m.y,m.z+m.oz,m.ry];
      const lane=[42977.6,22462.9,-142*Math.PI/180], [x,z]=point(lane,5.5,2.48);
      m.at(x,groundH(x,z),z,lane[2]+Math.PI);corner(m,near);m.at(...prev);
      return true;
    }
    if(f.site==="elmoWall"||f.site==="elmoBarrack") { elmoRange(f,m,near,base,top); return true; }
    if(f.site!=="rocca") return false;
    const prev=[m.x+m.ox,m.y,m.z+m.oz,m.ry];
    m.at(palace[0],35,palace[1],palace[2]);rocca(m,near);m.at(...prev);
    return true;
  }
  function roof(f,base,standard) {
    if(f.site==="elmoWall") return f.x0===43192.3?25.3:Math.max(base+6,Math.min(standard,24.4));
    if(f.site==="elmoBarrack") return Math.min(standard,27.6);
    if(f.site==="ursulaCorner") return 40.2;
    if(f.site==="rocca") return 44.3;
    if(f.site==="gateGallery") return 66.5;
    if(f.site==="parliament") return 66.1;
    if(f.site==="gateWall") return 63;
  }
  // Centre lines in the same projected grid as the local street extract.
  // +u runs north-east along Republic and Strait, uphill on St Ursula.
  const republic=[42639,22444,37.41*Math.PI/180], strait=[42701,22317,37.3*Math.PI/180];
  const ursula=[42977.6,22462.9,-142*Math.PI/180];
  function furnishing(frame,u,v,draw,rotation=0){
    W3D.put(...point(frame,u,v),draw,null,{ry:frame[2]+rotation});
  }
  // Two chairs that face each other across a table, d metres from its middle.
  function chairs(frame,u,v,d,top) {
    const [x,z]=point(frame,u,v);
    W3D.seats(x,z,groundH(x,z)+top,frame[2],[[-d,0,Math.PI/2],[d,0,-Math.PI/2]]);
  }
  function patio(m,tall){
    const h=tall?1.07:.76,seat=h-.3;
    const wood=tall?"#834c2f":"#ab875f";
    m.cyl(.21,.17,.07,8,iron,0,-.03,0);
    m.cyl(.053,.045,h,7,iron);
    if(tall)m.box(.89,.056,.56,wood,0,h,0,{trim:2});
    else m.cyl(.377,.377,.055,14,wood,0,h,0);
    for(const s of both){
      const x=s*.65;
      m.box(.36,.063,.39,iron,x,seat,0);
      m.box(.079,.32,.401,iron,x+s*.155,seat+.036,0);
      for(const a of both){
        for(const b of both)m.beam([x+a*.19,-.11,b*.173],[x+a*.122,seat,b*.142],.015,iron);
        m.box(.33,.029,.029,iron,x,seat*.44,a*.166);
      }
      m.cyl(.052,.063,.11,6,"#e8dcca",s*.18,h+.055,-.08);
    }
    m.box(.19,.26,.053,"#294d41",.04,h+.055,.132);
    for(let j=0;j<3;j++)m.box(.123,.011,.061,light,.04,h+.14+j*.043,.132);
  }
  // The dark red festa hangings are a seasonal layer, interspersed with
  // lighter wire ornaments. Each panel gathers into folds at its lower hem.
  function festa(m,fabric) {
    const gold="#e5b766";
    m.beam([0,7.31,-6.8],[0,7.31,6.8],.026,iron);
    if(fabric)for(const c of [-2.74,0,2.74]){
      const width=c?1.68:3.87;
      const edge=i=>{
        const t=i/16-.5,z=c+t*width;
        const y=c?3.38+Math.abs(t)*1.77:5.35+Math.abs(t)*2.02;
        return [.108*Math.sin(i*1.57),y,z];
      };
      m.room(34,192);
      for(let i=0;i<=16;i++){
        const [x,y,z]=edge(i);
        const tint=rgbOf(i%4<2?"#8c1a2c":"#b62f36");
        const a=m.v(x,y,z,...tint);
        m.v(x*.38,7.32,z,...tint);
        if(i){m.t(a-2,a-1,a);m.t(a,a-1,a+1);m.t(a,a-1,a-2);m.t(a+1,a-1,a);}
      }
      for(let i=0;i<16;i++)m.beam(edge(i),edge(i+1),.047,gold);
      for(const j of [0,16])m.beam(edge(j),[0,7.32,edge(j)[2]],.036,gold);
      if(c){
        m.beam(edge(8),[0,3.11,c],.063,gold);
        m.cyl(.113,.049,.21,7,gold,0,2.96,c);
        for(const side of both)for(const a of both){
          const p=t=>[side*.16,3.65+t*3.47,c+a*(.442+.169*Math.sin(t*16))];
          for(let i=0;i<19;i++)m.beam(p(i/19),p((i+1)/19),.044,gold);
        }
      }
    }
    for(const c of [-2.74,0,2.74]){
      const height=c?5.68:6.46;
      const p=(i,s)=>{
        const a=i*TAU/24,r=(i%2?.41:.71);
        return [s,height+r*Math.sin(a)*(c?1.73:1),c+r*Math.cos(a)];
      };
      for(const s of fabric?[-.128,.128]:[0])
        for(let i=0;i<24;i++)m.beam(p(i,s),p(i+1,s),fabric?.032:.019,gold,{glow:NIGHT});
      if(!fabric){
        m.beam([0,7.31,c],[0,height, c],.015,iron);
        for(const s of both)m.beam([0,7.31,c+s*.89],[0,height,c+s*.54],.021,light);
      }
    }
  }
  function kiosk(m){
    const paint="#35574c",edge="#78927b";
    m.cyl(1.61,1.61,.47,8,shade,0,-.31);
    m.cyl(1.47,1.49,1.01,8,paint,0,.16);
    m.cyl(1.67,1.67,.12,8,woodBrown,0,1.17);
    m.cyl(1.96,1.74,.21,8,paint,0,2.68);
    m.cyl(1.79,1.79,.096,8,light,0,2.88);
    m.cyl(1.52,1.22,.41,16,edge,0,2.976);
    m.cyl(1.22,.68,.33,16,edge,0,3.38);
    m.cyl(.68,.12,.13,16,paint,0,3.71);
    m.blob(.119,.21,.119,shade,0,3.95,0);
    for(let i=0;i<8;i++){
      const a=i*TAU/8,x=Math.sin(a),z=Math.cos(a);
      m.cyl(.067,.057,1.53,6,paint,1.47*x,1.24,1.47*z);
      m.beam([x*1.52,2.98,z*1.52],[x*1.22,3.38,z*1.22],.026,paint);
      m.beam([x*1.22,3.38,z*1.22],[x*.68,3.71,z*.68],.025,paint);
      const b=a+TAU/16;
      m.pane(1.06,1.43,"#334545",1.33*Math.sin(b),1.27,1.33*Math.cos(b),{ry:b,trim:5});
      m.box(1.13,.078,.12,light,1.38*Math.sin(b),2.42,1.38*Math.cos(b),{ry:b});
    }
  }
  const woodBrown="#785238";
  function telephone(m){
    const red="#b82e2d";
    m.box(1.05,.38,1.05,iron,0,-.29);
    m.box(.936,2.29,.936,red,0,.09);
    m.box(1.02,.107,1.02,red,0,2.38);
    m.box(1.03,.16,1.03,red,0,2.48,0,{tx:.57,tz:.57});
    for(let j=0;j<4;j++){
      const a=j*TAU/4,[dx,dz]=turn(0,.473,a);
      m.pane(.76,1.76,"#40505a",dx,.307,dz,{ry:a,trim:5});
      m.pane(.84,.15,"#efdcba",dx,2.16,dz,{ry:a,glow:NIGHT});
      for(const s of both){
        const [x,z]=turn(s*.127,.493,a);
        m.box(.031,1.76,.046,red,x,.31,z,{ry:a});
      }
      for(let k=0;k<7;k++)m.box(.79,.034,.076,red,dx,.52+k*.22,dz,{ry:a});
    }
  }
  function republicWalk(){
    for(const u of [-117,-96,-75,-54,-33,-12,12,36,59,82,104,126,149]){
      furnishing(republic,u,0,m=>festa(m,u<-34));
    }
    for(const u of [-117,-96,-75])furnishing(republic,u,0,m=>{
      const h=groundH(...point(republic,u+21,0))-m.y;
      for(const s of both)m.wire([0,6.67,s*3.35],[21,6.67+h,s*3.35],2.39,"#206344",.094,24);
    });
    // Open iron balcony and arched ground-floor display lights near the
    // piano nobile, opposite the end bay of the vaulted shopping arcade.
    furnishing(republic,124.17,-5.74,m=>{
      m.box(18.1,7.28,.54,"#e7d9bd",0,-1.17,.208,{trim:1});
      for(const x of [-6,-2,2,6]){
        const y=groundH(...point(republic,x+124.17,-5.74))-m.y;
        const h=x===2?2.53:1.49;
        m.box(2.6,h,.139,"#3c4a43",x,y+2.28-h,.51);
        fan(m,x,y+2.28,.58,1.3,1.3,iron,20);
        arch(m,x,y+2.28,.59,1.28,.169,.25,14);
        for(let k=-3;k<=3;k++)m.box(.043,h,.059,"#242327",x+k*.355,y+2.28-h,.597);
      }
      m.box(18.21,.29,1.44,light,0,4.43,.97);
      for(let j=-8;j<=8;j++)m.beam([j,3.78,.49],[j,4.49,1.38],.155,stone);
      for(let k=-43;k<=43;k++)m.box(.031,1.16,.036,iron,k*.21,4.71,1.63);
      for(const y of [4.8,5.83])m.box(18.2,.072,.061,iron,0,y,1.63);
    });
    for(const u of [-71,-41,-9,55,99,112])for(const s of both){
      furnishing(republic,u,s*3.26,m=>{
        if(s<0){
          m.box(1.29,.81,.42,"#715640",0,.041,0,{trim:2});
          for(let j=0;j<3;j++)m.blob(.326,.36,.323,j===1?"#38552c":"#5a763b",j*.401-.401,.94,0);
        }else{
          m.box(.73,1.04,.099,"#b38352",0,.14,0);
          m.box(.637,.91,.103,"#273c39",0,.21,0);
          for(let j=0;j<6;j++)m.box(.42-.039*(j%3),.028,.113,light,0,.386+.105*j,0);
          for(const d of both)m.beam([d*.319,1.12,0],[d*.319,-.11,.42],.032,woodBrown);
        }
      },Math.PI/2);
    }
    furnishing(republic,6.5,6.09,kiosk);
    furnishing(republic,13.73,4.81,telephone);
    furnishing(republic,-27,-4.79,telephone);
    for(const [u,v] of [[-96,3.79],[-87,3.4],[-83,3.4],[-67,3.73],[-58,3.81],
      [-14,-4.73],[4.58,4.03],[8.68,4.12],[10.1,6.32],[48,5.35],[55,6.09],[64,5.71],[71,5.64]]){
      furnishing(republic,u,v,m=>patio(m,false));
      chairs(republic,u,v,.68,.52);
    }
    for(const u of [47,55,63,71])furnishing(republic,u,7.23,m=>{
      m.cyl(.043,.04,2.9,6,woodBrown);
      m.cyl(2.76,.19,.72,8,"#f2e5c7",0,2.32);
      for(let j=0;j<8;j++){
        const a=j*TAU/8;
        m.beam([0,2.95,0],[2.73*Math.cos(a),2.32,2.73*Math.sin(a)],.023,woodBrown);
      }
      m.cyl(.21,.21,.096,7,"#ffde9d",0,2.12,0,{glow:NIGHT});
    });
    for(const [u,v] of [[45,10.94],[58,11.2],[75,10.47],[51,-3.61],[67,-3.57]]){
      furnishing(republic,u,v,m=>{
        const h=v>0?5.93:4.37,r=v>0?3.41:1.62;
        m.cyl(.84,.81,.44,10,shade,0,-.14);
        m.cyl(.86,.87,.12,10,light,0,.27);
        m.cyl(.35,.209,h,8,"#645243");
        for(let j=0;j<5;j++){
          const a=u+j*2.4,x=r*.64*Math.sin(a),z=r*.61*Math.cos(a),y=h+hash2(u,j)*1.3;
          m.beam([0,h*.53,0],[x,y,z],.124,"#5e493e");
          m.blob(r,r*.71,r,j%2?"#344e2e":"#496933",x,y,z,{rough:.17,sway:22});
        }
      });
    }
    // Arcade opposite the shops, with a bay suspended above each pair
    // of piers and a dark reveal between the arch and the store window.
    for(let j=0;j<6;j++){
      const u=90.31+5.83*j,v=u<111?7.1-(u-90)*.04:6.29+(u-111)*.04;
      furnishing(republic,u,v,m=>{
        m.box(5.83,7.51,.26,stone,0,-.62,-.024,{trim:1});
        m.pane(4.4,3.92,"#313539",0,-.13,.134,{trim:5});
        fan(m,0,3.78,.2,2.22,2.22,iron,22);
        arch(m,0,3.78,.51,2.21,.45,.92);
        for(const s of both){
          m.box(.69,4.79,1.07,stone,s*2.55,-1,.42,{trim:1});
          m.box(.89,.44,1.29,light,s*2.55,3.45,.42);
          m.box(.83,.67,1.18,shade,s*2.55,-.11,.42);
        }
        m.box(5.83,.36,1.22,light,0,6.55,.41);
        m.box(5.83,.12,1.46,stone,0,6.91,.45);
      },Math.PI);
    }
  }
  // The shopfronts themselves belong to the houses (streets/shops.js).
  function shops(){
    // Rotating postcard racks at the souvenir shops.
    for(const u of [-61,-30,-17,102])furnishing(republic,u,-4.17,m=>{
      m.cyl(.26,.26,.077,8,iron);
      m.cyl(.045,.045,1.82,6,iron);
      for(let i=0;i<5;i++){
        const a=i*TAU/5;
        for(let j=0;j<7;j++){
          const x=.25+.008*j;
          m.box(.364,.175,.043,light,x*Math.cos(a),.37+j*.195,x*Math.sin(a),{ry:Math.PI/2-a});
          const c=["#547b96","#b58c60","#21767c","#ab4b35"][(i+j)%4];
          m.box(.316,.139,.047,c,(x+.021)*Math.cos(a),.389+j*.195,(x+.021)*Math.sin(a),{ry:Math.PI/2-a});
        }
      }
    });
  }
  function straitWalk(){
    // Rusticated return at the café corner, cut block-by-block around the
    // projecting traffic disc. The glazing behind it is part of the base lot.
    furnishing(strait,136.66,2.56,m=>{
      for(let j=0;j<14;j++){
        const x=j%2?.14:0;
        m.box(1.19+x,.411,.69,j%3?stone:shade,x/2,-.58+j*.428,.11,{trim:3});
      }
      m.box(2.84,3.54,.57,"#8d3231",-2.09,-.59,.08,{trim:2});
      m.box(1.79,2.84,.074,"#cbbea7",-2.09,-.33,.381);
      m.box(.068,.074,.64,iron,0,2.88,.49);
      for(let i=0;i<18;i++){
        const a=TAU*i/18,b=TAU*(i+1)/18;
        m.room(3,6);
        const k=m.v(0,2.91,1.09,163,39,47);
        for(const t of [a,b])m.v(0,2.91+.31*Math.sin(t),1.09+.31*Math.cos(t),194,39,43);
        m.t(k,k+1,k+2);m.t(k,k+2,k+1);
      }
      m.box(.046,.116,.54,"#f5eee3",0,2.85,1.09);
    },Math.PI);
    // The timber crossing spans the narrow section before the junction.
    furnishing(strait,28,1.03,m=>{
      m.box(4.43,.28,2.2,woodBrown,0,4.27,0,{trim:2});
      m.box(4.36,2.71,1.85,"#996b46",0,4.55,0,{trim:2});
      m.box(4.61,.21,2.23,woodBrown,0,7.26,0);
      for(const side of both){
        m.beam([side*2.06,3.33,0],[side*.98,4.33,0],.095,iron);
        for(const h of [4.55,5,7.08])m.box(4.49,.116,.12,woodBrown,0,h,side*.97);
        for(let j=-2;j<=2;j++){
          m.pane(.719,1.97,"#71898d",.822*j,5.1,side*.936,{ry:side<0?Math.PI:0,trim:5});
          m.box(.045,2.04,.055,woodBrown,.822*j,5.08,side*.972);
        }
        for(let k=0;k<4;k++)m.box(4.34,.063,.081,woodBrown,0,5.47+k*.42,side*.967);
      }
    },Math.PI/2);
    for(const [u,v] of [[-3,-.53],[2,-.46],[2.74,2.47],[7.12,2.39],[11,2.36],[20,-.39],[34,2.23],
      [138,-.38],[146,-.06],[153,.18]]){
      furnishing(strait,u,v,m=>patio(m,true));
      chairs(strait,u,v,.68,.83);
    }
    for(const [u,v,col] of [[5.06,3.12,"#973f2c"],[13.54,3.04,"#397664"],[22.7,2.96,"#62483a"],
      [10,-4.52,"#57452c"],[20.37,-1.07,"#453735"],[32,-1.04,"#61705e"]]){
      maltaShops.reserve(...point(strait,u,v),1.35,true);
      furnishing(strait,u,v,m=>{
        m.box(2.45,3.81,.21,stone,0,-.55,.09,{trim:1});
        m.box(1.88,3.04,.163,col,0,-.37,.213,{trim:2});
        for(const s of both){
          m.box(.134,3.62,.29,light,s*1.035,-.42,.21);
          m.box(.052,2.96,.064,shade,s*.895,-.23,.296);
          m.blob(.077,.079,.066,"#c2934f",s*.15,1.17,.331);
          for(let j=0;j<3;j++)m.box(.731,.059,.05,col,s*.47,.41+j*.86,.307);
        }
        m.box(.044,2.87,.045,woodBrown,0,-.18,.293);
        m.box(2.56,.203,.59,light,0,3.05,.18);
        m.pane(1.89,.31,"#2a3835",0,2.683,.212,{trim:5});
        if(u>9)gallery(m,0,5.15,.09,2.87,col,true);
      },v>0?Math.PI+.01:-.012);
    }
    for(const [u,v] of [[138,-1.19],[143,-.99],[148,-.74],[153,-.54]]){
      maltaShops.reserve(...point(strait,u,v),2.45);
      furnishing(strait,u,v,m=>{
        m.box(4.79,3.75,.19,"#642a27",0,-.81,.09,{trim:2});
        for(let j=-1;j<=1;j++)m.pane(1.44,2.41,"#313939",j*1.54,-.03,.202,{trim:5});
        m.box(4.93,.19,1.44,"#ebdfc4",0,2.69,.657);
        m.box(4.93,.23,.079,"#e7ddbe",0,2.51,1.35);
        for(const s of both){
          m.beam([s*2.25,2.27,.04],[s*2.25,2.72,1.27],.031,iron);
          m.cyl(.204,.291,.58,8,"#a5613d",s*1.99,-.15,.41);
          m.blob(.329,.492,.286,"#495e2f",s*1.99,.83,.41);
        }
      },-.042);
    }
    // Where the lane narrows, the café tables stagger along the opposite
    // walls. Keep a continuous walking strip between their chairs.
    for(const [u,v] of [[55.8,3.41],[59.2,3.43],[62.23,1.33],[65.25,1.48],
      [70.13,3.39],[73.1,3.39],[77.2,-.21],[82.51,.1],[86.29,3.43]]){
      chairs(strait,u,v,.69,.51);
      furnishing(strait,u,v,m=>{
        const paint=v>2?"#54767a":"#e5dcc7";
        m.box(.86,.064,.57,light,0,.763,0);
        for(const s of both){
          const x=s*.657;
          m.box(.068,.93,.068,iron,s*.345,-.16,0);
          m.box(.35,.072,.409,paint,x,.437,0);
          m.box(.054,.419,.404,paint,x+s*.15,.49,0);
          for(const a of both)for(const b of both)
            m.beam([x+a*.189,-.13,b*.179],[x+a*.13,.463,b*.156],.018,iron);
        }
        m.cyl(.063,.051,.139,6,woodBrown,0,.827,.12);
      });
    }
    for(const [u,v] of [[59.56,4.05],[69.79,4.11],[76.51,-1.04]]){
      maltaShops.reserve(...point(strait,u,v),2.5);
      furnishing(strait,u,v,m=>{
        m.box(4.86,3.78,.311,"#492c25",0,-.57,.123,{trim:2});
        m.pane(4.39,1.76,"#ad6638",0,.91,.305,{trim:5,glow:NIGHT});
        m.box(4.49,.13,.43,woodBrown,0,.87,.43);
        m.box(4.98,.236,1.11,"#ad3c25",0,2.82,.52);
        m.box(4.93,.186,.09,"#ce5940",0,2.67,1.03);
        for(const s of both){
          m.box(.121,3.51,.21,iron,s*2.3,-.47,.31);
          m.box(.108,1.78,.122,woodBrown,s*.726,.91,.34);
          m.box(1.94,.051,.049,"#ffbe67",s*1.09,2.75,.69,{glow:NIGHT});
        }
        for(let j=-7;j<=7;j++)m.cyl(.058,.045,.15+.16*hash2(j,u),5,j%2?shade:light,j*.269,1.01,.407);
      },v>2?Math.PI:-.057);
    }
    for(const [u,v] of [[14,3.02],[33,-1.04],[61,4.12],[92,4.3],[119,4.55],[159,3.04]]) {
      const [a,b]=point(strait,u,v>0?v-.88:v+.88);
      W3D.streetLamp(a,groundH(a,b)+3.4,b);
      furnishing(strait,u,v,m=>{
        m.beam([0,3.89,0],[0,3.89,.94],.038,iron);
        m.beam([0,3.41,0],[0,3.89,.64],.029,iron);
        m.cyl(.21,.068,.19,6,iron,0,3.67,.88);
        m.cyl(.14,.201,.36,6,"#ffdc97",0,3.31,.88,{glow:NIGHT});
        m.cyl(.076,.163,.105,6,iron,0,3.21,.88);
        for(const s of both)m.beam([s*.13,3.28,.88],[s*.18,3.72,.88],.013,iron);
      },v>0?Math.PI:0);
    }
  }
  function ursulaWalk(){
    // Projecting pale stone surrounds, iron fans and panelled timber doors.
    for(const [i,u] of [7.9,12,18.4,24.3,30.1,36.2,41.1,49.1,55.4,63.1,70.1,77].entries()){
      const v=u<16?-3.16:u<46?-3.19+(u-16)*.014:-2.78-(u-46)*.006;
      const col=["#b6b0a3","#517167","#614839","#a3947e"][i%4];
      maltaShops.reserve(...point(ursula,u,v),1.35,true);
      furnishing(ursula,u,v,m=>{
        m.box(2.49,4.31,.32,light,0,-.58,.09,{trim:1});
        m.box(1.65,2.85,.13,col,0,-.37,.26,{trim:2});
        arch(m,0,2.49,.25,.81,.251,.27,11);
        for(let j=-8;j<=8;j++){
          const dx=j*.095,top=Math.sqrt(.81**2-dx**2);
          m.box(.098,top,.052,iron,dx,2.49,.288);
          if(j%2===0)m.beam([0,2.49,.342],[dx,2.49+top,.342],.012,light);
        }
        for(const s of both){
          m.box(.253,2.89,.36,stone,s*.941,-.39,.17);
          for(let j=0;j<3;j++){
            m.pane(.68,.68,"#544b40",s*.403,.231+j*.757,.338,{trim:2});
            m.pane(.608,.613,col,s*.403,.266+j*.757,.344,{trim:2});
          }
          m.blob(.048,.056,.059,"#977148",s*.172,1.15,.398);
        }
        m.box(1.91,.34,.54,stone,0,-.214,.26);
        m.box(2.64,.16,.61,light,0,3.59,.206);
        if(i%2)gallery(m,0,4.19,.041,3.33,i===3?light:col,true);
      });
    }
  }
  function build() {
    gardens();gateBridge();gateStairs();elmo();rimWall(bastion,()=>12,12.5,true);siegeBell();republicWalk();shops();straitWalk();ursulaWalk();
    // The house banner hangs from a pole beside the door.
    W3D.put(...point(palace,0,0),m=>{
      const at=[m.x+m.ox,m.y,m.z+m.oz,m.ry];
      m.beam([-1.75,5.55,0],[-1.75,5.7,2.2],.028,"#d9d5cb");
      const cloth=m.n;
      m.box(.03,2.32,1.28,"#e2b738",-1.75,3.3,1.35);
      m.box(.036,2.16,1.12,"#f5f3ee",-1.75,3.38,1.35);
      for(const s of both) {
        m.blob(.02,.2,.1,"#8b6a35",-1.75+s*.012,5.18,1.35+s*.18,{rough:.2});
        m.blob(.02,.13,.12,"#3b3d58",-1.75+s*.014,5.16,1.35,{rough:.1});
      }
      for(const s of both) {
        m.at(...at.slice(0,3),at[3]+s*Math.PI/2);
        for(const [t,y,h] of [["CASA",4.6,.15],["ROCCA",4.34,.15],["PICCOLA",4.08,.15],["OPEN",3.55,.19]])
          letters(m,t,-s*1.35,y,-s*1.75+.024,h,"#3f4180");
        m.box(.7,.02,.004,"#8c8dae",-s*1.35,3.93,-s*1.75+.022);
      }
      m.at(...at);
      // It hangs from its upper edge and swings a little, letters and all.
      for(let k=cloth;k<m.n;k++) m.lit[4*k+3]=Math.max(0,Math.min(1,(5.62+35-m.pos[3*k+1])/2.32))*125;
    },null,{y:35,ry:palace[2]});
  }
  // Siege Bell War Memorial. +u runs north along the shore, +v out to sea.
  // The paved terrace is a deck above the sloping ground, inside its walls.
  const bell=[43220,22459.2,1.8255], bellDeck=9.2, bellRise=4;
  function octagon(m,r,h,y,col,tag=0) {
    // Flat sides face the four axes.
    const k=[],R=r/Math.cos(Math.PI/8),rgb=rgbOf(col);
    for(let i=0;i<8;i++) k.push([R*Math.cos((i+.5)*Math.PI/4),R*Math.sin((i+.5)*Math.PI/4)]);
    for(let i=0;i<8;i++) {
      const [a,b]=k[i],[c,d]=k[(i+1)%8],f=m.n;
      m.room(4,6);
      for(const q of [[a,y,b],[a,y+h,b],[c,y+h,d],[c,y,d]]) m.v(...q,...rgb,tag);
      m.t(f,f+1,f+2);m.t(f,f+2,f+3);
    }
    const f=m.n;
    m.room(9,24);m.v(0,y+h,0,...rgb,24);
    for(const [a,b] of k) m.v(a,y+h,b,...rgb,24);
    for(let i=0;i<8;i++) m.t(f,f+1+(i+1)%8,f+1+i);
  }
  // Disc seen from below.
  function soffit(m,y,r0,r1,n,col) {
    const rgb=rgbOf(col),f=m.n;
    m.room(2*n,6*n);
    for(let i=0;i<n;i++) for(const r of [r0,r1]) m.v(r*Math.cos(i*TAU/n),y,r*Math.sin(i*TAU/n),...rgb,24);
    for(let i=0;i<n;i++) {
      const a=f+2*i,b=f+2*((i+1)%n);
      m.t(a,a+1,b+1);m.t(a,b+1,b);
    }
  }
  function ironPanel(m,a,b,near) {
    // Two rails, end posts and a ring over crossed bars.
    const col="#23262a",p=(t,y)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)+y,lerp(a[2],b[2],t)];
    for(const y of [.1,1.02]) m.beam(p(0,y),p(1,y),.024,col);
    for(const t of [0,1]) m.beam(p(t,0),p(t,1.08),.028,col);
    if(!near) return;
    m.beam(p(0,.1),p(1,1.02),.011,col);
    m.beam(p(0,1.02),p(1,.1),.011,col);
    const w=Math.min(.36,.3*Math.hypot(b[0]-a[0],b[2]-a[2]))/Math.hypot(b[0]-a[0],b[2]-a[2]);
    for(let i=0;i<12;i++) {
      const q=k=>p(.5+w*Math.cos(k*TAU/12),.56+.34*Math.sin(k*TAU/12));
      m.beam(q(i),q(i+1),.011,col);
    }
  }
  function bellTemple(m,near) {
    const pale="#ecd3a6",warm="#dfbf8c",n=near?48:20,treads=23,run=.26,riser=bellRise/24;
    octagon(m,5.5,bellRise-.14,0,"#e0c08c",8);
    octagon(m,5.58,.14,bellRise-.14,pale);
    for(const s of both) {
      for(let i=0;i<treads;i++) {
        const top=bellRise-(i+1)*riser;
        m.box(run+.01,top,2.9,i%2?"#e2c492":"#dfc08c",s*(5.5+(i+.5)*run),0,0,{trim:1});
        if(near) m.box(run+.035,.05,2.94,pale,s*(5.5+(i+.5)*run),top-.045,0);
      }
      const end=5.5+treads*run;
      for(const d of both) for(let i=0;i<5;i++) {
        const q=t=>[s*lerp(5.5,end,t),lerp(bellRise,riser,t),d*1.38];
        ironPanel(m,q(i/5),q((i+1)/5),near);
      }
      // Small square openings and the dedication plaques.
      for(const d of both) {
        const a=s*d*Math.PI/4;
        m.box(.46,.5,.1,"#2e2a24",s*5.48*Math.SQRT1_2,2.45,d*5.48*Math.SQRT1_2,{ry:s>0?d>0?a:Math.PI/4*3:d>0?-Math.PI/4:Math.PI/4*5});
        if(near) for(let j=0;j<4;j++) m.box(.62,.34,.04,"#f1ece0",s*(6.1+(j%2)*.8),1.15+Math.floor(j/2)*.55,d*1.46);
      }
    }
    // Rail on six sides, open at the head of the two flights.
    const R=5.38/Math.cos(Math.PI/8),corner=i=>[R*Math.cos((i+.5)*Math.PI/4),bellRise,R*Math.sin((i+.5)*Math.PI/4)];
    for(let i=0;i<8;i++) {
      const a=corner(i),b=corner(i+1),q=t=>a.map((v,k)=>lerp(v,b[k],t));
      if(i===3||i===7) {
        ironPanel(m,q(0),q(.18),false);ironPanel(m,q(.82),q(1),false);
      } else for(let j=0;j<3;j++) ironPanel(m,q(j/3),q((j+1)/3),near);
    }
    const y=bellRise, prev=[m.x+m.ox,m.y,m.z+m.oz,m.ry];
    for(let i=0;i<10;i++) {
      // Ten square piers on flared feet, each turned to face the centre.
      const a=(i+.25)*TAU/10,[u,v]=[3.55*Math.sin(a),3.55*Math.cos(a)];
      m.box(1.16,1.55,1.2,"#e3c492",u,y,v,{ry:a,tx:.84,tz:.86,trim:1});
      m.box(.88,6.46,.94,i%3?"#e6c896":warm,u,y+1.55,v,{ry:a,trim:1});
      m.box(1.06,.12,1.12,pale,u,y+7.88,v,{ry:a});
      m.box(1.22,.2,1.26,pale,u,y+8,v,{ry:a});
    }
    const top=y+8.2;
    soffit(m,top,2.75,4.06,n,"#cfae7a");
    soffit(m,top+.02,0,2.76,n,"#4b4033");
    m.cyl(4.06,4.06,.34,n,pale,0,top);
    m.cyl(4.1,4.22,.1,n,pale,0,top+.34);
    m.cyl(4.22,4.1,.12,n,pale,0,top+.44);
    m.cyl(4.02,4.02,1.2,n,"#e6c897",0,top+.56,0,{glow:8});
    m.cyl(4.08,4.3,.16,n,pale,0,top+1.76);
    m.cyl(4.36,4.54,.2,n,pale,0,top+1.92);
    m.cyl(4.54,4.46,.12,n,"#cdb58c",0,top+2.12);
    m.cyl(4.42,3.4,.28,n,"#e8dcc0",0,top+2.24);
    m.cyl(3.4,1.9,.24,n,"#ebe0c6",0,top+2.52);
    m.cyl(1.9,.02,.12,n,"#eee4cc",0,top+2.76);
    // The bell hangs from a steel yoke with a rope wheel at one side.
    const bronze="#4d4a38",steel="#2a2c2d",lip=y+3.95,q=near?32:12;
    const profile=[[1.27,0],[1.29,.1],[1.13,.32],[.98,.72],[.88,1.2],[.8,1.66],[.74,1.86],[.5,2.06],[.2,2.12]];
    for(let i=1;i<profile.length;i++) {
      const [r,h]=profile[i-1],[t,k]=profile[i];
      m.cyl(r,t,k-h,q,i%3?bronze:"#565440",0,lip+h,0,{cap:i===profile.length-1});
    }
    soffit(m,lip+.02,0,1.26,q,"#17160f");
    m.beam([0,lip+.3,0],[.05,lip-.4,0],.07,steel);
    m.blob(.2,.24,.2,steel,.05,lip-.42,0,{rough:0});
    m.box(.5,.55,5.2,steel,0,lip+2.12,0);
    for(const s of both) {
      m.box(.34,top-lip-2.4,.34,steel,0,lip+2.4,s*2.2);
      m.beam([0,lip+2.2,s*.5],[0,lip+1.7,s*.86],.06,steel);
    }
    const rope=k=>[1.42*Math.cos(k*TAU/24),lip+2.35+1.42*Math.sin(k*TAU/24),1.62];
    for(let i=0;i<24;i++) m.beam(rope(i),rope(i+1),.05,steel);
    if(near) {
      for(let i=0;i<3;i++) m.beam(rope(i*4),rope(i*4+12),.032,steel);
      for(const [r,h] of [[1.2,.24],[.91,1.12],[.82,1.6]]) m.cyl(r+.012,r+.004,.045,q,"#6a6850",0,lip+h,0,{cap:false});
    }
    m.at(...prev);
  }
  // A shrouded bronze figure on a bier, carried out over the sea wall.
  function bellFigure(m) {
    const bronze="#5d6a58",dark="#4a4038";
    m.box(6.4,.62,3.1,"#e0c594",0,.72,0,{trim:3});
    m.box(6.2,.8,2.7,stone,0,-.08,-.1,{trim:1});
    for(const [w,h,d] of [[5.2,-.5,2.3],[4,-.95,1.6],[2.8,-1.4,.9]]) m.box(w,.46,d,"#d9bb88",0,h,d/2-1.2,{trim:3});
    m.box(5.6,.2,2.1,dark,0,1.34);
    m.box(5.3,.16,1.8,"#5a4a3f",0,1.54);
    // Head, chest, folded arms, knees and feet show as swells under one
    // sheet, whose hem spreads flat over the bier.
    const body=[[-2.35,.06,.12],[-2.2,.25,.3],[-1.95,.33,.36],[-1.7,.25,.36],[-1.45,.33,.68],[-1,.43,.74],[-.5,.44,.68],
      [0,.33,.6],[.5,.32,.57],[1,.38,.52],[1.4,.3,.46],[1.8,.26,.42],[2.05,.42,.38],[2.22,.45,.33],[2.35,.1,.18]];
    const n=16,k=m.n,rgb=rgbOf(bronze);
    m.room(body.length*(n+1),(body.length-1)*n*6);
    for(const [i,[u,h,w]] of body.entries()) for(let q=0;q<=n;q++) {
      const a=Math.PI*q/n,c=Math.cos(a),fold=.045*Math.sin(q*2.4+i*.9)*Math.abs(c);
      const t=.84+.2*Math.sin(q*2.4+i*.9)+.1*hash2(i,q);
      m.v(u,1.68+h*Math.pow(Math.sin(a),.72)+fold,w*c*(1+.22*(1-Math.sin(a)))+fold,rgb[0]*t,rgb[1]*t,rgb[2]*t,0);
    }
    for(let i=1;i<body.length;i++) for(let q=0;q<n;q++) {
      const a=k+(i-1)*(n+1)+q,b=k+i*(n+1)+q;
      m.t(a,b,a+1);m.t(a+1,b,b+1);
    }
  }
  function siegeBell() {
    const [x,z,ry]=bell,at=(u,v)=>point(bell,u,v);
    rimWall([[8,-9],[-25,-9],[-28,-5],[-27,6],[-14,9.2],[17,9.2],[17,-9],[14,-9]].map(([u,v])=>at(u,v)),
      ()=>bellDeck,10.5,true,3.9);
    for(const [a,b,c,d] of [[-25,8,-9,9.2],[14,17,-9,9.2],[8,14,-6.9,9.2],[-27.6,-25,-5,6]])
      W3D.plat(...at((a+b)/2,(c+d)/2),b-a,d-c,ry,bellDeck);
    const outside=(u,v)=>u<-24.6&&(v<-6||v>6)||u<-13&&v>9.2+(u+14)*.246-.3||u>8&&u<14&&v<-6.9;
    W3D.put(x,z,m=>{
      for(let j=0;j<18;j++) for(let i=0;i<28;i++) {
        const u=-26.4+i*1.6+(j%2)*.5,v=-8.3+j;
        if(u>16.4||outside(u,v)||Math.max(Math.abs(u),Math.abs(v),(Math.abs(u)+Math.abs(v))*Math.SQRT1_2)<4.8) continue;
        m.floor(1.585,.985,["#cdbd9d","#d6c8a9","#c3b292"][Math.floor(hash2(i,j)*3)],u,.055,v,{trim:3});
      }
    },m=>m.box(42,.1,17.6,"#cbbb9b",-4,-.05,.1,{trim:3}),{ry,y:bellDeck});
    // Broad steps from the pavement, over the low roadside wall.
    const foot=groundH(...at(11,-12.4)),count=Math.max(4,Math.ceil((bellDeck-foot)/.17)),run=5.4/count,rise=(bellDeck-foot)/count;
    W3D.put(...at(11,-9.6),m=>{
      for(let i=0;i<count;i++) {
        const top=-(bellDeck-foot)+(i+1)*rise;
        m.box(6,3+top+4,run+.01,i%2?"#d2bd95":"#cbb58c",0,-7,-2.7+(i+.5)*run,{trim:1});
        m.box(6.02,.05,run+.04,"#e2d0aa",0,top-.045,-2.7+(i+.5)*run-.015);
      }
      for(const s of both) {
        m.box(.55,8,3.4,stone,s*3.25,-7,-1,{trim:1});
        m.box(.7,.14,3.55,light,s*3.25,1,-1);
        m.box(.55,8,1.9,stone,s*3.25,-7,1.75,{trim:1});
        m.box(.7,.14,1.95,light,s*3.25,1,1.75);
      }
    },null,{ry,y:bellDeck});
    for(let i=0;i<count;i+=2) W3D.plat(...at(11,-12.3+(i+1)*run),6,2*run+.04,ry,foot+Math.min(count,i+2)*rise-(i+2<count?rise/2:0));
    for(const s of both) W3D.block(...at(11+s*3.25,-9.6),.5,5.4,ry,foot-2,bellDeck+1.1,false);
    W3D.put(x,z,m=>bellTemple(m,true),m=>bellTemple(m,false),{ry,y:bellDeck});
    const top=bellDeck+bellRise;
    for(let i=0;i<4;i++) {
      const a=ry+i*Math.PI/4;
      W3D.plat(x,z,11,4.5,a,top);
      W3D.block(x,z,10.9,4.4,a,bellDeck-2,top);
    }
    for(let i=0;i<8;i++) if(i!==3&&i!==7) {
      const a=(i+1)*Math.PI/4;
      W3D.block(...at(5.4*Math.cos(a),5.4*Math.sin(a)),.12,4.5,ry-a,top,top+1.05,false);
    }
    for(let i=0;i<10;i++) {
      const a=(i+.25)*TAU/10;
      W3D.block(...at(3.55*Math.sin(a),3.55*Math.cos(a)),1.1,1.1,ry+a,top,top+8.2,false);
    }
    for(const s of both) {
      for(let i=0;i<12;i++) {
        const u=s*(5.5+(2*i+1)*.26),h=top-(2*i+1.5)*bellRise/24;
        W3D.plat(...at(u,0),.56,2.7,ry,h);
        for(const d of both) W3D.block(...at(u,d*1.42),.54,.14,ry,bellDeck-1,h+1.05,false);
      }
      for(const d of both) W3D.block(...at(s*5.4,d*1.85),.12,.85,ry,top,top+1.05,false);
    }
    const [a,b]=at(-20.5,8.6);
    W3D.put(a,b,m=>bellFigure(m),m=>{m.box(6.4,1.4,3.1,"#e0c594");sweep(m,[[-2.3,1.9,0,.3,.4],[-1,2,0,.4,.7],[2.3,1.9,0,.3,.4]],"#5d6a58",6);},{ry:ry-.24,y:bellDeck});
    W3D.block(a,b,6.4,3.1,ry-.24,bellDeck-1,bellDeck+1.7,false);
    for(const u of [-12,14.5]) {
      const [a,b]=at(u,7.6);
      W3D.put(a,b,m=>{
        m.cyl(.1,.06,3.3,8,iron);
        m.box(.3,.4,.3,"#e9dcb8",0,3.3,0,{glow:NIGHT,tx:1.2,tz:1.2});
        m.box(.44,.1,.44,iron,0,3.7,0,{tx:.5,tz:.5});
      },null,{y:bellDeck});
      W3D.round(a,b,.14,3,bellDeck);
    }
  }
  // Entrance of Fort St Elmo and the grain stores in front of it. Two stone
  // piers with ball finials carry iron gates in a low loopholed wall. The
  // arched gate behind stands in the notch between two bastions.
  const elmoGate=[43226,22046,0];
  // Retaining wall with a parapet, and the paving over the hidden drop behind
  // it, in short lengths that follow the tilt of the ground. The terrace lies
  // to the left of the line. A bastion also gets a round cordon. The strip of
  // paving has to reach over the whole drop, which the grid of the ground
  // spreads over two or three metres more than the slope itself.
  function rimWall(rim,top,deep,cordon=false,strip=6.4) {
    for(let i=1;i<rim.length;i++) {
      const [a,b]=rim[i-1],[c,d]=rim[i],len=Math.hypot(c-a,d-b),count=Math.ceil(len/(cordon?7:4)),w=len/count;
      const ry=-Math.atan2(d-b,c-a),paved=.035;
      for(let j=0;j<count;j++) {
        const f=(j+.5)/count,x=a+(c-a)*f,z=b+(d-b)*f,y=top(x,z);
        const at=(u,v)=>{const [p,q]=turn(u,v,ry);return [x+p,z+q];};
        function length(m) {
          const cor=[[-w/2-.05,-strip],[w/2+.05,-strip],[w/2+.05,0],[-w/2-.05,0]].map(([u,v])=>[u,top(...at(u,v))-y+paved,v]);
          const f=m.n;
          m.room(4,6);
          for(const q of cor) m.v(...q,...rgbOf("#b3a89a"),24);
          m.t(f+3,f+2,f+1);m.t(f+3,f+1,f);
          if(cordon) {
            m.box(w+.06,deep,2.6,stone,0,-deep,-.55,{trim:1,tz:.55});
            m.beam([-w/2-.05,-.14,.24],[w/2+.05,-.14,.24],.2,"#cfae7c");
          } else m.box(w+.06,deep+.05,.8,stone,0,-deep,.1,{trim:1,tz:.8});
          m.box(w+.06,.92,.5,"#dcb67c",0,.02,.1,{trim:1});
          m.box(w+.08,.14,.66,light,0,.92,.1);
        }
        W3D.put(x,z,length,cordon?length:null,{ry,y});
        const end=i===1&&!j?-1:i===rim.length-1&&j===count-1?1:0;
        if(end && y-groundH(...at(end*w/2,-1.5))>.5)
          W3D.put(x,z,m=>m.box(.4,4.5,strip,stone,end*(w/2-.2),-4.5,-strip/2,{trim:1}),null,{ry,y});
        // The paving may lean, so the platform under it leans the same way.
        const mid=at(0,-strip/2),ku=(top(...at(1,0))-y),kv=(top(...at(0,1))-y);
        W3D.ramp(...mid,w+.1,strip,ry,top(...mid)+paved,ku,kv);
        // Nobody walks in under the paving where the wall ends.
        const low=(Math.abs(ku)*w+Math.abs(kv)*strip)/2;
        W3D.block(...mid,w+.1,strip,ry,y-deep,top(...mid)+paved-low,false);
        W3D.block(...at(0,.1),w+.1,.7,ry,y-deep,y+1.05,false);
      }
    }
  }
  function elmo() {
    const top=granaryTop, [gx,gz]=elmoGate, gy=top(gx,gz);
    rimWall([...granary.slice(2),[43263.4,22105.6],[43263.8,22087]],top,7.5);
    // Round stone lids of the underground stores, in staggered rows.
    const lids=[];
    for(let j=0;j<8;j++) for(let i=0;i<11;i++) {
      const u=(i+(j%2)/2)*7.6,v=j*6.5, x=43194+.86*u+.05*v,z=22054+.2*u+v;
      if(granaryInset(x,z)<4.6||x>43254||Math.abs(x-gx)<3.2&&z<22090) continue;
      lids.push([x,z,top(x,z),hash2(i,j)]);
    }
    for(let i=0;i<lids.length;i+=6) {
      const row=lids.slice(i,i+6),[cx,cz]=row[0];
      W3D.put(cx,cz,m=>{
        for(const [x,z,y,k] of row) {
          const c=k<.5?"#cbbd9f":"#bdae90";
          m.cyl(1.28,1.2,.2,20,"#b3a487",x-cx,y-.05,z-cz);
          m.cyl(.86,.8,.27,20,c,x-cx,y+.14,z-cz);
          m.cyl(.3,.28,.045,12,"#a39479",x-cx,y+.41,z-cz);
        }
      },m=>{
        for(const [x,z,y] of row) m.cyl(1.1,.9,.35,8,"#c1b293",x-cx,y,z-cz);
      },{y:0});
      // The rounds carry Emma, the square on the upper one carries the people.
      for(const [x,z,y] of row) {
        W3D.round(x,z,1.28,.2,y-.05);
        W3D.round(x,z,.86,.46,y-.05);
        W3D.plat(x,z,1.2,1.2,0,y+.41);
      }
    }
    // Low wall in level steps, with cross-shaped loopholes in relief.
    for(const [a,c] of [[43198.6,43223.2],[43228.8,43256.2]]) {
      const count=4,w=(c-a)/count;
      for(let j=0;j<count;j++) {
        const x=a+(j+.5)*w,y=top(x,gz),col=a<gx?"#d4ae76":"#e0ba7c";
        W3D.put(x,gz,m=>{
          m.box(w+.02,4.2,.62,col,0,-1.3,0,{trim:1});
          m.box(w+.06,.12,.78,light,0,2.62);
          m.box(w+.06,.15,.92,light,0,2.9);
          m.box(w+.04,.16,.5,stone,0,3.05,0,{tz:.5});
          for(let i=0;i<Math.floor(w/.3);i++) m.box(.13,.13,.12,light,(i+.5)*.3-w/2,2.76,.36);
          for(const u of [-.375,-.125,.125,.375]) {
            const q=u*w;
            for(const [p,h,r] of [[.16,.62,0],[.6,.17,.22]]) m.box(p+.12,h+.1,.07,light,q,1.52+r,.32);
            m.box(.12,.56,.02,"#4a3d2c",q,1.6,.36);
            m.box(.5,.1,.02,"#4a3d2c",q,1.8,.36);
          }
        },m=>m.box(w+.02,4.4,.62,col,0,-1.3,0,{trim:1}),{y});
        W3D.block(x,gz,w,.62,0,y-1.3,y+3.1);
      }
    }
    function gatePiers(m,near) {
      for(const s of both) {
        const x=s*2.1;
        m.box(1.44,.5,1.44,light,x,-.35,0,{trim:3});
        m.box(1.2,3.5,1.2,"#dcaf74",x,.15,0,{trim:1});
        m.box(1.36,.14,1.36,light,x,2.62);
        m.box(1.5,.16,1.5,light,x,3.6);
        m.box(1.66,.13,1.66,light,x,3.76);
        m.box(1.24,.34,1.24,stone,x,3.89,0,{trim:3});
        m.box(1.2,.46,1.2,light,x,4.23,0,{tx:.52,tz:.52,trim:3});
        m.cyl(.2,.24,.16,12,light,x,4.68,0);
        m.blob(.38,.38,.38,"#dfc79c",x,5.18,0,{rough:0});
        if(near) {
          m.box(.66,.72,.05,light,x,1.7,.61);
          m.box(.5,.56,.05,"#bd9763",x,1.78,.63);
          m.blob(.16,.2,.05,light,x,2.06,.67,{rough:.05});
          m.box(.32,.05,.05,light,x,2.3,.67);
        }
        // Iron leaves stand half open.
        const hinge=[s*1.46,0,.05],a=s*1.05;
        const p=(t,y)=>[hinge[0]-s*1.38*t*Math.cos(a),y,hinge[2]-1.38*t*Math.abs(Math.sin(a))];
        for(const y of [.14,1.05,2.05]) m.beam(p(0,y),p(1,y+(y>2?.36:0)),.026,"#221e1b");
        for(let i=0;i<=(near?11:4);i++) {
          const t=i/(near?11:4);
          m.beam(p(t,.08),p(t,2.2+.36*t),i%11?.011:.028,"#221e1b");
        }
      }
      // Lantern on a scrolled iron arch between the piers.
      for(let i=0;i<12;i++) {
        const q=k=>[-1.5+3*k/12,3.02+.42*Math.sin(Math.PI*k/12),0];
        m.beam(q(i),q(i+1),.024,"#221e1b");
      }
      m.beam([-1.5,2.82,0],[1.5,2.82,0],.02,"#221e1b");
      m.box(.24,.32,.24,"#e7a869",0,3.5,0,{glow:NIGHT,tx:1.3,tz:1.3});
      m.box(.36,.16,.36,"#221e1b",0,3.82,0,{tx:.3,tz:.3});
    }
    W3D.put(gx,gz,m=>gatePiers(m,true),m=>gatePiers(m,false),{y:gy});
    for(const s of both) W3D.block(gx+s*2.1,gz,1.3,1.3,0,gy-1,gy+4.6);
    // Inner gate: coats of arms, the watching eye and a small crown.
    const face=[43229.6,22019.6,-.115],y=top(face[0],face[1]);
    W3D.put(face[0],face[1],m=>{
      // The wall leans back .085 m per metre, so each relief sits deeper.
      const lean=h=>.07-.085*h;
      const wood="#2b2620";
      m.box(3.5,2.7,.1,wood,0,-.1,.09,{trim:2});
      fan(m,0,2.6,.145,1.75,.95,wood);
      for(let i=-4;i<=4;i++) m.box(.03,2.7,.03,"#171412",i*.36,0,.15);
      const q=(t,r)=>[(1.75+r)*Math.cos(t*Math.PI),2.6+(.95+r)*Math.sin(t*Math.PI),.1];
      for(let i=0;i<13;i++) m.beam(q((i+.06)/13,.24),q((i+.94)/13,.24),.27,i%2?"#d9c199":"#e6d1aa");
      for(const s of both) m.box(.5,2.7,.5,"#dcc59c",s*2,-.1,-.02,{trim:1});
      m.box(.4,.55,.24,light,0,3.75,.02);
      for(let i=-2;i<=2;i++) m.blob(.07,.11,.07,"#e9d6b0",i*.13,4.44-.03*Math.abs(i),lean(4.44)+.08,{rough:0});
      m.box(.68,.09,.16,"#e9d6b0",0,4.28,lean(4.28)+.06);
      m.blob(.5,.27,.07,"#e4cfa6",0,5.55,lean(5.55)+.02,{rough:0});
      m.blob(.17,.17,.08,"#c4a677",0,5.55,lean(5.55)+.07,{rough:0});
      m.blob(.07,.07,.05,"#54432e",0,5.55,lean(5.55)+.14,{rough:0});
      for(let i=0;i<8;i++) {
        const t=.25+i*.38,k=r=>[r*.52*Math.cos(t),5.6+r*.31*Math.sin(t),lean(5.8)+.04];
        m.beam(k(1),k(1.28),.016,"#a88a5e");
      }
      for(const [x,h] of [[-1.05,.36],[0,.48],[1.05,.36]]) {
        m.blob(h*.86,h*1.18,.09,"#dbc297",x,7.2,lean(7.2)+.02,{rough:.12});
        m.blob(h*.52,h*.7,.09,"#c6a676",x,7.14,lean(7.2)+.08,{rough:.05});
        m.box(h*1.1,.1,.12,light,x,7.2+h*1.05,lean(7.6)+.05);
      }
    },null,{ry:face[2],y});
  }

  return {prepare,draw,roof,gateFront,level,granaryLevel,paving,fountain,triton,memorial,build,letters};
})();
