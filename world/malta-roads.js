// Cross sections in metres along two surveyed bends. Positions are relative
// to the atlas projection, with +d to the driver's right. The 2022 photos
// predate the Msida junction works. Keep the atlas routes and model the
// visible retaining walls and median of the photographed section.
"use strict";
const maltaRoads=(()=>{
  const msida=[40513,22586], lija=[36893,21641];
  // Hermite interpolation of offsets through measured road stations avoids
  // gaps between kerb sections at the inside of the curve.
  const bend=[[-22,-5,.25], [0,.35,.188],[18,2.34,.02],[36,1,-.14],
    [55,-3.4,-.38],[75,-13.5,-.63],[94,-29,-.94]];
  function axis(t) {
    const i=bend.findIndex(p=>p[0]>=t);
    if(i===0) return -5+.25*(t+22);
    if(i<0) return -29-.94*(t-94);
    const [a,x,s]=bend[i-1], [b,u,r]=bend[i], h=b-a,k=(t-a)/h;
    return x+(u-x)*k*k*(3-2*k)+h*k*(1-k)*(s*(1-k)-r*k);
  }
  function limits(x,z) {
    const t=msida[1]-z;
    if(t>-21 && t<93 && Math.abs(x-msida[0])<57) {
      const d=x-msida[0]-axis(t);
      if(d>-7 && d<17) return true;
    }
    const u=x-lija[0], d=z-lija[1]-(11.2+.18*u);
    return u>-75 && u<66 && d>-31 && d<32;
  }
  function level(x,z,h) {
    const t=msida[1]-z;
    if(t< -53 || t>118 || Math.abs(x-msida[0])>75) return h;
    const d=x-msida[0]-axis(t);
    const blend=smooth(-53,-13,t)*(1-smooth(68,118,t))*(1-smooth(11,25,Math.abs(d-5)));
    // Ramp through the cutting independently of the higher land either side.
    return lerp(h,8.65+.028*t,blend);
  }
  function prepare(f) {
    // Two outlines in the industrial parcel 152343799 follow the edges
    // of service way 152343787. Treating them as houses blocks the yard
    // and extends a terrace into the eastbound lane on the Mosta bend.
    if(f.type===0 && ((Math.abs(f.x0-36822.1)<.16 && Math.abs(f.z0-21621.8)<.16) ||
       (Math.abs(f.x0-36813.6)<.16 && Math.abs(f.z0-21577.9)<.16))) return false;
    if(f.type===0 && ((Math.abs(f.x0-36932.1)<.16 && Math.abs(f.z0-21616.8)<.16) ||
       (Math.abs(f.x0-36940.5)<.16 && Math.abs(f.z0-21641.2)<.16))) {
      f.type=5;f.val=4.6;
    }
    // Keep the skyline above the cutting below the generic parish dome.
    if(f.type===3 && Math.abs(f.x0-40524)<1 && Math.abs(f.z0-22495)<1) {
      f.type=0;f.val=8.4;
    }
    // A very small cemetery chapel between the two Lija carriageways,
    // not a full parish church with a dome.
    if(f.type===3 && Math.abs(f.x0-36929)<1 && Math.abs(f.z0-21667)<1) {
      f.type=0;f.val=4.25;
    }
  }
  function draw(m,x,z,g,solid,list) {
    const tracks=list.filter(f=>f.gravel);
    if(fleet.length){
      const [a,b]=fleet[0].site;
      if(Math.abs(x-a)>205 || Math.abs(z-b)>205) clear();
    }
    for(const site of [msida,lija]){
      const [ox,oz]=site, cut=site===msida;
      if(Math.abs(x-ox)>205 || Math.abs(z-oz)>205) continue;
      m.at(0,0,0,0);
      const from=cut?-19:-63,to=cut?88:64;
      function point(t,d){
        if(cut){
          const a=Math.atan(axis(t+.5)-axis(t-.5));
          return [ox+axis(t)+d*Math.cos(a),oz-t+d*Math.sin(a)];
        }
        const bend=Math.max(0,-t-32);
        return [ox+t-d*.177,oz+11.2+t*.18+d*.984+.0039*bend*bend];
      }
      function at(t,d,h=0) {
        const [u,v]=point(t,d);
        return [u,groundH(u,v)+h,v];
      }
      function angle(t) {
        const a=point(t,0),b=point(t+1,0);
        return Math.atan2(a[1]-b[1],b[0]-a[0]);
      }
      // A terrain-following ribbon. Draw both faces on thin upright returns.
      function strip(t,end,d,r,lo,hi,color,tag=24,delta=0,farDelta=delta) {
        const k=m.n, rgb=rgbOf(color);
        m.room(4,12);
        for(const [s,shift] of [[t,0],[end,delta]]) {
          m.v(...at(s,d+shift,lo),...rgb,tag);
          m.v(...at(s,r+(s===end?farDelta:0),hi),...rgb,tag);
        }
        m.t(k,k+1,k+2);m.t(k+2,k+1,k+3);
        m.t(k,k+2,k+1);m.t(k+2,k+3,k+1);
      }
      function box(t,d,h,w,rise,depth,col,trim=3) {
        m.box(w,rise,depth,col,...at(t,d,h),{ry:angle(t),trim});
      }
      function obstruction(t,end,d,rise,width,delta=0) {
        const [a,b]=point(t,d),[c,e]=point(end,d+delta);
        const len=Math.hypot(c-a,e-b),y=groundH((a+c)/2,(b+e)/2);
        solid({x:(a+c)/2,z:(b+e)/2,c:(c-a)/len,s:(b-e)/len,
          w:len*.5,d:width*.5,y0:y-.42,y1:y+rise,cam:true});
      }
      function wall(start,end,d,h,side,mesh) {
        for(let t=start;t<end;t+=2){
          const stop=Math.min(t+2,end);
          const lip=d+side*.36;
          const first=m.n;
          strip(t,stop,d,d,-.22,h,mesh?"#c5b799":"#92867b",mesh?8:13);
          if(!mesh) for(let i=first;i<m.n;i++) {
            const shade=(i-first)%2?.94:.63;
            for(let j=0;j<3;j++)m.col[i*4+j]*=shade;
          }
          strip(t,stop,lip,lip,-.22,h,"#c3ad8a",8);
          strip(t,stop,d,lip,h,h,"#d2bf9f");
          strip(t,stop,d-side*.081,d-side*.081,h-.18,h+.041,"#b6a289",8);
          strip(t,stop,d-side*.081,d,h-.18,h-.2,"#5f5042");
          if(!mesh) {
            strip(t,stop,d-side*.089,d-side*.089,h-.31,h-.22,"#827260",13);
            // Water stains, joint lines and flaked render are shaded in
            // local surface coordinates instead of raised patches.
          }
          strip(t,stop,d-side*.07,d-side*.07,0,.27,"#837668",13);
          if(!mesh && (t-start)%6===0) {
            box(t,d,-.1,.235,h+.17,.35,"#a0907d",1);
            box(t,d,h-.19,.42,.21,.44,"#d3c3a6",1);
          }
          if(mesh){
            const a=h+.91+.085*hash2(t,78),b=h+.91+.085*hash2(stop,78);
            const fade=hash2(t,771);
            strip(t,stop,d,d,h-.025,a,fade<.34?"#5c6061":"#535757",14);
            m.pos[(m.n-1)*3+1]+=b-a;
            box(t,d,h,.041,a-h+.07,.056,"#323835");
            m.beam(at(t,d,a),at(stop,d,b),.019,"#343835");
          }
          obstruction(t,stop,d+side*.18,h+(mesh?.93:0),.4);
        }
      }
      function guard(t,d,side) {
        const a=d+.082*side,b=d-.069*side;
        strip(t,t+1,a,b,.47,.54,"#55524b");
        strip(t,t+1,b,a,.54,.626,"#a6a098");
        strip(t,t+1,a,b,.626,.71,"#746c5f");
        strip(t,t+1,b,a,.71,.79,"#d0cabe");
        strip(t,t+1,a,d,.79,.8,"#e2dac8");
        if(t%2===0) {
          box(t,d,.02,.119,.731,.105,"#645846");
          box(t,d-side*.093,.58,.046,.049,.039,"#d9d6c9");
        }
        obstruction(t,t+1,d,.8,.17);
      }
      // The winding gravel access lane needs clearance for both trunks
      // and the full reach of the lower branches beside the track.
      function clearOfTrack(t,d,r) {
        const [a,c]=point(t,d);
        for(const f of tracks) {
          for(let i=1;i<f.pts.length;i++){
            const [x,z]=f.pts[i-1],u=f.pts[i][0]-x,v=f.pts[i][1]-z;
            const along=clamp(((a-x)*u+(c-z)*v)/(u*u+v*v||1),0,1);
            if(Math.hypot(a-x-u*along,c-z-v*along)<f.val*.5+r) return false;
          }
        }
        return true;
      }
      function tree(t,d,height,kind) {
        if(!cut && d<0 && !clearOfTrack(t,d,.63)) return;
        const [a,b,c]=at(t,d);
        streetTree(m,a,b,c,Math.round(3471+37*t+d*13),height,kind);
      }
      function paint(t,l,r,col="#dedacd",delta=0) {
        strip(t,t+1,l,r,.03,.03,col,11,delta);
      }
      g.save();g.lineCap="butt";g.lineJoin="round";
      function paintRoad(start,end,d,width,color) {
        g.beginPath();
        for(let t=start;t<=end;t++) g.lineTo(...point(t,d));
        g.lineWidth=width;g.strokeStyle=color;g.stroke();
      }
      paintRoad(from,to,0,8.8,"#ff00ff");
      if(cut) paintRoad(from,to,10.4,9.3,"#ff00ff");
      else {
        // Break up the broad industrial paving into a gravel yard and a
        // planted margin. Repaint the actual curved access way on top.
        paintRoad(-61,59,-8.9,7.65,"#000000");
        paintRoad(-64,45,-21.3,21.7,"#ff0000");
        for(const f of tracks) {
          if(f.x0>ox+45 || f.x1<ox-33 || f.z0>oz+18 || f.z1<oz-29)continue;
          g.beginPath();
          for(const p of f.pts)g.lineTo(...p);
          g.lineWidth=f.val;g.strokeStyle="#ff0000";g.stroke();
        }
        paintRoad(from,to,-4.44,1.13,"#ff0080");
        paintRoad(-20,10,6.25,2.5,"#ff0080");
      }
      // Dirt along the verge, slow lane tracks and dark contact at the foot
      // of the retaining wall. All three follow the asphalt in the splat.
      g.globalCompositeOperation="destination-out";
      for(const offset of [-2.49,-.96,.96,2.49]) paintRoad(from,to,offset,.47,"rgba(0,0,0,.043)");
      for(let i=0;i<4;i++) paintRoad(from,to,-4.5,(4-i)*.71,"rgba(0,0,0,.077)");
      if(cut){
        // Soft contact at the foot of both walls. The narrower footway
        // receives less sky light than the middle of the carriageway.
        for(const edge of [-4.5,14.58]){
          for(const width of [1.89,2.73,3.13,3.66,4.18,4.92]) paintRoad(0,80,edge,width,"rgba(0,0,0,.083)");
        }
        paintRoad(70,80,4.8,20,"rgba(0,0,0,.29)");
      }
      g.restore();
      for(let t=from;t<to;t++){
        if(((t+60)%6)<3) paint(t,-.052,.052,t%3?"#b1aba4":"#9a968d");
        paint(t,-3.38,-3.255,cut?"#fff8e8":"#a39c8d");
        paint(t,3.25,3.38);
        // Narrow gutter, bitumen joint and raised edge along the wall.
        strip(t,t+1,-3.61,-3.53,.021,.021,"#564e42");
        strip(t,t+1,-3.64,-3.59,.14,.006,"#827a70");
        strip(t,t+1,-4.55,-3.64,.14,.14,cut?"#6f665c":"#948c81");
        if(cut && t%2===0) {
          for(let i=0;i<6;i++) {
            const s=t+i*.29+hash2(i,t)*.19,k=hash2(t,i),d=-1.68+k*.53;
            if(k>.37)strip(s,s+.032+.17*hash2(t+1,i),d,d+.012+.034*k,.018,.018,"#9d978a",11);
          }
        }
        if(cut) {
          paint(t,5.96,6.09);
          if(t%6<3)paint(t,9.52,9.64);
          strip(t,t+1,3.62,3.74,0,.13,"#86765e");
          strip(t,t+1,3.74,5.69,.13,.13,"#aa906e");
          strip(t,t+1,5.69,5.81,.13,0,"#756655");
          guard(t,3.84,-1);
          if(t%2===0 && (t<5 || t>13) && hash2(t,93)>.19){
            for(const j of [-.42,.37]){
              const k=hash2(t+39,j*22);
              m.blob(.68,.36+.29*k,.46,k<.52?"#344726":"#4a582c",...at(t+j,4.83,.58),{rough:.22,glow:6});
              m.tuft(...at(t+j,4.57,.34),.74,"#293619","#899456");
            }
          }
        } else if(t<17){
          // The island tapers west. Its broad end stops before the
          // turning lane, whose centreline crosses d=9 at station 13.
          if(t>=-20 && t<10){
            const edge=4.73-.031*t,far=9.86+.21*t;
            strip(t,t+1,edge,edge+.13,0,.15,"#897e72",24,-.031);
            strip(t,t+1,edge+.1,far,.15,.15,"#cdbda4",24,-.031,.21);
            strip(t,t+1,far,far+.1,.15,0,"#988976",24,.21);
            if(t%4===0) strip(t,t+1.34,3.36,3.55,.031,.031,"#ded6bf",11,1.44);
          }
        } else {
          if(t>=19)guard(t,4.64,-1);
          strip(t,t+1,4.35,4.56,.02,.14,"#8e8670");
          strip(t,t+1,4.56,5.36,.14,.14,"#b9ac91");
        }
      }
      if(cut){
        // Underpass deck at the northern bend. The parapet runs across
        // both carriageways and the underside is dark below the beams.
        box(75,5,5.64,9.1,1.09,24.5,"#857666",1);
        box(75,5,5.49,9.17,.23,24.4,"#47413b");
        const [bx,by,bz]=at(75,5);
        solid({x:bx,z:bz,c:Math.cos(angle(75)),s:Math.sin(angle(75)),
          w:4.58,d:12.25,y0:by+5.49,y1:by+6.73,cam:true});
        box(70.52,5,6.69,.43,1.23,24.53,"#aa9c89",1);
        box(70.52,5,7.91,.52,.14,24.73,"#d7c5ae");
        for(const t of [71.4,78.6]) {
          box(t,4.76,-.62,.78,6.41,1.17,"#847961",1);
          obstruction(t-.39,t+.39,4.76,5.79,1.17);
        }
        wall(-7,83,-4.52,5.65,-1,false);
        wall(1,80,14.58,5.28,1,false);
        // Narrow upper floors above the retaining wall on the southward
        // view. Fronts are on the far side of the cutting, clear of both lanes.
        for(let i=0;i<3;i++) {
          const t=4+i*8.45,height=[9,11,8][i];
          box(t,-6.04,5.66,8.52,height,2.58,i===1?"#c9b596":"#e2d3b9",1);
          for(let j=0;j<3;j++) {
            const h=6.31+2.7*j;
            for(let k=-1;k<2;k++){
              box(t+k*2.46,-4.701,h,1.46,1.77,.11,"#dfcfb1");
              box(t+k*2.46,-4.622,h+.12,1.23,1.48,.064,"#3d4950");
              box(t+k*2.46,-4.578,h+.12,.045,1.48,.056,"#bbb8ae");
            }
            box(t,-4.71,h-.17,8.36,.157,.44,"#ebd7b9");
          }
          box(t,-6.04,5.67+height,8.57,.31,2.89,"#eae1d0");
        }
        // Recessed drainage risers and the second lift of the eastern wall.
        for(let t=6;t<76;t+=11){
          box(t,-4.44,.05,.091,5.7,.091,"#695e51");
          box(t,14.71,5.11,11.28,1.64,.45,"#d4c39e",1);
        }
        palm(m,...at(9,4.8,.14),9);
        for(const t of [3,56]) tree(t,5.15,5.4,"pine");
        for(let t=-16;t<70;t+=4) {
          for(let j=0;j<12;j++) {
            const [u,v,w]=at(t+hash2(t,j)*3.4,4.38,.32);
            maltaCanopy.spray(u,v,w,j,1.21,1.11,.73,[.122,.156,.037],.69);
          }
        }
        traffic(at,site);
        for(const t of [23,55]){
          const [a,b,c]=at(t,4.86);
          m.cyl(.117,.057,8.4,9,"#857f72",a,b,c);
          for(const sign of [-1,1]){
            m.beam([a,b+8.3,c],at(t,4.86+sign*2.52,8.65),.042,"#7d756a");
            box(t,4.86+sign*2.51,8.57,.32,.12,.81,"#dbd9d0");
          }
        }
      } else {
        traffic(at,site);
        wall(-62,62,-4.55,1.59,-1,true);
        // The crash barrier turns in front of the entry apron. Return the
        // steel section to the side of the paved spur, clear of the turn.
        for(let k=0;k<12;k++){
          const a=k*TAU/48,b=(k+1)*TAU/48;
          const p=(r,y)=>at(18.27-1.27*Math.cos(r),4.64+1.27*(1-Math.sin(r)),y);
          for(const [y,r,col] of [[.535,.057,"#625f55"],[.63,.052,"#928e87"],[.742,.059,"#c6c1b4"]])
            m.beam(p(a,y),p(b,y),r,col);
          if(k%5===0) m.beam(p(a,.01),p(a,.79),.055,"#777164");
        }
        for(const [y,col] of [[.544,"#6d6860"],[.72,"#b9b4a6"]])
          m.beam(at(18.27,4.64,y),at(19.3,4.64,y),.091,col);
        obstruction(17,17.58,5.38,.82,.88);
        box(17,5.91,.47,.17,.35,.11,"#8c8983");
        strip(17,19,5.36,6.1,.135,.135,"#b9ac91");
        strip(17,19,6.1,6.21,.135,0,"#806e5b");
        box(16.91,5.91,.57,.021,.13,.066,"#be5930");
        // Interrupted arc of pine litter on the splitter and two stone
        // joints, transverse to the carriageway.
        for(let k=0;k<57;k++){
          const a=hash2(k,88)*19-9,d=5.18+hash2(k,95)*(2.73+.2*a);
          strip(a,a+.045+hash2(k,14)*.124,d,d+.038,.161,.161,"#876345",24,.095);
        }
        for(let t=-9;t<10;t+=3)
          strip(t,t+.013,4.94-.031*t,9.8+.21*t,.16,.16,"#938975");
        // Break away the hard square end at the turn.
        m.cyl(.72,.69,.17,18,"#cdbda4",...at(9.63,5.26,-.023));
        // Tal-Abbati. The cypress avenue and chapel lie on the wedge
        // between the two one-way carriageways. Keep the turning lane open.
        const stone="#c8b18a", cap="#e4d0ab", metal="#304436";
        wall(24,68,5.41,2.24,1,false);
        for(let t=24;t<72;t+=2) {
          const d=14+.246*(t-24);
          strip(t,t+2,d,d,-.25,2.25,stone,8,.492);
          strip(t,t+2,d-.32,d+.12,2.25,2.25,cap,24,.492);
          obstruction(t,t+2,d,2.25,.38,.492);
          for(const offset of [.24,1.01,1.87]) {
            const a=t+offset;
            strip(a,a+.05,5.396,5.396,1.43+.53*hash2(t,offset),2,"#88785f",13);
          }
        }
        // Face the open end of the raised splitter and the entry apron.
        function kerbEnd(t,a,b,height) {
          const k=m.n;
          m.room(4,12);
          for(const offset of [a,b]) for(const y of [-.14,height])
            m.v(...at(t,offset,y),...rgbOf("#988974"),24);
          m.t(k,k+1,k+2);m.t(k+2,k+1,k+3);
          m.t(k,k+2,k+1);m.t(k+2,k+3,k+1);
        }
        kerbEnd(10,4.42,12,.15);
        kerbEnd(-20,5.35,5.66,.15);
        kerbEnd(19,5.6,12.87,.13);
        kerbEnd(17,4.56,6.1,.14);
        strip(19,24,12.87,12.93,.13,-.05,"#a69885");
        // North-west gate. Twin ashlar piers, lantern, cross and scrolls.
        for(const sign of [-1,1]){
          const d=9.45+sign*1.53;
          box(23.58,d,-.18,.76,3.3,.81,stone,1);
          for(const y of [.25,2.64,3.1])box(23.58,d,y,.91,.16,.9,cap,1);
          m.cyl(.24,.11,.28,8,stone,...at(23.58,d,3.26));
          m.blob(.16,.24,.16,cap,...at(23.58,d,3.68));
          box(23.86,d+sign*1.37,-.18,.64,2.37,2.2,stone,1);
          box(23.86,d+sign*1.37,2.19,.78,.15,2.31,cap);
        }
        for(let k=-9;k<=9;k++) {
          const d=k*.122;
          box(23.58,9.45+d,0,.05,2.08+.71*Math.sqrt(1-d*d/1.36),.037,metal);
        }
        for(const h of [.27,1.12,2.02])box(23.58,9.45,h,.061,.051,2.46,metal);
        for(let i=0;i<16;i++) {
          const arch=k=>at(23.58,9.45+1.46*Math.cos(k*Math.PI/16),2.42+1.27*Math.sin(k*Math.PI/16));
          m.beam(arch(i),arch(i+1),.034,metal);
        }
        box(23.58,9.45,3.64,.061,.56,.065,cap);
        box(23.58,9.45,3.97,.066,.063,.47,cap);
        m.cyl(.1,.19,.28,6,"#d3b66c",...at(23.58,9.45,3.05));
        m.cyl(.22,.035,.32,6,metal,...at(23.58,9.45,3.33));
        obstruction(23.21,23.95,9.45,3.4,7.55);
        for(let t=19;t<24;t++) strip(t,t+1,5.6,12.87,.13,.13,"#c4b59c");
        for(let t=24;t<39;t++) strip(t,t+1,8.56,10.31,.07,.07,"#cabb9d",24,.09);
        // The small chapel carries a stone dome on an octagonal drum.
        // Place it over the existing surveyed footprint, with circular
        // lights and corner urns visible above the flank wall.
        const [qx,qy,qz]=at(42,12.18);
        for(const [r,R,h,y] of [[2.93,3.18,.26,4.02],[3.19,3.19,.14,4.28],
          [2.68,2.68,1.51,4.42],[2.74,2.82,.15,5.93],[2.83,2.81,.12,6.08]])
          m.cyl(r,R,h,8,stone,qx,qy+y,qz,{glow:8});
        for(let k=0;k<8;k++){
          const a=k*TAU/8,c=Math.cos(a),s=Math.sin(a),u=qx+c*2.63,v=qz+s*2.63;
          m.cyl(.23,.17,1.36,8,cap,u,qy+4.58,v);
          m.blob(.14,.23,.14,cap,u,qy+6.36,v);
          for(let i=0;i<2;i++){
            const b=a+TAU/16,n=m.n;
            m.cyl(i?.26:.37,i?.26:.37,.14,12,i?"#443a2c":cap,0,0,0);
            for(let j=n*3;j<m.n*3;j+=3) {
              const x=m.pos[j],y=m.pos[j+1]+2.47+i*.018;
              m.pos[j]=qx+y*Math.cos(b)-x*Math.sin(b);
              m.pos[j+1]=qy+5.23+m.pos[j+2];
              m.pos[j+2]=qz+y*Math.sin(b)+x*Math.cos(b);
            }
          }
        }
        for(let i=0;i<10;i++){
          const a=i*Math.PI/20,b=(i+1)*Math.PI/20;
          m.cyl(2.36*Math.cos(a),2.36*Math.cos(b),3.09*(Math.sin(b)-Math.sin(a)),
            24,"#a69372",qx,qy+6.2+3.09*Math.sin(a),qz,{glow:8});
        }
        m.blob(.24,.24,.24,stone,qx,qy+9.41,qz);
        m.box(.085,.85,.083,cap,qx,qy+9.52,qz);
        m.box(.62,.085,.085,cap,qx,qy+10.08,qz);
        // Both carriageways share the twin-arm light. The back of the
        // octagonal sign faces the eastern approach over the island.
        const pole=at(-15,5.74);
        m.cyl(.097,.061,8.36,8,"#878984",...pole);
        for(const side of [-1,1]){
          m.beam(at(-15,5.74,8.27),at(-15,5.74+side*2.96,8.82),.047,"#b6b3a8");
          box(-15,5.74+side*2.91,8.69,.37,.13,1.09,"#f2eee4");
        }
        const [sx,sy,sz]=at(8.42,5.68,.142);
        m.cyl(.038,.036,2.4,7,"#8b8b82",sx,sy,sz);
        const first=m.n;
        m.cyl(.339,.339,.046,8,"#60625a");
        for(let i=first*3;i<m.n*3;i+=3) {
          const u=m.pos[i],v=m.pos[i+1],w=m.pos[i+2];
          m.pos[i]=sx+v*.83-w*.558;
          m.pos[i+1]=sy+2.24+u;
          m.pos[i+2]=sz+v*.558+w*.83;
        }
        // Needles and leaf litter gather mainly in the gutter against
        // the long wall under the leaning umbrella pines.
        for(let t=-46;t<59;t++) {
          const d=-3.43+.07*hash2(t,5);
          strip(t,t+1,d-.11,d+.04,.038,.038,"#755849",11);
          for(let i=0;i<(LOW?3:9);i++){
            const a=t+hash2(i,t),b=d+hash2(t,i)*.18-.22;
            strip(a,a+.047,b,b+.022,.047,.047,i%2?"#976942":"#594333",24,.041*hash2(t,i+1));
          }
        }
        // Plant the gate first so lower detail budgets retain the tall
        // tapering silhouettes in front of the chapel.
        for(const [t,d,h] of [[25.9,7.05,10.8],[26.1,12.63,11.37],[30,7.42,10.3],
          [30.5,13.06,9.35],[35,7.36,8.9],[35,13.27,10.1],[48,8,9.8],[52,9,8.46]])
          tree(t,d,h,"spire");
        // The service road is gravel. Keep its centre and the approaches
        // clear and plant only the intervening tapering strip.
        function limb(a,b,r,R) {
          // A tapered branch with bark ridges. Shared end rings overlap
          // at each elbow, even where the trunk bends towards traffic.
          const axis=new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).normalize();
          const u=new THREE.Vector3(0,0,1).cross(axis).normalize();
          const v=new THREE.Vector3().crossVectors(axis,u);
          const n=LOW?5:8,k=m.n;
          m.room(2*n,6*n);
          for(let j=0;j<n;j++) {
            const ang=TAU*j/n, c=Math.cos(ang),s=Math.sin(ang);
            const tone=hash2(k,j)*.42+.76;
            for(const [p,rad,step] of [[a,r,-r*.47],[b,R,R*.55]]) {
              const x=p[0]+axis.x*step+(c*u.x+s*v.x)*rad;
              const y=p[1]+axis.y*step+(c*u.y+s*v.y)*rad;
              const z=p[2]+axis.z*step+(c*u.z+s*v.z)*rad;
              m.v(x,y,z,84*tone,72*tone,60*tone,16);
            }
            const i=k+j*2,h=k+((j+1)%n)*2;
            m.t(i,h,i+1);m.t(i+1,h,h+1);
          }
        }
        for(let i=0;i<17;i++){
          const t=-56+i*7+3.83*hash2(i,9)-1.6,d=-5.59-hash2(i,25)*.56;
          if(!clearOfTrack(t,d,.48))continue;
          const base=at(t,d,-.21),fork=at(t+hash2(i,7)*1.3,d+.4,2.35+hash2(i,8)*1.34);
          const lean=.41+hash2(t,i)*1.95;
          const elbow=at(t-2.4+hash2(15,i)*3.54,d+lean,4.82+hash2(i,3)*2.18);
          const bark=i%3?"#463c30":"#54493a";
          const knee=[lerp(fork[0],elbow[0],.34)-.28,lerp(fork[1],elbow[1],.45),lerp(fork[2],elbow[2],.26)];
          limb(base,fork,.36,.274);
          limb(fork,knee,.29,.24);
          limb(knee,elbow,.251,.164);
          for(let j=0;j<9;j++){
            if(!clearOfTrack(t+j*.73,d-.18,1.42)) continue;
            maltaCanopy.spray(...at(t+j*.73,d-.18,.12),j*1.28,1.22*hash2(i,j),1.5,1.26,[.107,.146,.059],.73);
          }
          for(let j=0;j<8;j++){
            const a=j*2.4+i, span=1.6+3.8*hash2(i,j);
            const branch=at(t+span*Math.sin(a),d+lean+1.54*Math.cos(a),5.93+4.17*hash2(t,j));
            const source=j%3===0?knee:elbow;
            const mid=[lerp(source[0],branch[0],.49),source[1]+.67+hash2(i,j)*1.72,lerp(source[2],branch[2],.7)];
            limb(source,mid,.126,.065);
            m.beam(mid,branch,.035,bark);
            const count=LOW?5:8;
            for(let k=0;k<count;k++) {
              const key=hash2(j*i+8,k+22),sz=2.23+1.51*key;
              maltaCanopy.spray(...branch,k*2.4+.79*j,1.32*hash2(t+k,j)-.52,
                sz,sz*.9,[.156,.17,.078],.57+.54*key);
            }
          }
          g.save();
          g.globalCompositeOperation="destination-out";
          for(let j=0;j<43;j++) {
            const [a,b]=point(t+hash2(j,t)*5.8-4.52,-4.17+hash2(t,j)*2.53);
            const r=.19+.58*hash2(t+3,j);
            const shade=g.createRadialGradient(a,b,.13*r,a,b,r);
            shade.addColorStop(0,"rgba(0,0,0,.34)");shade.addColorStop(1,"transparent");
            g.fillStyle=shade;g.fillRect(a-r,b-r,r*2,r*2);
          }
          g.restore();
        }
        // Rubble boundary follows the far carriageway toward the fields.
        for(let t=-83;t<53;t+=2) {
          const d=t< -30?13.7+.014*Math.pow(-t-30,1.72):20.53+.23*t;
          const top=.6+.19*hash2(t,3);
          box(t,d,-.12,2.14,top,.62,"#948263",1);
          for(let j=0;j<5;j++) {
            const seed=hash2(j,t),pos=t-.83+j*.41;
            m.blob(.26,.14+.14*seed,.37,seed<.46?"#aa9575":"#c1af8a",
              ...at(pos,d-.05,top-.055),{rough:.24,glow:7});
            m.blob(.31,.18,.17,seed<.55?"#867658":"#aa9b7b",
              ...at(pos,d-.33,top-.29),{rough:.24,glow:7});
          }
          if((t+83)%8===0) {
            const height=5.4+hash2(t,39)*5.76, offset=1.21+hash2(t,7)*3.3;
            const u=t+hash2(12,t)*3.47;
            tree(u,d+offset,height,"pine");
            if(!LOW)for(let i=0;i<24;i++) {
              const a=i*2.4+.5,size=1.33+hash2(t,i)*1.7;
              const [x,y,z]=at(u+1.14*Math.cos(a),d+offset+1.36*Math.sin(a),height*(.53+hash2(i,t)*.25));
              maltaCanopy.spray(x,y,z,a,.83-i*.053,size,size*1.08,[.135,.18,.066],.62+.43*hash2(t,i));
            }
          }
          for(let j=0;j<(LOW?6:12);j++) {
            const size=1.25+1.31*hash2(t,j);
            maltaCanopy.spray(...at(t,d+.89,.67),j*2.37,.23+.93*hash2(j,t),size,size,[.122,.166,.032],.86);
          }
        }
        // Distant broad crowns at the outer sides of each bend. Keep
        // the forks, field entrances and both asphalt alignments clear.
        for(let t=-79;t<-40;t+=5) tree(t,-8.04,10+hash2(t,37)*3.5,"pine");
        for(let t=-27;t<1;t+=4)tree(95+hash2(t,11)*2,t-6,9+hash2(t,31)*3,"pine");
        for(let t=-63;t<=39;t+=6) tree(t,-17-9.6*hash2(t,55),7.8+hash2(t,20)*3.69,"pine");
        for(let t=-65;t<=47;t+=9){
          const u=t+hash2(39,t)*3.4;
          tree(u,-7.01-1.7*hash2(t,45),6.48+hash2(t,45)*3.68,"pine");
        }
        for(let t=-71;t<-57;t+=3) tree(t,23+hash2(72,t)*2,8+hash2(t,45)*3.71,"pine");
        for(let t=-101;t<-77;t+=4) tree(t,-7.8,8.7+hash2(t,35)*3.44,"pine");
        for(let t=-76;t<=-54;t+=5) tree(t,-5.8,7.2+hash2(t,30)*3.24,"pine");
        for(let t=-36;t<=7;t+=3) {
          const d=t< -30?-30:-16.2+Math.min(0,t+10)*.65;
          if(!clearOfTrack(t,d,3.1)) continue;
          tree(t,d,6.7+hash2(t,40)*4,"pine");
          for(let j=0;j<8;j++)
            maltaCanopy.spray(...at(t,d,.18),j*1.31,.41+j*.118,2.71,2.11,[.136,.156,.07],.91);
        }
        for(let t=-10;t<66;t+=6) tree(t,36+Math.sin(t)*2,8.7+hash2(t,23)*3.8,"pine");
        for(let t=50;t<86;t+=5)tree(t,14.67,7.2+hash2(t,23)*2.1,"pine");
        for(let t=69;t<91;t+=5)tree(t,8.14+.19*(t-69),8.42+hash2(t,27)*2.68,"pine");
        // Keep foliage off the right-hand bend and both arms of the fork.
        for(let t=-16;t<19;t+=4) tree(115+hash2(t,66)*4,t,10.6+3*hash2(t,6),"pine");
      }
    }
  }
  // The models face -X, so every route runs down from start to end.
  // Preserve the cars across nearby streaming updates, dispose on exit.
  const fleet=[];
  function clear() {
    for(const {mesh} of fleet) {scene.remove(mesh);mesh.geometry.dispose();}
    fleet.length=0;
  }
  function traffic(at,site) {
    if(fleet.length) return;
    const add=(t,kind,paint,length,start,end,position)=>{
      const model=new Builder(),car={...maltaCars.spec(fleet.length),kind,paint,length};
      maltaCars.draw(model,car,LOW,true);
      const mesh=new THREE.Mesh(model.geometry(),MAT);
      mesh.castShadow=mesh.receiveShadow=true;
      scene.add(mesh);
      fleet.push({mesh,t,site,start,end,position});
    };
    if(site===msida) {
      const outside=t=>at(t,11.6);
      add(7,1,"#8f2320",4.39,87,-15,t=>at(t,8.15));
      add(37,4,"#e7e5dc",4.36,87,-15,outside);
      add(76,2,"#536476",4.48,87,-15,outside);
    } else {
      // Route 5 is one-way on each side of the cemetery. The car visible
      // looking west travels east, towards the camera in the outer lane.
      add(9,0,"#405759",3.53,75,-68,t=>at(-t,1.65));
      add(56,1,"#a5afbc",4.39,75,-68,t=>at(-t,-1.64));
      add(39,0,"#9f3930",3.53,68,-75,t=>at(t,t< -30?
        9.64+.103*(-t-30):9.64+.228*(t+30)));
    }
  }
  ON.draw.push(dt=>{
    for(const v of fleet) {
      const {mesh,position,start,end,site}=v, p=RIG.position;
      const [x,,z]=position(v.t),gap=Math.hypot(x-p.x,z-p.z);
      const next=fleet.some(o=>o!==v && o.position===position && o.t<v.t && v.t-o.t<8);
      if(!OPT.still && !calm && !next && gap>5) v.t-=Math.min(.06,dt)*8.5*smooth(5,11,gap);
      if(v.t<end) {
        const [u,,w]=position(start);
        if(Math.hypot(u-p.x,w-p.z)>10 && !fleet.some(o=>o!==v && o.position===position && o.t>start-9)) v.t=start;
        else v.t=end;
      }
      const [a,b,c]=position(v.t),[u,h,w]=position(v.t+1);
      mesh.position.set(a,b,c);
      mesh.rotation.set(0,Math.atan2(c-w,u-a),Math.atan2(h-b,Math.hypot(u-a,w-c)),"YXZ");
      mesh.visible=gap>1.4 && Math.abs(p.x-site[0])<160 && Math.abs(p.z-site[1])<175;
    }
  });
  function palm(m,x,y,z,seed){
    const height=3.25+hash2(seed,12)*1.1;
    m.cyl(.29,.33,height,10,"#574333",x,y,z,{trim:2});
    for(let i=0;i<19;i++) m.cyl(.295+.004*i,.26+.004*i,.15,9,i%2?"#443627":"#614b32",x,y+i*height/19,z);
    // A date-palm frond is a bowed spine with two combs of pointed leaflets.
    const n=LOW?15:26, leaves=LOW?12:24;
    for(let i=0;i<n;i++){
      const a=i*2.4,c=Math.cos(a),s=Math.sin(a),k=i/n;
      const p=(t,d,fall)=>[x+c*t*(3.35-2*k)-s*d,y+height+t*(3.3+1.7*k)-t*t*(4.52-2.18*k)-fall,z+s*t*(3.35-2*k)+c*d];
      for(let j=0;j<6;j++) m.beam(p(j/6,0,0),p((j+1)/6,0,0),.029,"#68622f");
      const rgb=rgbOf(["#596127","#354819","#75823d","#3a5027"][i%4]);
      m.room(leaves*6,leaves*12);
      for(let j=0;j<leaves;j++) for(const sign of [-1,1]){
        const t=j/leaves,w=.49*Math.sin(.4+2.66*t),f=m.n;
        m.v(...p(t,0,0),...rgb,6);
        m.v(...p(t+.085,w*sign,.24),...rgb,6);
        m.v(...p(t+.058,0,0),...rgb,6);
        m.t(f,f+1,f+2);m.t(f,f+2,f+1);
      }
    }
  }
  return {draw,prepare,limits,level,clear,palm};
})();
