// Local stations along Triq il-Qasam, east and south in the Malta atlas.
// The mapped road bends slightly away from the reference axis.
"use strict";
const swieqi=(()=>{
  const theta=-Math.atan2(.92,.392), c=Math.cos(theta), s=-Math.sin(theta);
  const xy=(t,d)=>[39665+c*t-s*d,19795+s*t+c*d];
  const axis=t=>t<18?-.08*t:t<60?-1.7:t<87?-1.4-.044*(t-60):-2.53;
  const cream="#ded3be", white="#f1ebe0", steel="#575e5f", black="#27282c";
  function prepare(f) {
    if(f.x0>40280||f.x1<39500||f.z0>20290||f.z1<19600) return;
    const at=(x,z)=>f.x0===x&&f.z0===z;
    if(f.type===100) {
      // Two parking lanes. Let the shared parking pass choose occupied
      // spaces, keeping crossings, side streets and driveways clear.
      if(at(39502.6,19621.1)||at(40110.6,19826.3)) {
        f.val=7.8;f.flags|=8;
      }
      return;
    }
    // Fused outlines on the right overlap kerbs and parked cars. Move
    // their street edges only. All generated walls and hit tests use these
    // same points. Preserve original bounds for identifying the other sites.
    const shift=(index,t,d)=>{f.pts[index]=xy(t,d);};
    if(at(39561.5,19808.8)) {
      shift(0,56.4,5.65);shift(1,16.7,5.67);
      f.type=2;f.val=9.9;
    } else if(at(39699.3,19905.3)) {
      shift(4,139.3,4.93);shift(5,119.7,4.85);
      f.type=2;f.val=12.3;
    } else if(at(39660.5,19866.5)) {
      shift(11,76.5,6.7);
      f.val=7.36;
    } else if(at(39696.3,19931.8)) {
      shift(6,164.6,4.54);shift(7,147.5,4.54);
      f.type=2;f.val=12.7;
    } else if(at(39665.6,19944.5)) {
      shift(11,190.9,4.41);shift(13,186.4,4.4);shift(14,172.6,4.39);
    }
  }
  function draw(m,cx,cz,list,solid) {
    if(!list.length || Math.abs(cx-39875)>504 || Math.abs(cz-19916)>319) return;
    const within=(x,z,d)=>Math.hypot(x-cx,z-cz)<d;
    const height=(t,d)=>groundH(...xy(t,d));
    const position=(t,d,angle=theta)=>{
      const [x,z]=xy(t,d);
      m.at(x,groundH(x,z),z,angle);
    };
    const hit=(w,h,d,u=0,v=0)=>{
      const [dx,dz]=turn(u,v,m.ry);
      solid({x:m.x+m.ox+dx,z:m.z+m.oz+dz,w:w/2,d:d/2,c:m.c,s:m.s,y0:m.y-.64,y1:m.y+h,cam:true});
    };
    // The left row between the Qasam junction and the next side street
    // is absent from the building extract. Keep the garden setbacks,
    // undercrofts and narrow balconies separate for each residence.
    function terrace(start,end,depth,floors,tone,modern=false) {
      const t=(start+end)*.5, [x,z]=xy(t,depth);
      if(!within(x,z,151))return;
      position(t,depth);
      const w=end-start,h=floors*3.1,near=within(x,z,67);
      const raised=start===6.5||start===112.06||start===134;
      const paint=raised?"#3c4643":start===15.7?"#8d7462":white;
      m.box(w,h+1.95,9.44,tone,0,-1.91,-4.72,{trim:3});
      m.box(w+.078,.26,9.54,cream,0,h,-4.71);
      m.box(w-.24,.68,.21,tone,0,h+.16,-.19);
      hit(w,h,9.39,0,-4.71);
      m.box(.119,h+.15,.132,"#857e71",w*.48,.14,.184);
      if(start===55.1||start===92.43) {
        for(let j=1;j<floors;j++) for(let k=0;k<3;k++) {
          const v=-1.91-k*2.51;
          m.pane(1.14,1.76,"#495865",-w/2-.031,3.1*j+.72,v,{ry:-Math.PI/2,trim:5});
          m.box(.33,.127,1.51,cream,-w/2,3.1*j+.62,v);
        }
      }
      // Below-street garage and raised doorway.
      const door=-w*.24,garage=w*.21;
      m.pane(2.75,2.58,"#555550",garage,-.36,.042,{trim:2});
      if(near) for(let j=0;j<13;j++) m.box(2.72,.025,.064,"#464448",garage,.079+j*.159,.071);
      m.box(1.47,2.31,.062,"#42392f",door,.71,.072);
      if(near) {
        m.pane(1.24,1.29,"#66797a",door,1.49,.12,{trim:5});
        m.box(.201,.326,.116,steel,door+.968,1.86,.126);
        m.box(.34,.172,.114,cream,door+.968,2.36,.128);
        m.box(.093,.081,.19,cream,door+.431,1.55,.148);
        for(let j=0;j<5;j++)m.box(.032,1.26,.071,black,door+(j-2)*.225,1.51,.167);
        if(start===36||raised) {
          m.box(1.63,.42,.583,cream,-w*.391,-.04,1.52,{trim:1});
          for(let j=0;j<4;j++) m.blob(.367,.48,.346,j%2?"#48632e":"#647337",-w*.391-.55+j*.39,.594,1.51,{rough:.31,glow:6});
        }
      }
      m.box(1.72,.196,.43,cream,door,2.93,.19);
      for(let j=0;j<5;j++) m.box(1.75,.491+j*.148,.33,cream,door,-.31,1.51-j*.321);
      for(const a of [-1,1]) {
        const u=door+a*.837;
        m.beam([u,1.11,1.69],[u,1.765,.09],.041,steel);
        for(let i=0;i<6;i++) m.box(.039,1.03,.036,steel,u,.078+.136*i,1.69-i*.31);
      }
      for(let j=1;j<floors;j++) {
        const y=3.1*j;
        for(const a of [-1,1]) {
          const u=.232*w*a, open=raised?a<0:a===1||modern;
          const window=open?2.13:1.29, bottom=y+(open?.19:.85);
          m.pane(window,y+2.56-bottom,"#53616b",u,bottom,.036,{trim:5});
          m.box(window+.26,.129,.28,white,u,bottom-.116,.083);
          m.box(.061,y+2.56-bottom,.078,white,u,bottom,.091);
          if(!open) {
            if(raised&&near) for(const b of [-1,1]) {
              m.box(.518,1.76,.146,paint,u+b*.938,bottom,.081,{trim:2});
              for(let i=0;i<11;i++) m.box(.438,.074,.094,"#565d52",u+b*.938,bottom+.11+.146*i,.155);
            }
            continue;
          }
          const span=w*.46;
          m.box(span,.173,1.11,tone,u,y,.481);
          m.box(span,.058,.048,modern?steel:paint,u,y+1.089,1.016);
          if(modern) m.pane(span-.05,.858,"#768c94",u,y+.192,1.005,{glow:2});
          else if(near) for(let k=-9;k<=9;k++) m.box(.032,.936,.032,paint,u+span*k/19,y+.144,1.01);
          for(const b of [-1,1]) {
            m.box(.052,.94,.042,steel,u+b*(span/2-.034),y+.151,1.01);
            m.box(.046,.058,1.03,paint,u+b*(span/2-.034),y+1.089,.519);
          }
          if(near && raised) {
            const arc=t=>[u+1.23*Math.cos(t),y+2.31+.531*Math.sin(t),.32];
            for(let k=0;k<9;k++) m.beam(arc(k*Math.PI/9),arc((k+1)*Math.PI/9),.106,cream);
          }
        }
      }
    }
    terrace(6.5,15.7,-9.27,3,"#d8bd93");
    terrace(15.7,26,-9.84,3,"#d8c8a7");
    terrace(26,36,-10.21,3,"#e5d8be");
    terrace(36,44.6,-10.21,3,"#e6dcc5");
    terrace(55.1,62.9,-9.88,4,"#eee9df",true);
    terrace(62.9,72.7,-9.88,4,"#e8e5de",true);
    terrace(72.7,80.8,-10.38,3,"#ddcfa4");
    terrace(92.43,102,-10.54,4,"#d7c2a6",true);
    terrace(102,112.06,-10.84,3,"#ded1b9");
    terrace(112.06,123,-10.84,3,"#eddfc4");
    terrace(123,134,-10.77,3,"#e8e2d9");
    terrace(134,143,-10.76,3,"#c1beb3");
    terrace(143,155,-10.53,3,"#d6ccc3");
    terrace(155,165,-10.31,3,"#dedacc");
    terrace(165,174.5,-10.69,3,"#e0dacd");
    // Yellowing limestone behind the mature tree, directly across from
    // the works. An arched gateway breaks up the high boundary wall.
    if(within(...xy(102,4),124)) {
      for(let j=0;j<10;j++) {
        const t=70.5+j*4.81;
        position(t,3.78);
        m.box(4.87,2.62,.428,"#b69c78",0,-.67,0,{trim:1});
        m.box(4.9,.152,.533,cream,0,1.942);
        hit(4.86,2.02,.427);
        if(j%3===0) {
          m.box(.68,2.86,.548,cream,-1.91,-.64,0,{trim:1});
          m.box(.839,.158,.686,white,-1.91,2.17);
        }
        if([2,3,5,7,9].includes(j)) {
          const [x,z]=xy(t,4.93);
          m.at(0,0,0,0);
          maltaCanopy.tree(m,x,groundH(x,z),z,447+j,j===2?7.9:j===9?11.2:8.8,j===2?"spire":"broad");
        }
      }
      position(115,3.77,theta+Math.PI);
      m.pane(2.41,2.08,"#4c5148",0,0,.281);
      for(let i=0;i<12;i++) {
        const a=i*Math.PI/12,b=(i+1)*Math.PI/12;
        m.beam([1.29*Math.cos(a),1.94+.66*Math.sin(a),.27],
          [1.29*Math.cos(b),1.94+.66*Math.sin(b),.27],.134,cream);
      }
      const [tx,tz]=xy(121.6,3.42);
      m.at(0,0,0,0);
      maltaCanopy.tree(m,tx,groundH(tx,tz),tz,5544,10.9,"broad");
      position(128.41,-10.77);
      for(let i=-2;i<=2;i++) {
        const x=i*2.03;
        m.box(.079,10.5,.082,steel,x,-.34,1.368);
        for(let j=0;j<4;j++) {
          m.box(2.04,.082,1.44,"#887659",x,2.59*j,.719);
          if(i<2) m.beam([x,j*2.59,1.371],[x+2.03,j*2.59+2.57,1.371],.031,steel);
        }
      }
      m.box(8.97,1.84,.094,"#437e74",0,-.021,1.432);
      for(const side of [-1,1]) {
        const x=side*.429;
        m.box(.732,1.056,.716,"#446757",x,.053,2.027);
        m.box(.814,.091,.796,"#254238",x,1.09,2.027);
        m.box(.394,.151,.044,cream,x,.667,2.395);
      }
    }
    // Garden wall with a planted niche and the blind gable beyond it.
    if(within(...xy(164,4),96)) {
      for(let j=0;j<4;j++) {
        const t=156.6+j*3.86,cap=j<2?3.34:2.32;
        position(t,3.66,theta+Math.PI);
        m.box(3.91,cap+.48,.429,j<2?"#b89c75":"#c3b5a6",0,-.48,0,{trim:1});
        m.box(3.93,.14,.498,cream,0,cap);
        hit(3.9,cap,.43);
        if(j===1) {
          m.box(.857,1.01,.049,"#46413b",0,.936,.218);
          m.blob(.421,.38,.042,"#46413b",0,1.93,.218);
          for(let i=0;i<5;i++)m.blob(.236,.307,.216,"#476136",.291*Math.cos(i*3),1.137+.189*i,.358);
        }
      }
      position(172.14,8.96,theta-Math.PI/2);
      m.box(8.94,10.97,.571,"#dbd7ce",0,-.406,0,{trim:3});
      for(let i=0;i<3;i++) m.box(4.38,.192,.109,"#98938c",1.54,2.31+2.363*i,.302);
      for(const a of [-1,1])m.box(.168,5.16,.102,"#98938c",1.54+a*2.079,2.13,.302);
    }
    // Service runs loop over several side streets and fasten to poles
    // rather than spanning the junction unsupported.
    const left=[7,32,54,79,94,118,145,171,194],right=[11,35,57,70,92,111,142,167,192];
    for(const side of [-1,1]) {
      const anchors=side<0?left:right;
      for(let i=0;i<anchors.length;i++) {
        const t=anchors[i],d=axis(t)+5.02*side;
        if(!within(...xy(t,d),114))continue;
        position(t,d);
        m.cyl(.087,.069,7.58,8,"#827c70",0,-.278);
        m.box(.11,.088,1.183,steel,0,6.81);
        m.box(.364,.582,.213,"#949288",0,2.23,-side*.147);
        if(i===0)continue;
        const a=anchors[i-1],b=axis(a)+5.02*side,delta=height(a,b)-m.y;
        for(let j=0;j<3;j++) m.wire([a-t,delta+6.85,b-d+.246*j],[0,6.85,.246*j],.41+.086*j,black,.012,9);
        if(side===1&&i%2) {
          const other=left[i],d2=axis(other)-5.02;
          m.wire([0,6.37,0],[other-t,height(other,d2)-m.y+6.23,d2-d],.66,black,.018,8);
        }
      }
    }
    // Open greengrocer beside the crossing on Triq is-Swieqi. Fit the
    // canopy and produce racks against the surveyed shop wall.
    if(within(40173,19922,82)) {
      m.at(40173-3.51,groundH(40169.49,19917.89),19917.89,.706);
      m.box(6.76,3.47,.32,"#343431",0,-.22,.22);
      m.box(6.92,.258,1.78,"#be985d",0,2.81,1.07);
      m.box(6.92,.379,.093,"#d7b574",0,2.52,1.938);
      m.pane(5.37,2.29,"#4a5351",0,.16,.397,{trim:5});
      for(const side of [-1,1]) {
        const x=2.14*side;
        m.box(1.84,.089,.782,"#306b67",x,.669,.841);
        for(const a of [-1,1]) m.box(.081,.861,.512,steel,x+a*.794,-.139,.844);
        for(let i=-1;i<=1;i++) {
          const u=x+i*.589;
          m.box(.562,.202,.641,"#337975",u,.758,.83);
          for(let k=0;k<9;k++) m.blob(.083,.091,.083,
            ["#b4432a","#e19834","#8aa147"][i+1],u+((k%3)-1)*.148,.954+.034*hash2(i,k),.841+(Math.floor(k/3)-1)*.142);
        }
        hit(1.91,1,.78,x,.841);
      }
    }
    m.at(0,0,0,0);
  }
  return {prepare,draw};
})();
