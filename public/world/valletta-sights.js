// Valletta. Coordinates are metres east and south, rotations about local Y.
// Reference photographs, measured outlines and approximations in docs/MALTA-VALLETTA.md.
"use strict";
const vallettaSights=(()=>{
  const stone="#daba8a", light="#efdab4", shade="#b99b73", iron="#363838", both=[-1,1];
  const gate=[42394.1,22626.1,-.946], palace=[42945,22214.1,-2.472];
  const terrace=[42681.5,22790.3,1.091];
  function point([x,z,ry],u,v) {
    const [dx,dz]=turn(u,v,ry);
    return [x+dx,z+dz];
  }
  function level(x,z,h) {
    const d=Math.hypot(x-42316.3,z-22686.4);
    // The plaza is nearly level. Suppress roof-contaminated elevation
    // samples, then meet the 49 m bridge along the central approach.
    if(d<83) {
      const [u,v]=turn(x-gate[0],z-gate[1],-gate[2]);
      const ramp=46+3*smooth(26,67,d)*(1-smooth(9,39,Math.abs(u)))*(1-smooth(76,97,v));
      const plaza=lerp(ramp,h,smooth(44,83,d));
      if(v>=41 || Math.abs(u)>60)return plaza;
      h=plaza;
    }
    if(Math.abs(x-gate[0])<72 && Math.abs(z-gate[1])<78) {
      const [u,v]=turn(x-gate[0],z-gate[1],-gate[2]);
      // Bridge deck across the ditch between the two bastions.
      const height=49-14*smooth(5,11,Math.abs(u))*smooth(1,6,v)*(1-smooth(32,39,v));
      return lerp(height,h,smooth(0,18,Math.max(Math.abs(u)-42,v-39,-v-21)));
    }
    if(Math.abs(x-42661)<94 && Math.abs(z-22770)<90) {
      const [u,v]=turn(x-terrace[0],z-terrace[1],-terrace[2]);
      const height=33-7*smooth(-1,1,v)-20*smooth(21,25,v);
      return lerp(height,h,smooth(0,14,Math.max(Math.abs(u)-31,v-23,-v-47)));
    }
    if(Math.abs(x-43153)<50 && Math.abs(z-22479)<46)
      return lerp(12,h,smooth(33,43,Math.hypot(x-43153,z-22479)));
    if(Math.abs(x-42945)<34 && Math.abs(z-22214)<34) {
      const [u,v]=turn(x-42945,z-22214,-palace[2]);
      return lerp(35+.092*u,h,smooth(0,10,Math.max(Math.abs(u)-15,v-6,-v-5)));
    }
    return h;
  }
  function paving(g,x,z) {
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
      g.fillStyle="#ff0080";g.fillRect(-32,-23,64,45);g.restore();
    }
    if(Math.abs(x-42350)>350 || Math.abs(z-22650)>340) return;
    g.save();g.fillStyle="#ff0080";
    g.beginPath();g.arc(42316.3,22686.4,34,0,TAU);g.fill();
    tritonPlaza.paving(g,x,z);
    g.translate(gate[0],gate[1]);g.rotate(-gate[2]);
    g.fillRect(-5,-32,10,117);g.fillRect(-45,-19,90,17);g.restore();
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
  function prepare(f) {
    const at=(x,z)=>f.x0===x && f.z0===z;
    if(at(42962.8,22454.4)) f.site="ursulaCorner";
    if(at(42934,22205.4)) f.site="rocca";
    // Keep the low buildings in the ditch below the parapet. Roof levels
    // on either side of the gate line up with the gallery and ashlar faces.
    if(at(42314.9,22576.8)||at(42308.7,22571.7)) f.site="ditch";
    if(at(42280.5,22594.3)) f.site="gardenLodge";
    if(at(42366.3,22529)) f.site="gateGallery";
    if(at(42420.1,22626.4)||at(42431.1,22618.8)) f.site="parliament";
    if(at(42430.3,22669.4)) f.site="gateWall";
    // Duplicate outlines on the monument steps and the City Gate ramparts.
    return !(at(42658.7,22794.5)||at(43147.2,22480.8)||at(43143.6,22484.9)||at(42392.9,22619.3)||at(42383.3,22616.4)
      ||at(42337.7,22561.1)||at(42401.5,22631.8));
  }
  function arch(m,x,y,z,r,width,depth,segments=16) {
    // Individual voussoirs. Cut each block to the radial joint.
    for(let i=0;i<segments;i++) {
      const k=m.n, col=rgbOf(i%3?light:stone);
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
  function memorial(m,near) {
    const prev=[m.x+m.ox,m.y,m.z+m.oz,m.ry];
    m.box(10.48,1.45,10.48,shade,0,-.09,0,{trim:1});
    for(let j=0;j<4;j++) m.box(10.57,.046,10.57,"#856c50",0,.316*j,0);
    m.box(10.74,.174,10.74,light,0,1.31);
    const rise=1.48;
    for(let j=0;j<4;j++) {
      m.at(prev[0],prev[1]+rise,prev[2],prev[3]+j*Math.PI/2);
      const w=9.98-.36*j;
      m.box(w,.298,w,stone,0,j*.302,0,{trim:1});
      for(const x of [-3.72,-1.24,1.24]) {
        m.cyl(.497,.39,5.85,20,light,x,1.19,3.72);
        m.cyl(.396,.584,.224,16,stone,x,6.91,3.72);
        m.box(1.21,.219,1.21,light,x,7.12,3.72);
        if(near) for(let i=0;i<20;i++) {
          const a=i*TAU/20,u=Math.sin(a),v=Math.cos(a);
          m.beam([x+.494*u,1.205,3.72+.494*v],[x+.39*u,6.955,3.72+.39*v],.021,stone);
        }
      }
      if(!near) continue;
      // One recessed allegorical figure on each face of the cella.
      m.box(1.62,2.91,.03,"#846744",0,2,2.014);
      arch(m,0,4.89,2.082,.77,.23,.25);
      m.cyl(.48,.21,1.78,10,light,0,2,2.26);
      m.blob(.34,.48,.234,light,0,3.89,2.28);
      m.blob(.214,.302,.218,stone,.06,4.46,2.3);
      for(const s of both) {
        m.box(.23,3.16,.285,light,s*.88,1.79,2.06);
        m.beam([s*.29,4.14,2.28],[s*.47,3.86,2.5],.103,light);
        m.beam([s*.47,3.86,2.5],[s*.27,3.58+.25*((j+s+2)%3),2.6],.082,light);
      }
      for(let i=-10;i<=10;i++) m.box(.25,.594,.136,shade,.438*i,7.76,4.626);
      for(let i=-28;i<=28;i++) m.box(.025,1.09,.025,iron,.192*i,-rise,5.38);
      for(const y of [.18,.9]) m.box(10.81,.038,.038,iron,0,y-rise,5.38);
    }
    m.at(prev[0],prev[1]+rise,prev[2],prev[3]);
    m.box(4,6.15,4,stone,0,1.18,0,{trim:1});
    m.box(9.2,1.13,9.2,stone,0,7.31,0,{trim:1});
    m.box(9.66,.28,9.66,light,0,8.44);
    m.roof(9.49,1.44,9.48,stone,0,8.71,0,{ry:Math.PI/2,trim:1});
    for(const s of both) for(const d of both)
      m.beam([s*4.91,8.71,d*4.8],[0,10.22,d*4.8],.128,light);
    m.at(...prev);
  }

  function arcade(x,z,y,ry,bays,width) {
    for(let i=0;i<bays;i++) {
      const [a,b]=point([x,z,ry],(i-(bays-1)/2)*width,0);
      const radius=(width-1.22)/2;
      function bay(m,near) {
        for(const s of both) {
          m.box(1.215,3.73,1.35,stone,s*width/2,-.09,0,{trim:1});
          for(const h of [0,.52,3.41]) m.box(1.49,.21,1.64,light,s*width/2,h);
          // Fill the masonry above the arch without closing the view.
          const n=near?12:5;
          for(let j=0;j<n;j++) {
            const t=radius*j/n,h=Math.sqrt(radius*radius-t*t);
            m.box(radius/n+.012,radius-h+.45,1.19,stone,s*(t+radius/n/2),3.58+h,0,{trim:1});
          }
        }
        arch(m,0,3.59,0,radius,.388,1.38,near?20:10);
        m.box(width,.48,1.45,stone,0,3.96+radius,0,{trim:1});
        m.box(width,.18,1.65,light,0,4.44+radius);
        if(near) {
          m.box(.47,.57,1.54,light,0,3.45+radius,0,{tx:1.27});
          for(const s of both) {
            m.box(1.41,.76,1.52,shade,s*width/2,-.24,0,{trim:1});
            m.box(1.35,.112,1.49,shade,s*width/2,3.31);
          }
        }
      }
      W3D.put(a,b,m=>bay(m,true),m=>bay(m,false),{ry,y});
      for(const s of both) W3D.block(...point([a,b,ry],s*width/2,0),1.21,1.35,ry,y-.2,y+6);
    }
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
      if(j%3===0) m.blob(.17,.12,.16,"#bb5875",u,.856,z-.51);
    }
  }
  function gardens() {
    // Continue the limestone terrace paving to the harbour parapet.
    W3D.put(...point(terrace,0,-8.5),m=>{
      // Staggered flagstones and pale edging along the garden terrace.
      for(let j=0;j<25;j++) {
        const v=1.4-j*.6;
        for(let k=-12;k<=12;k++) {
          const u=(k+j%2*.5)*1.42;
          m.floor(1.405,.586,(j+k)%3?"#746e60":"#857965",u,.081,v,{trim:3});
        }
      }
      for(const v of [-13.41,1.81]) m.floor(34,.21,light,0,.081,v);
      for(const s of both) for(let j=0;j<4;j++) {
        const x=s*(11.25+5.8*j);
        m.box(3.36,.54,1.47,stone,x,-.04,-7.55,{trim:1});
        m.box(3.52,.13,1.62,light,x,.5,-7.55);
        for(let k=-3;k<=3;k++) {
          m.blob(.48,.51,.68,"#486b39",x+.435*k,.79,-7.53);
          m.blob(.165,.13,.136,k%2?"#cb3a62":"#f68468",x+.435*k,1.09,-7.19);
        }
      }
    },null,{ry:terrace[2],y:33});
    // Two levels of arches along the harbour face, with an open lookout.
    const ry=terrace[2];
    for(const [u,v] of [[-21,-6],[-12,-6],[1.5,-6],[11,-6],[20,-6],[-9,-13],[2,-13]]) {
      const [x,z]=point(terrace,u,v);
      W3D.put(x,z,m=>hedge(m,0,0,5.22),null,{ry,y:33});
      W3D.block(x,z,5.22,1.88,ry,32.8,33.91,false);
      const size=1.19+.53*hash2(x,z);
      W3D.kit("tree_small",x,z,{s:size,solid:false});
      W3D.put(x,z,m=>{
        for(let i=0;i<6;i++) {
          const a=2.4*i+u,h=size*(2.26+.84*hash2(u,i));
          const dx=size*Math.cos(a),dz=size*Math.sin(a);
          m.beam([0,1.51,0],[dx*.6,h-.63,dz*.6],.091,"#664632");
          for(const s of both) {
            const p=[1.37*dx+s*.4,h+.3*s,1.37*dz-s*.31];
            m.beam([dx*.6,h-.63,dz*.6],p,.047,"#70573a");
            m.blob(1.07,.94,1.24,s===1?"#607c46":"#485f34",...p,{rough:.32,glow:6});
          }
        }
      },null,{ry,y:33});
    }
    for(const y of [26,33]) arcade(terrace[0],terrace[1],y,ry,10,6.23);
    arcade(42670.7,22742.3,33,-1.066,7,6.38);
    for(let j=0;j<10;j++) {
      const t=(j-4.5)*6.23;
      W3D.put(...point(terrace,t,0),m=>{
        m.box(6.24,25.95,1.6,stone,0,-26,0,{trim:1});
        m.box(6.25,.83,1.88,light,0,-1,0);
        m.box(6.25,1.32,.69,stone,0,0,.4,{trim:1});
        m.box(6.25,.15,.82,light,0,1.3,.4);
        m.box(5.21,.064,.064,iron,0,1.98,.42);
        for(let j=-9;j<=9;j++) m.box(.039,.54,.039,iron,j*.266,1.45,.42);
        m.floor(6.25,17.7,"#77934d",0,-6.97,10.25);
        m.box(6.24,26.15,1.5,stone,0,-33,20.5,{trim:1});
        m.box(6.25,.22,4.21,light,0,-7.18,18.92);
        for(const y of [-5.9,-6.6]) m.box(6.23,.038,.041,iron,0,y,20.2);
        for(const x of [-2.1,0,2.1]) m.box(.04,1.16,.04,iron,x,-7,20.2);
      },null,{ry,y:33});
    }
    W3D.block(42681.5,22790.3,62.3,1,ry,25.5,34.38,false);
    for(const [x,z] of [[42692.3,22808.8],[42693.6,22805.7],[42695.3,22802.9],[42696.8,22800.3],
        [42698.3,22796.6],[42699.9,22793.8],[42701.2,22790.6],[42702.6,22787.8]]) {
      W3D.put(x,z,gun,gun,{ry,y:26.05});
      W3D.block(x,z,1.1,2,ry,26,27.1,false);
    }
    for(const [x,z,r] of [[42653.1,22760.1,4.37],[43133.5,22485.9,4.63]]) {
      W3D.round(x,z,r,.64);
      W3D.put(x,z,m=>{
        m.cyl(r,r,.61,56,stone,0,-.12);
        m.cyl(r+.04,r+.02,.092,56,light,0,.481);
        m.cyl(r-.29,r-.29,.059,56,"#86d5c9",0,.56,0,{water:true});
        m.cyl(.43,.24,.65,14,shade,0,.603);
        if(x>43000) {
          // The Lower Barrakka pool has a picket fence and raised lip.
          m.cyl(r+.04,r,.047,56,"#579b9c",0,.589,0,{cap:false});
          const p=(i,y)=>[(r+.12)*Math.cos(i*TAU/104),y,(r+.12)*Math.sin(i*TAU/104)];
          for(let i=0;i<104;i++) {
            m.beam(p(i,.57),p(i,1.22),.021,iron);
            m.beam(p(i,1.12),p(i+1,1.12),.024,iron);
          }
          m.cyl(.103,.028,2.41,8,"#d0e4e4",0,1.16,0,{glow:5});
          for(let j=0;j<11;j++) {
            const a=j*TAU/11;
            sweep(m,[[0,1.17,0,.048],[.092*Math.sin(a),3.41,.092*Math.cos(a),.034],
              [.299*Math.sin(a),3.65+.57*hash2(j,43),.299*Math.cos(a),.017],
              [.538*Math.sin(a),2.36,.538*Math.cos(a),.004]],"#d0e4e4",5,5);
          }
        }
        for(let j=0;j<16;j++) {
          const a=j*TAU/16;
          sweep(m,Array.from({length:12},(_,i)=>{
            const t=i/11,d=.13+2.02*t;
            return [Math.sin(a)*d,1.22-.61*t+2.9*t*(1-t),Math.cos(a)*d,.02];
          }),"#d3efff",4,5);
        }
      });
    }
    for(const s of both) for(let k=0;k<4;k++) {
      const x=43133.5+7.2*k+s*2.62,z=22485.9-2.31*k+s*8.61;
      W3D.kit("palm_a",x,z,{s:1.36,solid:false});
      W3D.put(x,z,m=>{
        m.box(6.74,.45,1.5,stone,0,-.16,0,{trim:1});
        for(let j=0;j<12;j++) {
          const u=(j-5.5)*.54;
          m.blob(.58,.41,.73,j%2?"#4b692e":"#567137",u,.48,0,{rough:.21});
          m.blob(.13,.12,.11,j%3?"#cc4470":"#f2d1ad",u,.78,-.34*s);
        }
      },null,{ry:.309});
    }
  }

  function cityGate() {
    const ry=gate[2];
    // The plaza looks across the counterscarp and the ditch to City Gate.
    // Keep both banks visible beyond the range of the close-up stair model.
    function rampart(u,v,endU,endV,top,sentry=false) {
      const w=Math.hypot(endU-u,endV-v),angle=ry-Math.atan2(endV-v,endU-u);
      const frame=[...point(gate,(u+endU)/2,(v+endV)/2),angle];
      const [x,z]=frame;
      function draw(m,near) {
        const h=top-34;
        // The scarp slopes back from the road. Uneven courses darken the
        // foot of the wall, below the projecting pale cordon.
        m.box(w+.22,h,3.35,"#9e8568",0,-h,0,{tz:.55,trim:1,shade:.63});
        m.box(w+.31,.29,2.36,"#93795e",0,-.84,0);
        m.box(w+.36,.21,2.57,"#eed8b2",0,-.56,0);
        m.box(w+.24,.83,1.96,"#ccb493",0,-.35,0,{trim:1});
        m.box(w+.35,.21,2.04,"#e3caa3",0,.48,0);
        for(let j=0;j<w*(near?8.4:6.1);j++) {
          const u=(hash2(j,v)-.5)*(w-2.6),y=-1.34-.44*Math.floor(19*hash2(j,endU));
          m.box(.49+hash2(j,endV)*1.04,.42,.095,j%3?"#8c7558":"#b4a184",u,y,.954-y*.754/h,{trim:1});
        }
        if(sentry) {
          const t=w*.5-1.36;
          m.cyl(1.13,1.53,.89,8,shade,t,-.97,.36);
          m.cyl(1.52,1.52,.24,8,light,t,-.08,.36);
          m.cyl(1.34,1.34,2.62,8,stone,t,.16,.36);
          m.cyl(1.49,1.49,.24,8,light,t,2.78,.36);
          m.cyl(1.34,1,.53,8,stone,t,3.02,.36);
          m.cyl(1,.18,.66,8,shade,t,3.55,.36);
          for(let j=0;j<8;j++) {
            const a=(j+.5)*TAU/8;
            m.pane(.36,1.04,"#413832",t+1.25*Math.sin(a),1.1,.36+1.25*Math.cos(a),{ry:a});
          }
        }
      }
      W3D.put(x,z,m=>draw(m,true),m=>draw(m,false),{ry:angle,y:top});
      W3D.block(x,z,w,2.42,angle,33,top+.69);
    }
    rampart(-96,48,-64,55.4,55.5);
    rampart(-64,55.4,-19,41.1,55.5);
    rampart(18,34.4,33,35.7,54.3);
    rampart(33,35.7,39,41.4,54.3);
    rampart(39,41.4,90,53.7,54.3,true);
    // Stone pines clustered on the garden side of the outer walls.
    for(const [u,v,h] of [[-89,46,55.5],[-81,48,55.5],[-72,50,55.5],[-66,52,55.5],
      [-58,51,55.5],[-52,49,55.5],[-46,48,55.5],[-40,46,55.5],[-35,44,55.5],[-31,43,55.5],
      [24,32,54.3],[31,33,54.3],[41,39,54.3],[47,41,54.3],[64,45,54.3],[74,48,54.3]]) {
      const tree=m=>{
        const height=1.05+hash2(u,v)*1.88;
        m.cyl(.34,.18,height+12,7,"#61523c",0,-12);
        for(const s of both) {
          m.beam([0,height-1.24,0],[1.47*s,height,.3*s],.126,"#645743");
          m.blob(2.51,1.29,2.18,s>0?"#31432c":"#293928",1.58*s,height+.43*s,.44*s,{rough:.23});
        }
        for(let j=0;j<6;j++){
          const angle=TAU*j/6,rad=1.39+hash2(j,u);
          m.blob(1.15+hash2(v,j),.85+hash2(j,v)*.72,1.45,j%2?"#314328":"#465a38",
            rad*Math.sin(angle),height+.44+hash2(u,j)*1.24,rad*Math.cos(angle),{rough:.36});
        }
      };
      W3D.put(...point(gate,u,v),tree,tree,{ry,y:h});
    }
  }
  // Stone bays frame groups of three glazed galleries opposite Parliament.
  // Submit with the regional building mesh so the facade remains visible
  // from the opposite edge of the plaza even on short view distances.
  function gateFront(m) {
    const steel="#687176";
    const prev=[m.x+m.ox,m.y,m.z+m.oz,m.ry];
    const [gx,gz]=point(gate,0,1.32);
    m.at(gx,49,gz,gate[2]);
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
    m.box(47,19.15,4.91,"#f0ddbb",43.5,-1,-21.2,{trim:1});
    m.box(11.7,6.85,1.83,"#40525a",31.13,11.33,-18.34);
    for(let j=0;j<10;j++) m.box(.107,6.9,.33,steel,25.7+1.2*j,11.3,-17.34);
    m.box(12.68,.36,2.36,iron,31.13,18.18,-18.3);
    for(let j=0;j<28;j++) {
      const u=37.65+j*1.052,h=2.34+1.7*Math.sin(j*.23);
      m.pane(.68,h,"#a39383",u,14.01-h*.5,-18.71);
      m.box(.29,h+.71,.65,light,u+.35,13.68-h*.5,-18.46);
    }
    m.box(50,21.64,10.71,"#dcc49e",91,-6,-6.3,{trim:1});
    m.box(50.64,.54,11.3,light,91,15.61,-6.3);
    for(let j=0;j<13;j++) for(const y of [7.33,11.51]) {
      const u=68.5+3.71*j;
      m.pane(1.27,2.23,"#4b463c",u,y,-.91);
      m.box(1.78,.19,.73,light,u,y+2.29,-.91);
    }
    m.at(0,0,0,0);
    for(const [u,v] of [[-83,48],[-72,50],[-64,51],[-54,50],[-45,48],[-34,44],[29,33],[42,39],[48,41],[62,45],[76,48]]) {
      const [x,z]=point(gate,u,v);
      maltaCanopy.tree(m,x,u<0?53.2:52.3,z,x*21+z,9.68+hash2(x,z)*1.51,"pine");
    }
    // Low canopies at the flanks of the pedestrian approach.
    for(const sign of both)for(const [u,v] of [[22,76],[25,71],[30,68],[33,73],[37,67]]) {
      const [x,z]=point(gate,sign*u,v);
      maltaCanopy.tree(m,x,groundH(x,z),z,x*13+z,4.32+hash2(x,z)*1.42,"broad");
    }
    m.at(...prev);
  }
  function gateBridge() {
    const steel="#687176",rust="#826552",ry=gate[2];
    W3D.block(...point(gate,-47,-20.05),56,4.86,ry,48,67.72);
    W3D.block(...point(gate,43.5,-19.88),47,4.91,ry,48,67.15);
    W3D.block(...point(gate,91,-4.98),50,10.71,ry,43,64.64);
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
    }
    function bridge(m,near) {
      m.box(9.24,1.14,38,stone,0,-1.12,18,{trim:1});
      for(let j=0;j<4;j++) m.box(9.11,14,2.38,shade,0,-15,12*j,{trim:1});
      for(const s of both) {
        m.box(.23,.17,36,shade,s*4.48,.02,18);
        m.box(.088,.095,36,steel,s*4.43,1.113,18);
        if(!near) continue;
        for(let j=0;j<129;j++) m.box(.064,1.02,.049,steel,s*4.426,.129,j*.28);
        for(let j=0;j<42;j++) m.box(1.1,.015,.022,shade,s*3.79,.022,.85*j);
      }
    }
    W3D.put(...point(gate,0,0),m=>bridge(m,true),m=>bridge(m,false),{ry,y:49});
    for(const s of both) {
      // Old bastion, two deeply cut stone blades and recessed steel joints.
      const here=(u,v)=>point(gate,u*s,v);
      W3D.block(...here(4.434,18),.173,36,ry,49,50.13,false);
      W3D.block(...here(42.75,-5.34),77.5,10.41,ry,33,59.7);
      function blade(m,near) {
        m.box(67,25.34,10.41,shade,48*s,-15,-5.34,{trim:1});
        m.box(67.1,.33,10.48,stone,48*s,10.34,-5.34);
        m.box(.592,26.25,10.21,rust,14.48*s,-15,-4.91);
        m.box(10.12,15.02,10.04,stone,9.06*s,-15,-5,{trim:1});
        // The gate is sawn on the diagonal. Its smooth new stone is
        // separated from the old wall by a deep metal reveal.
        for(let j=0;j<8;j++) {
          const k=m.n;
          m.room(8,36);
          for(const end of [0,1]) {
            const v=j+end;
            for(const [u,z] of [[4+.49*v,-9.96],[13.46,-9.96],[13.46,.13],[4+.49*v,.13]])
              m.v(s*u,1.36*v-.016*end,z,...rgbOf(j%3?"#eddfc8":"#e3d4bf"),24);
          }
          for(const [a,b,c,d] of [[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0],[4,7,6,5],[0,1,2,3]]) {
            if(s>0) {m.t(k+a,k+b,k+c);m.t(k+a,k+c,k+d);}
            else {m.t(k+a,k+c,k+b);m.t(k+a,k+d,k+c);}
          }
          if(near) for(let i=0;i<2;i++) m.box(.021,1.341,.03,"#ccbda6",s*(8.81+.245*j+(i-.5)*2.4+j%2*.61),1.36*j,.139);
        }
        m.box(.89,10.93,9.09,"#413a34",s*13.91,0,-5.42);
        if(near) for(const x of [13.6,13.78,13.96]) m.box(.074,10.93,.36,steel,s*x,0,-.46);
        m.beam([s*4,0,.19],[s*7.92,10.88,.19],.072,light);
        for(const z of [-.21,.14]) m.box(.19,11.53,.34,steel,s*14.51,0,z);
        m.box(.24,11.31,10.18,rust,s*14.2,0,-5.04);
        m.cyl(.132,.067,25,12,"#b4b6b5",s*5.55,0,1.44);
        if(near) m.cyl(.203,.181,1.07,12,steel,s*5.55,0,1.44);
      }
      W3D.put(...here(0,0),m=>blade(m,true),m=>blade(m,false),{ry,y:49});
      const stair=56;
      for(let i=0;i<stair;i++) {
        const [x,z]=here(6+i*.78,-14.65);
        W3D.plat(x,z,.78,7.68,ry,49+(i+1)*.184);
      }
      W3D.put(...here(6,-14.65),m=>{
        for(let i=0;i<stair;i++) {
          m.box(.78,2.1+.184*(i+1),7.67,stone,s*i*.78,-2.1,0,{trim:1});
          m.box(.78,.057,7.67,light,s*i*.78,.184*(i+1)-.057);
          if(i%4===0) for(const z of [-3.64,3.64]) m.cyl(.03,.03,1.07,6,steel,s*i*.78,.184*(i+1),z);
        }
        for(const z of [-3.64,3.64]) m.beam([0,1.21,z],[42.9*s,11.33,z],.042,steel);
      },null,{y:49,ry});
    }
    for(let i=0;i<3;i++) {
      const [x,z]=point(gate,0,6+i*12);
      W3D.put(x,z,m=>{
        arch(m,0,-6.42,0,5.02,.57,9.16);
        for(let j=0;j<24;j++) {
          const u=(j-11.5)*.42,h=Math.sqrt(Math.max(0,5.11**2-u*u));
          m.box(.422,5.36-h,9.1,stone,u,h-6.42,0,{trim:1});
        }
      },null,{ry:ry+Math.PI/2,y:49});
    }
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
  function rocca(m,near) {
    const paint="#27473e";
    m.box(28.05,16.02,12.88,"#e0cba8",0,-5,-6.44,{trim:1});
    m.box(7.57,15.96,10.75,stone,-10.23,-5,-18.21,{trim:1});
    for(const y of [10.27,10.6,10.99]) m.box(28.33,.157,13.21,light,0,y,-6.45);
    for(const s of both) {
      const x=s*7.39;
      const base=.092*x;
      m.box(4.64,5.9,.13,"#847155",x,-2,0);
      m.box(4.42,5.78,.14,paint,x,-2,.036);
      arch(m,x,3.74,.072,2.21,.313,.21);
      for(let j=-8;j<=8;j++) {
        const u=.254*j;
        m.box(.25,Math.sqrt(2.2**2-u*u),.157,paint,x+u,3.73,.037);
      }
      if(near) {
        for(let j=-9;j<=9;j++) {
          const u=j*.221;
          m.box(.014,3.78+Math.sqrt(2.2**2-u*u)-base,.024,"#1d332d",x+u,base,.124);
        }
        for(const d of both) {
          m.pane(1.82,1.38,"#213832",x+d*1.06,base+.29,.133,{trim:2});
          m.blob(.068,.083,.089,"#c29d62",x+d*.18,base+1.14,.172);
          m.pane(1.83,1.38,"#304d3f",x+d*1.06,base+1.81,.133,{trim:2});
          for(let k=0;k<7;k++) m.box(1.81,.054,.041,"#233c33",x+d*1.06,base+1.93+k*.181,.147);
        }
        const u=s*3.49;
        m.box(1.41,2.29,.18,paint,u,base*.5+.83,.04,{trim:2});
        m.box(1.71,.16,.39,light,u,base*.5+.72,.111);
        for(let j=0;j<14;j++) m.box(1.32,.069,.071,"#405e50",u,base*.5+.943+j*.147,.171);
        m.box(.1,2.27,.093,paint,u,base*.5+.83,.199);
      }
      if(near) {
        arch(m,x,8.88,.115,1.87,.223,.29);
        for(let j=-12;j<=12;j++) {
          const u=j*.132;
          m.box(.135,Math.sqrt(1.653**2-u*u),.118,"#4b4236",x+u,8.869,.071);
          if(j%2===0) m.beam([x,8.88,.144],[x+u,8.88+Math.sqrt(1.653**2-u*u),.144],.023,iron);
        }
        m.box(.43,.539,.39,light,x,10.52,.154,{tx:1.27});
        for(const d of both) {
          m.box(.267,4.76,.293,"#c5ac88",x+d*2.344,-1,.077,{trim:1});
          m.box(.54,.23,.41,light,x+d*2.344,3.61,.109);
        }
      }
      for(let i=0;i<8;i++) m.box(.12,.83,.16,light,x+(i-3.5)*.64,11.12,0);
      m.box(5.12,.141,.31,light,x,11.94,0);
      for(const d of both) {
        const u=x+d*3.66;
        m.box(.96,2.11,.1,paint,u,6.41,.03);
        m.box(1.24,.18,.32,light,u,6.26,.08);
        if(near) for(let i=0;i<13;i++) m.box(.94,.053,.07,"#3d5c50",u,6.52+.15*i,.12);
      }
      gallery(m,x,6.16,.1,5.19,paint,near);
      m.box(.34,5.1,.48,"#817b6e",s*1.44,-1,.14,{trim:1});
      m.box(.48,.28,.58,light,s*1.44,4.04,.14);
    }
    arch(m,0,4.08,.168,1.24,.393,.48);
    m.box(2.54,4.17,.155,"#192723",0,-.079,.08);
    for(let i=-7;i<=7;i++) {
      const x=i*.162;
      m.box(.162,Math.sqrt(1.25**2-x*x),.161,iron,x,4.07,.08);
      m.beam([0,4.1,.174],[x,4.07+Math.sqrt(1.25**2-x*x),.174],.014,shade);
    }
    for(const s of both) {
      for(let i=0;i<3;i++) m.pane(.93,1.04,paint,s*.623,.19+i*1.24,.17,{trim:2});
      m.blob(.058,.079,.08,"#ae8244",s*.19,1.11,.215);
    }
    m.box(3.65,.26,.9,"#837d70",0,5.67,.27);
    m.box(1.36,2.66,.147,paint,0,6.09,.04);
    m.box(1.72,.15,.43,light,0,8.78,.18);
    if(near) for(let i=-6;i<=6;i++) m.box(.024,2.62,.046,iron,i*.1,6.09,.148);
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
  function draw(f,m,near) {
    if(f.site==="ursulaCorner") {
      const prev=[m.x+m.ox,m.y,m.z+m.oz,m.ry];
      const lane=[42977.6,22462.9,-142*Math.PI/180], [x,z]=point(lane,5.5,2.48);
      m.at(x,groundH(x,z),z,lane[2]+Math.PI);corner(m,near);m.at(...prev);
      return true;
    }
    if(f.site!=="rocca") return false;
    const prev=[m.x+m.ox,m.y,m.z+m.oz,m.ry];
    m.at(palace[0],35,palace[1],palace[2]);rocca(m,near);m.at(...prev);
    return true;
  }
  function roof(f) {
    if(f.site==="ursulaCorner") return 40.2;
    if(f.site==="rocca") return 46.1;
    if(f.site==="ditch") return 54.4;
    if(f.site==="gardenLodge") return 51.7;
    if(f.site==="gateGallery") return 67.5;
    if(f.site==="parliament") return 67.1;
    if(f.site==="gateWall") return 59.7;
  }
  // Centre lines in the same projected grid as the local street extract.
  // +u runs north-east along Republic and Strait, uphill on St Ursula.
  const republic=[42639,22444,37.41*Math.PI/180], strait=[42701,22317,37.3*Math.PI/180];
  const ursula=[42977.6,22462.9,-142*Math.PI/180];
  function furnishing(frame,u,v,draw,rotation=0){
    W3D.put(...point(frame,u,v),draw,null,{ry:frame[2]+rotation});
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
        for(let k=-7;k<=7;k++)m.box(.172,Math.sqrt(1.28**2-(k*.172)**2),.132,iron,x+.172*k,y+2.28,.5);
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
        for(let k=-7;k<=7;k++){
          const x=k*.29;
          m.box(.291,Math.sqrt(2.2**2-x*x),.081,iron,x,3.78,.16);
        }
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
  function shops(){
    // Snap each row to its own mapped kerb. Gaps are side streets,
    // including the opening into the square by the court.
    for(const [a,b,va,vb] of [[-111,-103,-5.9,-5.9],[-93,-41,-6.43,-6.77],
      [-36,-3,-6.3,-6],[-122,-97,5.39,4.69],[-96,-1,4.71,5.71],[88,115,-5.4,-5.81],[133,165,-5.86,-5.94]]){
      const n=Math.round((b-a)/6.4),w=(b-a)/n,s=va>0?-1:1;
      for(let i=0;i<n;i++){
        const t=(i+.5)/n,u=lerp(a,b,t),v=lerp(va,vb,t);
        const style=(Math.abs(a)+i)%5,col=["#63352c","#2f5548","#273343","#b9ae82","#6e252e"][style];
        furnishing(republic,u,v,m=>{
          m.box(w-.09,4.48,.32,col,0,-.77,.12,{trim:2});
          const gap=(w-.34)/3;
          for(const k of [-1,0,1]){
            const x=k*gap;
            m.pane(gap-.11,k?2.18:3.51,k?"#69554a":"#293136",x,k?.51:-.76,.286,{trim:5});
            m.box(.108,3.57,.19,col,x-gap*.5,-.7,.337);
            if(k){
              m.box(gap,.087,.37,light,x,.426,.43);
              for(let j=0;j<5;j++){
                const y=.098+.23*hash2(j,i);
                m.box(.136,y,.086,[shade,light,woodBrown][(j+style)%3],x+(j-2)*gap*.148,.516,.374);
              }
            }else m.box(.047,.54,.094,shade,x+.32,.82,.37);
          }
          for(const h of [2.77,3.53])m.box(w,.095,.48,light,0,h,.262);
          if(style%2){
            m.box(w-.23,.16,1.49,style===1?"#b54a3f":"#ead9b5",0,2.68,.98);
            for(let j=0;j<15;j++)m.box((w-.23)/15,.19,.066,style===1?"#ab483c":"#e6d5b5",(j-7)*(w-.23)/15,2.51,1.68);
          }
          if(style===1 || style===4)gallery(m,0,4.64,.14,w*.71,col,true);
          else {
            m.box(w-.3,.2,1.06,stone,0,4.29,.46);
            for(const h of [4.58,5.41])m.box(w-.3,.054,.058,iron,0,h,.96);
            for(let j=-10;j<=10;j++)m.box(.028,.92,.031,iron,j*(w-.4)/20,4.48,.96);
            for(let j=-2;j<=2;j++)m.beam([j*w*.18,3.77,.025],[j*w*.18,4.29,.83],.117,stone);
          }
        },(s<0?Math.PI:0)-Math.atan2(vb-va,b-a));
      }
    }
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
      [138,-.38],[146,-.06],[153,.18]])furnishing(strait,u,v,m=>patio(m,true));
    for(const [u,v,col] of [[5.06,3.12,"#973f2c"],[13.54,3.04,"#397664"],[22.7,2.96,"#62483a"],
      [10,-4.52,"#57452c"],[20.37,-1.07,"#453735"],[32,-1.04,"#61705e"]]){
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
    for(const [u,v] of [[14,3.02],[33,-1.04],[61,4.12],[92,4.3],[119,4.55],[159,3.04]])
      furnishing(strait,u,v,m=>{
        m.beam([0,3.89,0],[0,3.89,.94],.038,iron);
        m.beam([0,3.41,0],[0,3.89,.64],.029,iron);
        m.cyl(.21,.068,.19,6,iron,0,3.67,.88);
        m.cyl(.14,.201,.36,6,"#ffdc97",0,3.31,.88,{glow:NIGHT});
        m.cyl(.076,.163,.105,6,iron,0,3.21,.88);
        for(const s of both)m.beam([s*.13,3.28,.88],[s*.18,3.72,.88],.013,iron);
      },v>0?Math.PI:0);
  }
  function ursulaWalk(){
    // Projecting pale stone surrounds, iron fans and panelled timber doors.
    for(const [i,u] of [7.9,12,18.4,24.3,30.1,36.2,41.1,49.1,55.4,63.1,70.1,77].entries()){
      const v=u<16?-3.16:u<46?-3.19+(u-16)*.014:-2.78-(u-46)*.006;
      const col=["#b6b0a3","#517167","#614839","#a3947e"][i%4];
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
    gardens();cityGate();gateBridge();republicWalk();shops();straitWalk();ursulaWalk();
    const banner=sign("CASA ROCCA PICCOLA",{w:178,h:63,font:"Georgia, serif",bg:"#f7ebc8",fg:"#614828",border:"#a48855",sub:"Living Museum"});
    W3D.put(...point(palace,0,0),m=>{
      m.beam([1.97,3.61,0],[1.97,3.61,1.67],.038,iron);
      m.sign(banner,1.47,.56,1.97,2.99,.824,{ry:Math.PI/2,both:true});
    },null,{y:35,ry:palace[2]});
  }
  return {prepare,draw,roof,gateFront,level,paving,fountain,triton,memorial,build};
})();
