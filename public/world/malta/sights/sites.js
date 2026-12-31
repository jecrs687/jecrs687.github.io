// Distances in atlas metres. Each landmark shares its footprint with the
// elevation raster, navigation and collision system.
"use strict";
const maltaSites=(()=>{
  const point=[42568.4,21389.2,Math.atan2(57,55)], mercury=[40591.45,19644.75,Math.atan2(34.3,32.5)];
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
    if(Math.abs(x-mercury[0])<54 && Math.abs(z-mercury[1])<58)
      return lerp(26,h,smooth(32,54,Math.hypot(x-mercury[0],z-mercury[1])));
    return h;
  }
  function paving(g) {
    for(const [loc,w,d,offset] of [[point,81,31,-4],[mercury,76,61,-33]]) {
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
    for(const s of both) {
      const [x,z]=local(point,s*2.375,0);
      m.at(x,15.2,z,point[2]);
      lettering(m,3.661,-4.242,.43);
    }
    m.at(point[0],15.2,point[1],point[2]);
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
    m.box(9.8,.07,3.4,"#a9c6bd",0,5.02,2.3,{glow:2});
    for(let j=-3;j<=3;j++) m.box(.07,.13,3.5,steel,j*1.6,4.9,2.3);
    for(const s of both) { m.cyl(.07,.07,5,8,steel,s*4.6,.05,3.8);m.box(.09,.14,3.5,steel,s*4.85,4.9,2.3); }
    lettering(m,14.1,4.55,.95);
    m.at(42522.9,27.2,21340.35,.716);
    m.box(76,19,94,"#dbcbb6",0,-19,0,{trim:1});
    pitch(m,near);
  }
  // Two stacked blocks, the upper turned twelve degrees. On every face the
  // white corner of the upper block sweeps down to the opposite corner of
  // the lower one. The ribs of each block bend together into the end of
  // that sweep, leaving dark, open terraces between them.
  function tower(m,near) {
    m.at(mercury[0],26,mercury[1],mercury[2]);
    const height=122, floor=height/33, high=12.1*floor, low=9.3*floor, L=23.15, D=9.63;
    const twist=y=>smooth(9*floor,12*floor,y)*Math.PI/15;
    function station(y,x,z) {
      const [u,v]=turn(x,z,twist(y));
      return [u,y,v];
    }
    // u runs to the right as seen from outside, o is the distance out.
    const on=[(u,y,o)=>station(y,u,D+o),(u,y,o)=>station(y,L+o,-u),
      (u,y,o)=>station(y,-u,-D-o),(u,y,o)=>station(y,-L-o,u)];
    const n=near?10:5;
    function perimeter(y,w,d) {
      const pts=[];
      for(let i=0;i<4;i++) {
        const x=i===0||i===3?1:-1,z=i<2?1:-1;
        for(let j=0;j<=n;j++) {
          const a=(i+j/n)*Math.PI*.5;
          pts.push(station(y,(w-1.68)*x+1.68*Math.cos(a),(d-1.68)*z+1.68*Math.sin(a)));
        }
      }
      return pts;
    }
    function band(y,h,w,d,color,cap=false) {
      const a=perimeter(y,w,d),b=perimeter(y+h,w,d);
      const k=m.n, size=a.length;
      m.room(2*size+1,9*size);
      for(const layer of [a,b]) for(const v of layer) m.v(...v,...rgbOf(color));
      const center=cap?m.v(0,y+h,0,...rgbOf(color)):0;
      for(let j=0;j<size;j++) {
        const p=k+j,q=k+(j+1)%size;
        m.t(p,p+size,q);m.t(q,p+size,q+size);
        if(cap) m.t(center,q+size,p+size);
      }
    }
    // Rows of points joined into a skin. Each row runs left to right and
    // the rows rise, seen from outside.
    function skin(rows,color,tag=0) {
      const k=m.n,size=rows[0].length;
      m.room(rows.length*size,6*rows.length*size);
      for(const row of rows) for(const p of row) m.v(...p,...rgbOf(color),tag);
      for(let i=1;i<rows.length;i++) for(let j=1;j<size;j++) {
        const d=k+i*size+j,c=d-1,b=d-size,a=b-1;
        m.t(a,b,d);m.t(a,d,c);
      }
    }
    // Sweep a slightly folded white blade along a curve [u,y,half width].
    const fold=near?[[-1,-.3],[-1,.4],[-.16,.55],[0,.37],[.16,.55],[1,.4],[1,-.3]]:[[-1,-.3],[-1,.46],[1,.46],[1,-.3]];
    function blade(face,path,out=1) {     // the sweeps rise out of the flat corners
      skin(path.map(([u,y,w],i)=>{
        const [a,b]=path[Math.max(0,i-1)],[c,d]=path[Math.min(path.length-1,i+1)],l=Math.hypot(c-a,d-b);
        const lift=out===1?.94:lerp(.7,1.15,Math.sin(Math.PI*i/(path.length-1)));
        return fold.map(([t,o])=>face(u+t*w*(d-b)/l,y-t*w*(c-a)/l,o*lift));
      }),cream);
    }
    band(-3,3,23.51,9.91,dark);
    for(let i=0;i<33;i++) {
      const y=i*floor, waist=i>=9 && i<12;
      band(y,floor,waist?21.63:22.79,waist?7.95:8.84,waist?"#182935":"#3b4d63");
      if(waist) band(y,.18,22.51,8.54,"#a5acb0");
      // Deep white balcony edges on the long sides only. The narrow ends
      // are flush blue glass between the ribs.
      const fascia=(face,y)=>{
        const e=L-1.2,row=(h,o)=>[face(-e,h,o),face(e,h,o)];
        skin([row(y,-1.2),row(y,0),row(y+.66,0),row(y+.66,-1.2)],cream);
      };
      if(!waist) for(const k of [0,2]) fascia(on[k],y);
      if(waist) continue;
      const ry=twist(y);
      for(const s of both) for(let j=-3;j<=3;j++) {
        const lit=hash2(i*7+j,s+5)<.16;
        const p=station(y,s*22.86,2.24*j);
        m.pane(1.4,floor-.07,(i+j)%3?"#4a7fc4":"#5b90cf",...p,{ry:ry+s*Math.PI/2,...(lit?{trim:5}:{glow:2})});
      }
      for(const side of both) {
        for(let j=-9;j<=9;j++) {
          const light=hash2(i,j+side*43)<.21;
          const p=station(y+.25,j*2.25,side*8.88);
          m.pane(2.15,floor-.34,light?"#f6ca8c":j%3?"#476074":"#37485a",...p,{ry:ry+(side<0?Math.PI:0),trim:5,glow:light?NIGHT:0});
        }
        if(i>0) {
          const face=on[side<0?2:0],e=L-1.6;
          skin([[face(-e,y+.66,-.12),face(e,y+.66,-.12)],[face(-e,y+1.52,-.12),face(e,y+1.52,-.12)]],"#9fb6c4",2);
          m.beam(face(-e,y+1.55,-.12),face(e,y+1.55,-.12),.04,steel);
        }
        // Party screens divide the terraces behind each rib.
        if(near) for(let j=-2;j<=2;j++) {
          const p=station(y+.6,j*6.9,side*9.15);
          m.box(.16,floor-.6,.72,"#d5d6d1",...p,{ry});
        }
      }
    }
    // Rounded white corners run the whole height through the turn.
    const levels=[0,...Array.from({length:near?9:4},(_,i)=>floor*(9+3*i/(near?8:3))),height];
    for(let c=0;c<4;c++) {
      const left=on[c],right=on[(c+1)%4],U=c%2?D:L,V=c%2?L:D,r=1.9;
      skin(levels.map(y=>{
        const row=[left(U-2.15,y,-.3),left(U-2.15,y,.42)];
        for(let j=0;j<=(near?5:2);j++) {
          const a=j/(near?5:2)*Math.PI/2,[p,,q]=left(U-r+(r+.46)*Math.sin(a),y,-r+(r+.46)*Math.cos(a));
          row.push([p,y,q]);
        }
        row.push(right(-V+2.15,y,.42),right(-V+2.15,y,-.3));
        return row;
      }),cream);
    }
    const curve=(P,w,k)=>{
      const out=[];
      for(let i=0;i<=k;i++) {
        const t=i/k,s=1-t,c=[s*s*s,3*s*s*t,3*s*t*t,t*t*t];
        out.push([0,1].map(a=>c.reduce((v,q,j)=>v+q*P[j][a],0)).concat(w(t)));
      }
      return out;
    };
    for(let c=0;c<4;c++) {
      const U=c%2?D:L,count=c%2?6:5,face=on[c],wide=c%2?.6:.47,k=near?9:4;
      const gap=2*(U-2.15)/(count+1);
      blade(face,curve([[U-1.3,low-7],[U-1.3,low+.9],[1.3-U,high-.9],[1.3-U,high+7]],
        t=>.55+smooth(0,.3,t)*smooth(0,.3,1-t)*(.5+.4*Math.abs(2*t-1)),near?18:8),2);
      for(let i=0;i<count;i++) {
        const u=(i-(count-1)/2)*gap;
        for(const s of both) {
          // s=1: upper ribs, ending low at the right. s=-1: the same turned
          // half a circle, for the lower ribs ending high at the left.
          const far=(U-s*u)/(2*U),node=[s*(U-2),s>0?low+1.4:high-1.4],bend=(s>0?high:low)+s*(.7+1.5*(1-far));
          const P=[node,[lerp(node[0],u,.62),lerp(node[1],bend,.62)],[u,bend],[u,bend+s*4.6]];
          const path=[...curve(P,t=>lerp(.17,wide,smooth(0,.75,t)),k),[u,s>0?height:0,wide]];
          blade(face,s>0?path:path.reverse());
        }
      }
    }
    band(height-1.1,1.1,23.45,9.93,cream,true);
    // Curved fins between the ribs roll over the edge of the roof.
    if(near) for(const k of [0,2]) for(let j=0;j<36;j++) {
      if(j%6===0) continue;
      const u=(j/36-.5)*41.6,arc=a=>on[k](u,height-3+3.1*Math.sin(a),-1.9+2.1*Math.cos(a));
      m.beam(on[k](u,height-4.6,.2),arc(0),.13,cream);
      for(let i=0;i<4;i++) m.beam(arc(i*Math.PI/8),arc((i+1)*Math.PI/8),.13,cream);
    }
    m.at(mercury[0],26+height,mercury[1],mercury[2]+Math.PI/15);
    m.box(29,3.6,7.4,cream,-1.5,0,0,{trim:3});
    m.box(29.5,.3,7.9,"#dcdcd4",-1.5,3.6);
    for(const e of both) {
      for(let j=-4;j<=4;j++) m.pane(2.5,2.3,"#476074",j*3-1.5,.25,e*3.73,{ry:e<0?Math.PI:0,trim:5});
      m.box(43,.05,.05,steel,0,1.1,e*9.1);
      m.box(43,.96,.03,"#9fb6c4",0,.08,e*9.1,{glow:2});
      for(let j=-3;j<=3;j++) {
        m.cyl(.05,.05,2.1,6,steel,j*4.9,0,e*6.3);
        m.cyl(1.35,.05,.42,8,"#f3efe4",j*4.9,2,e*6.3);
      }
    }
    // The pool lies along one edge and ends in a round terrace.
    m.box(17,.3,2,"#5fb3cf",-9,.02,-6.6,{glow:2});
  }
  function draw(f,m,near) {
    if(f.site!=="point" && f.site!=="mercury") return false;
    const prev=[m.x+m.ox,m.y,m.z+m.oz,m.ry];
    if(f.site==="point") mall(m,near);
    else tower(m,near);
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
