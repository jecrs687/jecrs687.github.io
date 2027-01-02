// Distances in atlas metres. Each landmark shares its footprint with the
// elevation raster, navigation and collision system.
"use strict";
const maltaSites=(()=>{
  const point=[42568.4,21389.2,Math.atan2(57,55)], mercury=[mercuryTower.x,mercuryTower.z,mercuryTower.turn];
  const plateau=[40591.45,19644.75,Math.atan2(34.3,32.5)];   // the level ground round Mercury
  const stone="#d7b78b", chalk="#f2dfbd", cream="#ecece5", dark="#273445", steel="#758596", blue="#00649a";
  const both=[-1,1];
  // Pjazza Tigné in front of the mall: middle, size and height above the terrace.
  const plaza={v:11.75,w:77,d:30.5,rise:.075}, treePad=.14;
  function local([x,z,ry],u,v) {
    const [a,b]=turn(u,v,ry);
    return [x+a,z+b];
  }
  function site(f) {
    const at=(x,z)=>Math.abs(f.x0-x)<.05 && Math.abs(f.z0-z)<.05;
    if(at(40507,19550.2)) return "omit"; // secondary outline in the hotel block
    if(at(27399.9,13899.6)||at(27382.5,13895.1)) return "omit"; // fragments against the Red Tower
    if(at(13788.8,5597.6)) return "omit"; // secondary satellite outline of Dwejra Tower
    if(at(42455.7,21281.4)) return "point";
    if(at(40568,19620.8)) return "mercury";
    // The roof polygon and pitch are part of the mall, not extra buildings.
    if(at(42455.7,21332.7)||at(42466.3,21283.7)) return "omit";
    if(at(40557.9,19608.6)||at(40582.4,19634.4)) return "podium";
    if(at(40623.5,19600.4)||at(40619.7,19592.2)) return "omit"; // open paving north of Mercury House
    if(at(40594.3,19612.9)) return "house";
    return "";
  }
  function prepare(f) {
    if(f.type>=100) return true;
    maltaHeritage.prepare(f);
    f.site=site(f);
    const walls=mercuryTower.outlines[f.site];
    if(walls) {
      const xs=walls.map(p=>p[0]),zs=walls.map(p=>p[1]);
      Object.assign(f,{pts:walls.map(p=>[...p]),x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)});
    }
    if(f.site==="house") f.parapet=.95;
    if(f.site==="omit") return false;
    if(f.site==="point") {
      // Recess the shop line to leave a walkable, covered arcade.
      f.pts[1]=local(point,-39.5,-4.5);
      f.pts[2]=local(point,39.5,-4.5);
    }
    return true;
  }
  function level(x,z,h) {
    if(Math.abs(x-point[0])<72 && Math.abs(z-point[1])<72) {
      const [u,v]=turn(x-point[0],z-point[1],-point[2]);
      return lerp(15.2,h,smooth(0,16,Math.max(Math.abs(u)-40,-v-7,v-27)));
    }
    if(Math.abs(x-plateau[0])<54 && Math.abs(z-plateau[1])<58)
      return lerp(26,h,smooth(32,54,Math.hypot(x-plateau[0],z-plateau[1])));
    return h;
  }
  function paving(g) {
    for(const [loc,w,d,offset] of [[point,81,31,-4],[plateau,76,61,-33]]) {
      g.save(); g.translate(loc[0],loc[1]);g.rotate(-loc[2]);
      g.fillStyle="#ff0080";g.fillRect(-w*.5,offset,w,d);g.restore();
    }
  }
  function prepareProps() {
    maltaHeritage.props();
    for(let j=-8;j<=8;j++) W3D.block(...local(point,j*4.75,0),.68,.76,point[2],14.9,19.6);
    W3D.plat(...local(point,0,plaza.v),plaza.w,plaza.d,point[2],15.2+plaza.rise);
    // Young, bare street trees, each in a square of pale open paving and
    // held by timber stakes.
    for(const e of both) for(let i=0;i<4;i++) {
      const [x,z]=local(point,e*(7.5+9*i),8.4), seed=i+(e>0?4:0);
      W3D.round(x,z,.42,3);
      W3D.plat(x,z,3.1,3.1,0,groundH(x,z)+treePad);
      W3D.put(x,z,(m,near=true)=>{
        const bark="#4a3d33";
        m.box(3.1,.05,3.1,"#cfc6b4",0,treePad-.055,0,{trim:3});m.box(.9,.06,.9,"#574a3c",0,.09,0);
        if(near) for(let k=-3;k<=3;k++) { m.box(3.1,.012,.05,"#8d8677",0,.135,k*.44);m.box(.05,.012,3.1,"#8d8677",k*.44,.135,0); }
        m.cyl(.085,.06,2.9,7,bark,0,.05,0);
        for(const [a,b] of [[-.3,-.3],[.3,-.3],[.3,.3],[-.3,.3]]) m.cyl(.045,.045,1.7,6,"#a5855c",a,.05,b);
        for(const v of both) m.beam([-.3,1.55,v*.3],[.3,1.55,v*.3],.03,"#a5855c");
        const limb=(p,a,up,l,w,n)=>{
          const q=[p[0]+Math.cos(a)*l*Math.cos(up),p[1]+l*Math.sin(up),p[2]+Math.sin(a)*l*Math.cos(up)];
          m.beam(p,q,w,bark);
          if(n) for(let k=0;k<3;k++) limb(q,a+(k-1)*.85+.5*(hash2(k+n*5,seed)-.5),clamp(up+.35*(hash2(k,seed+n)-.3),.35,1.35),l*.66,w*.58,n-1);
        };
        for(let k=0;k<4;k++) limb([0,2.1+.27*k,0],k*2.4+seed,.85,.95,.04,near?2:1);
      });
    }
  }

  // Individual freestanding letters cast shadows and read from above.
  function lettering(m,y,z,scale) {
    const glyph=[
      [[0,1,1,1],[.5,1,.5,0]],[[0,0,0,1],[1,0,1,1],[0,.5,1,.5]],
      [[0,0,0,1],[0,0,1,0],[0,.5,.85,.5],[0,1,1,1]],
      [[0,0,0,1],[0,1,.75,1],[.75,1,1,.84],[1,.84,1,.64],[1,.64,.75,.49],[.75,.49,0,.49]],
      [],[[.5,0,.5,1]],[[0,0,0,1],[0,1,1,0],[1,0,1,1]],null
    ];
    glyph[7]=glyph[0];
    const stroke=(a,b)=>m.beam(a,b,.066*scale,blue);
    glyph.forEach((lines,i)=>{
      const left=[-4.75,-3.55,-2.35,-.63,.68,1.81,2.54,3.77][i];
      const p=(x,h)=>[(x+left)*scale,y+h*scale*1.35,z];
      for(const [a,b,c,d] of lines) stroke(p(a,b),p(c,d));
      if(i===4) {
        const ring=t=>p(.49+.604*Math.cos(t),.5+.464*Math.sin(t));
        for(let j=0;j<24;j++) stroke(ring(j*TAU/24),ring((j+1)*TAU/24));
        m.blob(.099*scale,.099*scale,.064*scale,blue,...p(.49,.5),{rough:0});
      }
    });
  }
  function pitch(m,near) {
    // Service terrace and photovoltaic arrays outside the perimeter net.
    m.box(72,.41,13,"#cbc3b3",0,-.39,52.9);
    function array(x,z,n,d) {
      m.box(n,.11,d,steel,x,.21,z);
      m.floor(n-.09,d-.09,"#253f5d",x,.333,z);
      if(!near) return;
      for(let j=1;j<n;j+=1.08) m.floor(.035,d,"#81929e",x+j-n/2,.347,z);
      for(let j=1;j<d;j+=1.71) m.floor(n,.037,"#95a5b7",x,.348,z+j-d/2);
    }
    for(let j=-2;j<=2;j++) array(-35.24,j*17.83,4.56,17.1);
    for(let j=-1;j<=1;j++) array(j*20.48,50.8,19.46,6.88);
    for(let j=-3;j<=3;j++) {
      m.box(2.89,1.11,1.52,cream,j*4.19,.04,56.7);
      for(const s of both) m.cyl(.54,.54,.088,12,steel,j*4.19+s*.69,1.15,56.7);
    }
    const turf="#4c8747", line="#ebeee3";
    m.floor(61,91,turf,0,.016,0);
    for(let i=-6;i<=6;i+=2) m.floor(60.94,6.94,"#528f50",0,.034,i*6.98);
    const stripe=(w,d,x,z)=>m.floor(w,d,line,x,.066,z);
    stripe(56,.14,0,0);
    for(const s of both) {
      stripe(.14,86,s*28,0);stripe(56,.14,0,s*43);
      for(const [w,d] of [[35,14.5],[15,5]]) {
        stripe(w,.14,0,s*(43-d));
        for(const e of both) stripe(.14,d,e*w*.5,s*(43-d*.5));
      }
      for(const e of both) m.cyl(.074,.074,2.44,7,line,e*3.66,0,s*43);
      m.box(7.47,.14,.14,line,0,2.39,s*43);
      m.box(65,.87,.3,"#9e9d93",0,0,s*46.1);
      m.box(.31,.87,92,"#9e9d93",s*32.48,0,0);
      for(let j=-6;j<=6;j++) {
        m.cyl(.07,.07,4,6,steel,j*5.36,0,s*46);
        m.cyl(.07,.07,3,6,steel,s*32.4,0,j*7.6);
      }
      if(near) {
        for(let i=-9;i<=9;i++) m.beam([i*.4,2.4,43*s],[i*.4,.02,44.36*s],.018,line);
        for(let i=1;i<=8;i++) m.box(64,.022,.022,steel,0,i*.47,s*46);
        for(const x of [-31,31]) {
          m.cyl(.19,.118,11.3,10,steel,x,0,s*38);
          for(let i=-2;i<=2;i++) m.box(.55,.87,.34,cream,x+i*.58,11,s*38,{glow:NIGHT});
        }
      }
    }
    const p=t=>[8.2*Math.cos(t),.069,8.2*Math.sin(t)];
    for(let i=0;i<40;i++) m.beam(p(i*TAU/40),p((i+1)*TAU/40),.063,line);
    m.cyl(.19,.19,.077,8,line);
  }
  function mall(m,near) {
    m.at(point[0],15.2,point[1],point[2]);
    // Dark setts in Pjazza Tigné, interrupted by parallel stainless
    // drainage slots. Keep the surface inside the level terrace.
    m.floor(plaza.w,plaza.d,"#86766e",0,plaza.rise,plaza.v,{trim:3});
    if(near) {
      for(let j=-9;j<=12;j++) {
        const z=9.25+1.3*j;
        m.floor(77,.021,"#514944",0,.083,z);
        for(let k=-9;k<=9;k++) m.floor(.018,1.3,"#635852",4*k+(j%2)*1.18,.086,z+.65);
      }
      for(const z of [2.4,10.8,19.2,25.3]) {
        m.floor(77,.24,steel,0,.094,z);
        m.floor(77,.112,dark,0,.104,z);
        for(let k=-38;k<=38;k++) m.floor(.035,.24,cream,k,.112,z);
      }
    }
    // The shop wall sits behind the retained arcade. The rear wing follows
    // the slightly different alignment of the football pitch.
    m.box(79,17,19,"#e5d1b3",0,-5,-14,{trim:1});
    for(const y of [0,5.8]) m.pane(78.85,4.73,"#a78a65",0,y,-4.48,{trim:1});
    m.box(79,1.34,4.93,stone,0,4.47,-2.14,{trim:1});
    m.box(79,1.38,4.97,chalk,0,10.62,-2.15,{trim:1});
    for(const y of [4.74,5.4,5.71,10.56,11.83])
      m.box(79.3,.16,5.4,chalk,0,y,-2.08);
    for(let j=-8;j<=8;j++) {
      const x=j*4.75;
      m.box(.69,2.98,.74,stone,x,-.22,0,{trim:1});
      m.box(.89,.42,.92,chalk,x,0,0);
      m.box(.91,.21,.91,chalk,x,2.59,0);
      m.box(.69,1.08,.7,stone,x,5.86,0,{trim:1});
      // Square pillars, tapering a little toward the capital.
      m.box(.62,3.4,.62,"#ead0a2",x,6.98,0,{tx:.84,tz:.84,trim:3});
      for(const y of [5.83,6.85,7.04,10.34,10.49]) m.box(.818,.143,.84,chalk,x,y,0);
      if(j===8) continue;
      // A ring of individual tapered stone voussoirs above each opening.
      const mid=x+2.375;
      if(near) {
        // Recessed dentils and the keystone above each arcade bay.
        m.box(.37,.49,.94,chalk,mid,4.75,0,{tx:1.29});
        for(let k=-4;k<=4;k++) m.box(.26,.213,.36,stone,mid+.51*k,10.33,.393);
        for(const side of both) {
          const u=mid+side*1.16;
          m.box(.139,2.87,.51,"#c7ac81",u+side*.903,6.91,-4.251,{trim:1});
          m.box(1.69,.069,.13,steel,u,8.49,-4.34);
          m.box(.211,.154,4.68,"#b39472",mid+side*1.81,4.25,-2.02,{trim:1});
          m.box(1.96,.14,.49,chalk,u,6.95,-4.33);
          m.box(1.94,.23,.56,chalk,u,9.45,-4.31);
          m.box(.08,2.39,.13,steel,u,7.08,-4.34);
        }
      }
      for(let k=0;k<16;k++) {
        const base=m.n;
        m.room(10,24);
        for(const a of [k*Math.PI/16,(k+1)*Math.PI/16]) {
          const u=mid+2.035*Math.cos(a),v=2.77+2.035*Math.sin(a);
          const color=rgbOf(k%3?stone:chalk);
          m.v(u,v,-.37,...color);m.v(u,v,.376,...color);
          m.v(mid+2.361*Math.cos(a),2.77+2.361*Math.sin(a),.376,...color);
          m.v(u,v,.34,...rgbOf(stone));m.v(u,5.41,.34,...rgbOf(stone));
        }
        for(const [a,b] of [[0,1],[1,2],[3,4]]) {
          m.t(base+a,base+b,base+a+5);m.t(base+a+5,base+b,base+b+5);
        }
      }
      for(let i=0;i<2;i++) {
        const u=mid+(i-.5)*2.28;
        m.pane(2.23,3.54,j%3?"#405766":"#735c48",u,.05,-4.42,{trim:5,glow:Math.abs(j)<3?NIGHT:0});
        m.box(.074,3.58,.1,dark,u-1.107,.05,-4.35);
        m.pane(1.64,2.32,"#465665",u,7.12,-4.43,{trim:5});
        if(near) {
          // Paired sliding doors and illuminated shop window displays.
          if(j===-1 || j===0) {
            m.box(.047,2.89,.13,steel,u,.04,-4.245);
            m.box(2.16,.074,.13,"#cce1de",u,1.31,-4.24);
            for(const side of both) m.box(.04,.67,.12,cream,u+side*.12,.89,-4.14);
          } else {
            const tone=["#cf8b58","#7f5473","#99a99a","#d6b381"][(j+10)%4];
            m.pane(1.42,1.84,tone,u,.53,-4.28,{glow:ALWAYS});
            m.box(1.79,.21,.38,cream,u,.29,-4.15);
            for(const side of both) {
              m.cyl(.126,.194,.77,8,side<0?dark:chalk,u+side*.31,.51,-4.08);
              m.blob(.144,.19,.124,chalk,u+side*.31,1.44,-4.09);
              m.box(.47,.36,.19,side<0?blue:stone,u+side*.31,.99,-4.08,{tx:1.25});
            }
          }
          m.box(.14,.22,.49,cream,u,5.19,.53);
          m.box(2.16,.086,.19,steel,u,2.88,-4.31);
          m.box(.056,.86,.072,steel,u+.91,1.1,-4.265);
          m.box(.65,.072,.41,"#fff6cb",u,4.36,-2.05,{glow:NIGHT});
        }
      }
      m.box(4.62,.79,.155,j===-1||j===0?cream:dark,mid,3.57,-4.34);
    }
    m.at(point[0],15.2,point[1],point[2]);
    lettering(m,3.661,-4.242,.43);
    // One long roof sweeps out over the arcade and lifts toward its edge.
    const skin=(p,q,col,tag)=>{
      const k=m.n;m.room(4,6);
      for(const [x,[y,z]] of [[-40.5,p],[40.5,p],[40.5,q],[-40.5,q]]) m.v(x,y,z,...rgbOf(col),tag);
      m.t(k,k+1,k+2);m.t(k,k+2,k+3);
    };
    const roof=[[11.9,-4.6],[12.02,-1.5],[12.4,1],[13,3.1],[13.75,4.7],[14.02,4.85],[14.2,4.6],[13.9,2.6],[13.6,-1],[13.4,-6],[13.3,-12]];
    for(let i=1;i<roof.length;i++) skin(roof[i],roof[i-1],i<5?"#e9dcc0":"#f3ead6",24);
    for(const s of both) for(let i=1;i<5;i++) {
      // Close the ends between the soffit and the upper skin.
      const a=roof[i-1],b=roof[i],up=z=>13.6+.1*Math.max(0,z)+(z>4?.1:0),k=m.n;m.room(4,6);
      for(const [y,z] of [a,b,[up(b[1]),b[1]],[up(a[1]),a[1]]]) m.v(s*40.5,y,z,...rgbOf("#e9dcc0"),24);
      s<0?(m.t(k,k+1,k+2),m.t(k,k+2,k+3)):(m.t(k,k+2,k+1),m.t(k,k+3,k+2));
    }
    // Glass porch on slim posts before the main doors.
    m.box(19.16,.09,4.25,"#25688e",0,5.74,2.43,{glow:2});
    m.box(19.22,.16,.081,"#1e4d74",0,5.64,4.56);
    for(let j=-4;j<=4;j++) for(const side of both) {
      const u=j*2.375+.073*side;
      m.box(.049,.137,4.26,steel,u,5.62,2.43);
      if(j%2===0) m.beam([u,4.31,.38],[u,5.66,3.87],.037,steel);
    }
    // Braced white sign frame just behind the raised rooftop lettering.
    for(let i=-3;i<=3;i++) {
      const u=i*1.46;
      m.beam([u,14,4.36],[u,15.03,4.36],.041,chalk);
      m.beam([u,15.03,4.36],[u,13.87,2.28],.044,chalk);
    }
    m.box(9.85,.072,.08,chalk,0,14.18,4.36);
    lettering(m,14.1,4.55,.95);
    m.at(42522.9,27.2,21340.35,.716);
    m.box(76,19,94,"#dbcbb6",0,-19,0,{trim:1});
    pitch(m,near);
  }
  function draw(f,m,near) {
    if(f.site!=="point" && f.site!=="mercury") return false;
    const prev=[m.x+m.ox,m.y,m.z+m.oz,m.ry];
    if(f.site==="point") mall(m,near);
    else mercuryTower.draw(m,near);
    m.at(...prev);
    return true;
  }
  function lens(x,z,aspect) {
    // Add headroom at the tall arrivals, blending back to the
    // walking lens before the adjoining lanes. Keep portrait signage in shot.
    const narrow=1-smooth(.48,1,aspect);
    return 13*(1-smooth(18,42,Math.hypot(x-42663,z-22492)))
      +(31+7*narrow)*(1-smooth(58,91,Math.hypot(x-mercury[0],z-mercury[1])))
      +(15+33*narrow)*(1-smooth(8,20,Math.hypot(x-42176,z-25571)))
      +19*(1-smooth(12,28,Math.hypot(x-42945,z-22214)))
      +19*(1-smooth(42,71,Math.hypot(x-40882,z-19740)))
      +20*narrow*(1-smooth(26,48,Math.hypot(x-point[0],z-point[1])));
  }
  return {prepare,level,paving,prepareProps,draw,point,mercury,lens};
})();
