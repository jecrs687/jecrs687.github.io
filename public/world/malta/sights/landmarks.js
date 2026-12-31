// Landmark shells use the same streamed meshes and surveyed collision rings as
// the rest of Malta. Match by position, since offsets change on a map rebuild.
"use strict";
const maltaDetails=[vallettaSights,centralSights,northernSights,harbourSights,stJuliansSights,vallettaWalls,maltaStairs,vallettaChurches,stPublius,floriana,{build:mostaSolids}];
function maltaRoof(f,base,standard) {
  if(f.mer || f.spi) return f.top;
  for(const site of maltaDetails) {
    const height=site.roof?.(f,base,standard);
    if(height!=null) return height;
  }
  if(f.monument) return groundH(f.monument.x,f.monument.z)+f.monument.h;
  if(f.site==="point") return 27.2;
  if(f.site==="mercury") return 148;
  if(f.site==="podium") return 33.6;
  if (isMosta(f)) return base+55;
  if (isPortomaso(f)) return base+97.5;
  if (isStJohns(f)) return 68;
  return standard;
}
// The six steps of the Rotunda, along the axis of its porch.
const mostaSteps=[0,1,2,3,4,5].map(j=>({w:36.7-j*.26, d:13.46-j*.48, z:29.73-j*.24, top:-.01+j*.2}));
// The floor of the roof, which carries Emma: below the parapet, or at the
// foot of the domes and towers. `top` is the highest part of the building.
function maltaDeck(f,top) {
  if(isMosta(f)) return mostaPlace.y()+13.4;
  return top-(f.parapet||0);
}
// The terraces of the forts are bare rock, dust and dry weeds, each a little different. Drawn as rough ground (tag 29).
const fortDeck=f=>["#b5aa97","#a59b88","#978f7e","#ada08b"][Math.floor(4*hash2(f.id,83))];
const mapped=(type,x,z)=>f=>f.type===type && Math.abs(f.x0-x)<1 && Math.abs(f.z0-z)<1;
const isMosta=mapped(3,34849.7,21041.2), isPortomaso=mapped(8,40866.5,19724.2), isStJohns=mapped(3,42672.2,22419.7);
// Local +Z points out across the square, normal to the portico frontage.
const mostaPlace={x:34878,z:21087.5,ry:Math.atan2(9.5,33.9),y:()=>groundH(34889,21119)};
function maltaLandmarks(f,m,near,base,top) {
  for(const site of maltaDetails) if(site.draw?.(f,m,near,base,top)) return true;
  if (f.monument) { maltaHeritage.draw(f,m,near,top); return true; }
  if (maltaSites.draw(f,m,near)) return true;
  // malta/valletta/st-johns.js draws the cathedral and swaps the plain front for the detailed one.
  if (isStJohns(f)) return true;
  const mosta=isMosta(f);
  if (!mosta && !isPortomaso(f)) return false;
  const prev = [m.x+m.ox, m.y, m.z+m.oz, m.ry];
  if (mosta) {
    m.at(mostaPlace.x,mostaPlace.y(),mostaPlace.z,mostaPlace.ry);
    mostaRotunda(m,near);
  } else {
    m.at(40881.9,top-97.5,19739.6,-Math.atan2(20.2,20.3));
    portomasoTower(m,near,top-base);
  }
  m.at(...prev);
  return true;
}

// Everything on the Mosta roof that stands higher than its lowest floor:
// the sacristies, the porch, the belfries, and the drum and dome in rings.
function mostaSolids() {
  const {x,z,ry}=mostaPlace, y=mostaPlace.y(), foot=y+12;
  function part(u,v,w,d,top) {
    const [a,b]=turn(u,v,ry);
    W3D.block(x+a,z+b,w,d,ry,foot,y+top);
  }
  part(.5,-29.45,36.85,25.95,17.53);
  part(1.8,29.95,38.3,8.8,15.9);
  for(let i=0;i<8;i++) part(1.8,29.9,26.4,7.6*(1-i/8),15.9+3.3*(i+.5)/8);
  for(const s of [-1,1]) {
    part(1.8+s*15.1,29.4,6.8,6.8,29.55);
    part(1.8+s*15.1,29.4,4.6,4.6,30.4);
  }
  const ring=(r,top,from=12)=>W3D.round(x,z,r,top-from,y+from);
  for(const [r,top,from] of [[26.6,18.9],[25.5,29.5],[26.75,30.7,29.5],[25.75,32.2],[24.85,33.4],[24,35.3]]) ring(r,top,from);
  for(let r=23.2;r>3.5;r-=.5) ring(r,mostaDome(r-.25));
  ring(2.5,53.9);
  // Boxes inside the rings, for the camera: it only knows boxes.
  part(0,0,36,36,30);
  part(0,0,23,23,40);
}
const mostaDome=r=>35.5+15.4*(1-(r/23.2)**1.6);

function mostaRotunda(m,near) {
  const stone="#e8c68c", chalk="#f3d9a6", buff="#d2ab74", shadow="#a27c4e", dark="#3b2f2a", plaster="#e4b87c", soot="#a08e70", glass="#46423d";
  const n=near?72:36, sides=[-1,1], {archway,fluted,roll,frond}=maltaStone;
  // A single continuous stone surface for drum mouldings and the stepped
  // springing of the dome. Profiles are [height, radius, tint] bottom up.
  function lathe(rows,n0=n) {
    const start=m.n;
    m.room(n0*rows.length,6*n0*(rows.length-1));
    for (const [y,r,col] of rows) {
      const rgb=rgbOf(col);
      for (let i=0;i<n0;i++) {
        const a=TAU*i/n0;
        m.v(Math.sin(a)*r,y,Math.cos(a)*r,...rgb,24);
      }
    }
    for (let j=1;j<rows.length;j++) for (let i=0;i<n0;i++) {
      const a=start+(j-1)*n0+i,b=start+(j-1)*n0+(i+1)%n0;
      m.t(a,b,a+n0); m.t(a+n0,b,b+n0);
    }
  }
  // Round-headed recess, or a full circular relief when h is zero.
  function inset(x,y,z,r,h,col) {
    if (h) m.pane(r*2,h,col,x,y,z);
    const count=near?16:8, rgb=rgbOf(col);
    m.room(count+2,count*3);
    const center=m.v(x,y+h,z,...rgb);
    for (let i=0;i<=count;i++) {
      const a=(h?Math.PI:TAU)*i/count;
      const p=m.v(x+r*Math.cos(a),y+h+r*Math.sin(a),z,...rgb);
      if (i) m.t(center,p-1,p);
    }
  }
  // Heights follow the 56.3 m lantern measurement in The building of the
  // Mosta Rotunda (Times of Malta). The drum follows the mapped street edge.
  // The front was measured off a square-on photograph with the same lens
  // solution: the portico is low and wide, so the drum and dome stand clear.
  const shell=[[-7,25.75,shadow],[2,25.75,buff],[2.4,25.5,chalk],[17.5,25.5,stone],[17.7,25.9,shadow],
    [18.3,26.5,buff],[18.9,26.6,soot],[19.2,25.2,buff],[26.2,25.2,plaster],[26.3,25.42,chalk],[28.7,25.42,stone],
    [28.8,25.6,buff],[29.3,25.6,stone],[29.5,26.2,shadow],[30.2,26.7,chalk],[30.7,26.75,soot],[31,25.8,buff],
    [32.2,25.7,stone],[32.4,24.9,soot],[33.4,24.8,buff],[33.6,24,soot],[34.9,23.9,stone],[35.3,24.2,soot],[35.5,23.2,"#e0c58d"]];
  // Shallow, almost conical courses overlap like tiles up to the lantern.
  const courses=near?13:6;
  for (let i=1;i<=courses;i++) {
    const r=23.2-i*19.8/courses, y=mostaDome(r), tint=["#e8cc95","#dfc188","#ead3a3"][i%3];
    if(near) shell.push([y-.3,r+.17,tint]);
    shell.push([y,r,near?"#c9b283":tint]);
  }
  lathe(shell);
  const white="#ebe6d8";
  lathe([[50.1,3.5,white],[50.6,3.3,white],[51.4,2.25,"#d9d2c2"]],near?20:12);
  m.cyl(1.7,1.7,1.9,near?16:8,"#5d584f",0,51.3,0,{cap:false});
  for (let i=0;i<8;i++) {
    const a=i*TAU/8,p=(r,y)=>[r*Math.sin(a),y,r*Math.cos(a)];
    m.beam(p(1.85,51.2),p(1.8,53.2),.26,white);
    if(near) m.beam(p(2.75,51),p(1.95,52.6),.2,white);
  }
  lathe([[53,1.8,white],[53.2,2.45,white],[53.9,2.5,white],[54,2.2,"#8b867b"],[54.7,1.5,"#79746a"],[55.1,.4,"#6d685f"],[55.2,.02,dark]],near?20:12);
  m.blob(.4,.45,.4,"#4a443b",0,55.5,0,{rough:0});
  m.cyl(.05,.03,2.4,5,dark,0,55.9,0);
  // Radial bays of the clerestory. Rotate the builder around the drum to
  // keep every opening in exactly the same local tangent plane.
  const center=[m.x+m.ox,m.y,m.z+m.oz,m.ry];
  for (let i=0;i<16;i++) {
    const back=i>4 && i<12;
    m.at(center[0],center[1],center[2],center[3]+i*TAU/16);
    inset(0,20,25.36,1.95,3.75,chalk);
    inset(0,20,25.4,1.2,3.65,shadow);
    inset(0,20.35,25.43,1.02,3.3,dark);
    if(near && !back) {
      // Two stepped mouldings around the deep round-headed opening.
      archway(m,0,20,25.42,4.1,5.7,.5,1.6,3.75,{n:12,col:stone,ring:.45});
      archway(m,0,20,25.48,3.2,5.25,.72,1.2,3.72,{n:12,col:chalk,ring:.3});
      m.pane(.1,4.2,"#8a7a5c",0,20.35,25.46);
      for(const y of [21.6,23.2]) m.pane(2,.09,"#8a7a5c",0,y,25.46);
    }
    m.box(3.9,.3,.8,chalk,0,19.72,25.35);
  }
  // A carved band of alternating palmettes runs below the great cornice.
  for (let i=0;i<72;i++) {
    if(i>24 && i<48) continue;
    m.at(center[0],center[1],center[2],center[3]+(i+.5)*TAU/72);
    if(near) frond(m,0,26.5,25.48,i%2?2.3:1.7,2.1,i%2?7:3,chalk,"#8a6337");
    else if(i%2) m.pane(1.7,1.7,buff,0,26.7,25.52);
  }
  if(near) for (let i=0;i<150;i++) {
    if(i>54 && i<96) continue;
    m.at(center[0],center[1],center[2],center[3]+i*TAU/150);
    m.box(.52,.42,.5,chalk,0,28.85,25.75);
  }
  m.at(...center);
  // Rear sacristies down the sloping street.
  m.box(36.2,23.5,25.5,stone,.5,-6.8,-29.45,{trim:1});
  m.box(36.85,.83,25.95,chalk,.5,16.7,-29.45);
  for (let i=-4;i<=4;i++) {
    m.box(.8,20.9,.5,buff,.5+i*4,-5.1,-42.2);
    if(i<4) for(const y of [1,10]) m.pane(1.65,3.1,dark,2.5+i*4,y,-42.27,{ry:Math.PI});
  }

  // The porch: walnut doors, niches and upper windows behind six Ionic
  // columns, 3.75 m apart, with a second row standing in the shade.
  const X=1.8, front=33.5;
  m.box(36.4,16.4,8.6,stone,X,-3,22.3,{trim:1});
  for (const [j,{w,d,z,top}] of mostaSteps.entries()) m.box(w,.2,d,j%2?stone:chalk,X,top-.2,z,{trim:3});
  for (let i=-2;i<=2;i++) {
    const x=X+i*3.75, door=i%2===0, r=i?.95:1.35, h=i?4.1:5.6;
    if(door) {
      m.box(r*2+1,h+.55,.3,chalk,x,1,26.68);
      m.box(r*2+1.5,.36,.7,chalk,x,h+1.5,26.8);
      m.pane(r*2,h,"#5b3a2a",x,1,26.86);
      if(near) {
        if(!i) m.roof(1,.95,r*2+1.5,stone,x,h+1.86,26.8,{ry:Math.PI/2,trim:3});
        for(const s of sides) for(let k=0;k<4;k++) m.box(r*.7,h*.19,.05,"#74492f",x+s*r*.5,1.15+k*h*.245,26.87,{trim:2});
      }
    } else {
      inset(x,2.6,26.63,1.05,2.7,buff);
      inset(x,2.6,26.66,.86,2.65,shadow);
      if(near) figure(x,2.7,26.95,2.5);
    }
    m.box(1.7,2.5,.2,chalk,x,8.75,26.66);
    m.pane(1.1,1.9,"#6d5a42",x,9.05,26.78,{trim:2.75});
    if(near && !door) m.box(1.9,1.1,.12,chalk,x,7,26.66);
  }
  for (let i=0;i<6;i++) {
    const x=X+(i-2.5)*3.75;
    ionic(x,1,32.55,11.1,.67);
    if(near) { ionic(x,1,28.6,11.1,.6); m.box(1,.5,3.4,stone,x,12.15,30.6); }
  }
  m.box(24.2,.4,6.9,"#c9a470",X,12.55,30,{trim:3});
  // The entablature carries the dedication between two carved panels.
  m.box(36.5,.62,7,stone,X,12.1,front-3.55,{trim:3});
  m.box(36.66,.62,7.1,chalk,X,12.72,front-3.55,{trim:3});
  m.box(36.5,1.35,7,stone,X,13.34,front-3.55,{trim:3});
  m.box(37,.4,7.5,buff,X,14.69,front-3.55,{trim:3});
  m.box(37.9,.45,8.4,chalk,X,15.09,front-3.55,{trim:3});
  m.box(38.3,.36,8.8,stone,X,15.54,front-3.55,{trim:3});
  m.roof(7.6,3.3,26.4,buff,X,15.9,front-3.6,{ry:Math.PI/2,trim:3});
  for (const s of sides) {
    m.beam([X,19.25,front+.45],[X+s*13.4,15.95,front+.45],.33,chalk);
    m.beam([X,19.6,front+.72],[X+s*14,16.15,front+.72],.17,stone);
    // Antefixes climb the pediment and run on in front of the towers.
    const count=near?11:6;
    for(let i=1;i<=count;i++) {
      const t=i/count;
      frond(m,X+s*13.6*t,19.5-3.35*t,front+.78,.86,1.05,near?5:1,chalk,shadow,true);
    }
    for(let i=0;i<4;i++) frond(m,X+s*(14.6+i*1.4),15.9,front+.72,1,1.05,near?5:1,chalk,shadow,true);
  }
  frond(m,X,19.6,front+.82,1.9,1.7,near?7:1,chalk,shadow,true);
  m.beam([X,20.9,front+.55],[X,23.6,front+.55],.09,"#5a5347");
  m.beam([X-.75,22.8,front+.55],[X+.75,22.8,front+.55],.08,"#5a5347");
  if(near) {
    for(let i=-29;i<=29;i++) m.box(.34,.32,.4,chalk,X+i*.62,14.72,front+.3);
    for(const s of sides) {
      for(let i=1;i<20;i++) m.box(.3,.26,.34,chalk,X+s*i*.6,18.72-i*.147,front+.3);
      // Acanthus scrolls spread from the middle of the tympanum.
      for(let k=0;k<4;k++) {
        const x=X+s*(1.75+k*2.05), r=.86-k*.17, y=16.05+r;
        const p=t=>[x+s*r*(1-t*.105)*Math.cos(t*.9+2.6),y+r*(1-t*.105)*Math.sin(t*.9+2.6),front+.16];
        for(let j=0;j<9;j++) m.beam(p(j),p(j+1),.12,chalk);
        frond(m,x+s*1.05,16,front+.13,.7,.95-k*.17,3,chalk,"#94703f");
      }
      for(let k=0;k<8;k++) frond(m,X+s*(12.9+k*.69),13.42,front-.02,.68,1.2,5,chalk,"#94703f");
    }
    frond(m,X,16,front+.13,1.9,2.4,7,chalk,"#94703f");
  }
  // Ionic order with fluted shaft, attic base and rolled volutes.
  function ionic(x,y,z,h,r) {
    m.box(r*2.7,.34,r*2.7,chalk,x,y,z);
    m.cyl(r*1.3,r*1.3,.2,near?14:8,buff,x,y+.34,z);
    m.cyl(r*1.12,r*1.04,.26,near?14:8,chalk,x,y+.54,z);
    if(near) fluted(m,x,y+.8,z,r,r*.85,h-1.7,16,chalk);
    else m.cyl(r,r*.85,h-1.7,8,chalk,x,y+.8,z,{cap:false});
    m.cyl(r*.9,r*1.15,.3,near?14:8,stone,x,y+h-.95,z);
    m.box(r*2.5,.3,r*1.9,stone,x,y+h-.55,z);
    m.box(r*2.75,.22,r*2.5,chalk,x,y+h-.22,z);
    for(const s of sides) roll(m,x+s*r*1.16,y+h-.6,z,r*.56,r*2.15,near?12:6,chalk,shadow,near);
  }
  function figure(x,y,z,h) {
    m.cyl(h*.17,h*.12,h*.56,8,chalk,x,y,z);
    m.blob(h*.155,h*.2,h*.11,stone,x,y+h*.63,z);
    m.blob(h*.066,h*.085,h*.07,chalk,x,y+h*.9,z,{rough:.04});
    m.beam([x-h*.13,y+h*.7,z],[x-h*.05,y+h*.52,z+h*.12],h*.036,stone);
    m.beam([x+h*.13,y+h*.7,z],[x+h*.17,y+h*.5,z+h*.07],h*.036,stone);
  }

  // Corner bays rise into open belfries with bells and white dials.
  for (const s of sides) {
    const x=X+s*15.1;
    m.box(6.2,14,7.3,stone,x,-1,front-3.75,{trim:1});
    for(const t of sides) {
      const u=x+t*2.62;
      m.box(.98,10.1,.3,stone,u,1.6,front-.05,{trim:3});
      m.box(1.2,.7,.5,chalk,u,1,front-.02);
      m.box(1.16,.16,.46,chalk,u,11.95,front);
      if(near) frond(m,u,11,front+.14,.95,.92,5,chalk,shadow);
      else m.box(1.1,.8,.4,chalk,u,11.1,front);
    }
    // Statue in a pedimented niche, with a small square window above.
    m.box(2.7,.35,.75,chalk,x,2.15,front);
    m.pane(1.5,3.1,shadow,x,2.5,front-.08);
    for(const t of sides) m.box(.38,3.1,.4,chalk,x+t*.98,2.5,front);
    m.box(2.6,.34,.62,chalk,x,5.6,front);
    m.roof(.7,.7,2.7,chalk,x,5.94,front,{ry:Math.PI/2,trim:3});
    if(near) figure(x,2.5,front+.16,2.45);
    m.box(1.7,2.6,.24,chalk,x,8,front);
    m.pane(1.05,1.95,glass,x,8.3,front+.14,{trim:5});
    if(near) { m.pane(.07,1.95,chalk,x,8.3,front+.16); for(const y of [8.9,9.55]) m.pane(1.05,.06,chalk,x,y,front+.16); }

    const z=front-4.1, w=5.9;
    m.box(w,5.4,w,stone,x,15.8,z,{trim:1});
    for(const ry of [0,1,2,3]) {
      const [a,b]=turn(0,w*.5,ry*Math.PI/2);
      m.at(center[0],center[1],center[2],center[3]);
      const [dx,dz]=turn(x+a,z+b,center[3]);
      m.at(center[0]+dx,center[1],center[2]+dz,center[3]+ry*Math.PI/2);
      for(const t of sides) {
        m.box(.9,4.9,.22,chalk,t*(w*.5-.5),16.1,.05,{trim:3});
        if(near) for(let k=0;k<4;k++) frond(m,t*(w*.5-.5),16.5+k*.95,.18,.7,.9,5,chalk,"#94703f");
      }
      if(ry===0 || near && ry!==2) {
        inset(0,18.35,.1,1.36,0,chalk);
        inset(0,18.35,.15,1.16,0,buff);
        inset(0,18.35,.18,1.1,0,"#f4f1e8");
        m.beam([0,18.35,.24],[.62,18.62,.24],.05,dark);
        m.beam([0,18.35,.25],[-.55,17.72,.25],.04,dark);
        if(near) for(let j=0;j<12;j++) {
          const p=r=>[r*Math.sin(j*TAU/12),18.35+r*Math.cos(j*TAU/12),.2];
          m.beam(p(.78),p(.98),.032,dark);
        }
      }
      if(near) m.box(1.4,.55,.1,chalk,0,20.1,.05);
      // One arched face of the belfry between corner columns.
      archway(m,0,21.9,-.75,w-.9,5.3,.7,.97,3.25,{n:near?10:6,col:stone,trim:1});
      if(near) archway(m,0,24.5,-.36,3.1,2.25,.2,.99,.65,{n:10,col:chalk,ring:.5});
      for(const t of sides) {
        m.box(.62,.26,.95,chalk,t*1.32,24.9,-.72);
        m.box(1.05,.4,1.05,chalk,t*(w*.5-.55),21.9,-.55);
        if(near) fluted(m,t*(w*.5-.55),22.3,-.55,.4,.34,4.2,10,chalk);
        else m.cyl(.4,.34,4.2,7,chalk,t*(w*.5-.55),22.3,-.55);
        m.box(.86,.3,.62,stone,t*(w*.5-.55),26.65,-.55);
        for(const e of sides) roll(m,t*(w*.5-.55)+e*.4,26.72,-.52,.22,.72,near?8:5,chalk,shadow,near);
      }
      // Each face ends in its own small pediment with winged corners.
      m.roof(2,1.35,w+.9,stone,0,29.5,-.62,{ry:Math.PI/2,trim:3});
      for(const t of sides) {
        m.beam([0,30.95,.42],[t*3.45,29.5,.42],.17,chalk);
        if(near) for(let k=1;k<5;k++) frond(m,t*k*.68,30.95-k*.285,.45,.5,.62,3,chalk,shadow,true);
      }
      frond(m,0,30.95,.45,1.05,.95,near?7:1,chalk,shadow,true);
      if(near) {
        for(let k=-7;k<=7;k++) m.box(.24,.24,.26,chalk,k*.42,28.92,.2);
        for(let k=-4;k<=4;k++) frond(m,k*.62,28.02,.13,.62,.86,5,chalk,"#94703f");
        m.box(1.9,.7,.08,chalk,0,21.95,-.4,{trim:3});
      }
    }
    m.at(...center);
    m.box(6.7,.4,6.7,buff,x,21.15,z,{trim:3});
    m.box(7,.35,7,chalk,x,21.55,z,{trim:3});
    m.box(w,.75,w,stone,x,27.1,z,{trim:3});
    m.box(w+.1,1.1,w+.1,stone,x,27.85,z,{trim:3});
    m.box(w+.9,.6,w+.9,chalk,x,28.95,z,{trim:3});
    for(const a of sides) for(const b of sides) {
      const u=x+a*3.3,v=z+b*3.3;
      m.box(.62,.95,.62,chalk,u,29.5,v,{tx:.35,tz:.35});
    }
    m.box(4.6,.3,4.6,buff,x,30.1,z);
    m.cyl(1.35,1.3,2,near?18:9,stone,x,30.3,z);
    m.cyl(1.55,1.55,.22,near?18:9,chalk,x,32.3,z);
    m.cyl(1.5,.3,.75,near?18:9,buff,x,32.52,z);
    m.blob(.26,.34,.26,stone,x,33.5,z,{rough:0});
    // Bronze bell on its yoke.
    m.cyl(.82,.56,.5,near?14:7,"#5c6b58",x,23.5,z);
    m.cyl(.56,.42,.85,near?14:7,"#687862",x,24,z);
    m.blob(.42,.26,.42,"#5c6b58",x,24.85,z,{rough:0});
    m.cyl(.09,.09,.8,5,dark,x,25,z);
    m.beam([x-1.6,25.75,z],[x+1.6,25.75,z],.09,dark);
  }
}

// Portomaso Business Tower. Use the mapped 97.5 m roof line. Terracotta
// piers flank a sheer blue bay on every side; the bay climbs past two
// setbacks to a wide teal roof slab with a lattice mast on top.
function portomasoTower(m,near,height) {
  const clay="#dd8a50", joint="#985433", glass="#a5cdf2", teal="#1f6d84", silver="#d9d9d4";
  const foot=97.5-height, W=14.3, D=7.48, both=[-1,1];
  m.box(28.3,87.6-foot,14.66,"#7aa9d8",0,foot,0,{glow:2});
  m.box(29.2,20.4-foot,15.56,clay,0,foot,0,{trim:3});
  // Setbacks: the clay shoulders stop first, then a narrower pair.
  m.box(28.9,.9,15.26,"#7aa9d8",0,87.6,0,{glow:2});
  m.box(19.8,5.2,13.6,clay,0,88,0,{trim:3});
  for(let i=0;i<4;i++) {
    const ry=i*Math.PI/2, c=Math.cos(ry), s=Math.sin(ry), end=i%2;
    const half=end?D:W, d=end?W:D, bay=end?3.7:7.1, pier=end?[3.7,6.5]:[7.1,12.9];
    const box=(u,y,o,w,h,t,col,opt)=>m.box(w,h,t,col,c*u+s*(d+o),y,c*(d+o)-s*u,{ry,...opt});
    const panel=(u,y,o,w,h,col,opt)=>m.pane(w,h,col,c*u+s*(d+o),y,c*(d+o)-s*u,{ry,...opt});
    for(const a of both) {
      const u=a*(pier[0]+pier[1])/2,w=pier[1]-pier[0];
      box(u,foot,.12,w,88.7-foot,.66,clay,{trim:3});
      box(u,88.7,.12,w+.12,.28,.78,"#b5673a");
      for(let j=0;j<(near?24:0);j++) {
        // Tile courses, with a deeper joint at every second floor.
        const y=3.4+3.6*j;
        panel(u,y,.462,w-.02,j%2?.05:.13,joint,{trim:3});
        if(j%2) for(const q of [.9,1.8,2.7]) panel(u,y-1.8+q,.462,w-.02,.026,"#b0683c",{trim:3});
      }
    }
    // The central bay stands slightly proud and runs the whole height.
    const top=end?87.6:95.7;
    if(!end) m.box(bay*2,95.7-foot,.5,"#7aa9d8",c*0+s*(d+.05),foot,c*(d+.05),{ry,glow:2});
    const cols=near?Math.round(bay*2/1.58):1, rows=near?Math.floor((top-4.4)/1.8):12, w=bay*2/cols, h=(top-4.4)/rows;
    for(let j=0;j<rows;j++) for(let k=0;k<cols;k++) {
      const f=hash2(k+8*i,j), u=(k-(cols-1)/2)*w, lit=near&&f>.95;
      panel(u,4.4+j*h,.32,w-(near?.05:0),h-.05,f<.3?"#8fbfea":f<.6?glass:"#bcdcf8",{glow:2});
      // Ceiling lights show as a thin line behind the mirror glass.
      if(lit) panel(u,4.55+j*h+h*.7,.335,w-.2,.13,"#cfbf97",{trim:3,glow:NIGHT});
    }
    // Glazed corners between the piers and the edge of the tower.
    for(const a of both) for(let j=0;j<(near?37:9);j++) {
      const n=near?37:9, h=67.2/n, u=a*(pier[1]+half)/2;
      panel(u,20.4+j*h,.02,half-pier[1]-.04,h-.05,j%3?glass:"#7cb0e0",{glow:2});
    }
    // Shadowed entrance hall below the first course.
    panel(0,.05,.33,bay*2,4.2,"#48728b",{trim:5});
    if(near) for(let k=-2;k<=2;k++) box(k*bay*.4,0,.4,.2,4.35,.24,silver);
    box(0,4.3,.34,bay*2,.32,.5,teal);
    if(near) for(const a of both) box(a*bay*.55,38+26*(a>0),.34,.12,.12,.3,"#26343d");
  }
  m.box(22,.5,16.4,teal,0,95.7,0,{tx:1.06,tz:1.08});
  m.box(23.4,1.3,17.8,teal,0,96.2);
  m.box(6.2,1.5,5,"#c9cbc8",0,97.5);
  // Square lattice mast with dishes, drum aerials and a white radome.
  const at=(y,a,b)=>{const r=lerp(1.25,.62,(y-99)/8.4);return [a*r,y,b*r];};
  for(const a of both) for(const b of both) m.beam(at(99,a,b),at(107.4,a,b),.085,silver);
  for(let j=0;j<(near?6:2);j++) {
    const h=8.4/(near?6:2),y=99+j*h;
    for(const a of both) {
      m.beam(at(y,a,-a),at(y+h,a,a),.05,silver);m.beam(at(y,-a,a),at(y+h,a,a),.05,silver);
      if(near) { m.beam(at(y+h,a,-1),at(y+h,a,1),.05,silver);m.beam(at(y+h,-1,a),at(y+h,1,a),.05,silver); }
    }
  }
  m.cyl(.52,.52,3.6,10,"#efefea",0,107.4);
  m.cyl(.3,.12,2.1,8,silver,0,111);
  for(let j=0;j<(near?8:4);j++) {
    const a=j*2.4,y=102.4+.62*j,[x,z]=[1.35*Math.cos(a),1.35*Math.sin(a)];
    m.beam([0,y+.3,0],[x,y+.3,z],.05,silver);
    if(j%3===2) m.blob(.55,.55,.3,"#efefea",x*1.15,y+.3,z*1.15,{rough:0}); else m.box(.36,1.7,.24,"#efefea",x*1.1,y-.4,z*1.1,{ry:-a});
  }
  m.cyl(.16,.16,.34,8,"#ee402c",0,113.1,0,{glow:NIGHT});
}

// Local +Z points southwest across Misraħ San Ġwann. The right tower has
// the large clock and two smaller calendar dials. The left has a spire.
// Seen from above: the pale vault of the nave, and grey terraces beside it, divided by the buttresses.
function stJohnsRoofs(m) {
  const [r,g,b]=rgbOf("#c9cac5"), k=m.n;
  for(const z of [-7.2,-58.4]) for(const [x,y] of [[-6.9,21.9],[0,23.1],[6.9,21.9]]) m.v(x,y,z,r,g,b);
  m.t(k,k+1,k+3); m.t(k+1,k+4,k+3); m.t(k+1,k+2,k+4); m.t(k+2,k+5,k+4);
  m.t(k,k+2,k+1); m.t(k+3,k+4,k+5);
  for(const s of [-1,1]) {
    m.box(13.6,.12,54.6,"#9d998c",s*13.9,19,-35.2);
    m.box(.5,.75,55.2,"#cbb894",s*20.9,19,-35.2,{trim:1});
    for(let i=0;i<7;i++) {
      const z=-10.4-8.1*i;
      m.box(13.4,1.7,.85,"#c4b08b",s*13.8,19,z,{trim:1});
      if(i<6) m.box(2.7,.62,2.7,"#b4b0a3",s*13.6,19.1,z-4);
    }
  }
}
function stJohnsBody(m) {
  stJohnsRoofs(m);
  // Everything behind the detailed front, seen from the lanes around it.
  m.box(42.35,31,56.1,"#d9b57f",0,-12,-35,{trim:1});
  m.box(13.45,22.8,52,"#ccaa79",0,-1,-32.6,{trim:1});
}

// The five steps in front of the doors, as in the detailed model: width, depth from the wall and height of the top.
const stJohnsSteps=[0,1,2,3,4].map(j=>({w:14.4-.8*j, d:4.4-.56*j, top:.165+.16*j}));
function stJohnsFacade(m,near) {
  const gold="#d9bb89", buff="#cfac78", pale="#f2dbac", shadow="#a68560", dark="#322b27";
  const sides=[-1,1];
  function arch(x,y,z,r,h,color) {
    if(h) m.pane(2*r,h,color,x,y,z);
    const n=near?24:12, rgb=rgbOf(color);
    m.room(n+2,3*n);
    const k=m.v(x,y+h,z,...rgb);
    for(let j=0;j<=n;j++) {
      const a=(h?Math.PI:TAU)*j/n;
      const p=m.v(x+Math.cos(a)*r,y+h+Math.sin(a)*r,z,...rgb);
      if(j) m.t(k,p-1,p);
    }
  }
  function clock(x,y,r) {
    arch(x,y,.69,r+.12,0,shadow);
    arch(x,y,.71,r,0,"#fff3d7");
    for(let i=0;i<12;i++) {
      const a=i*TAU/12, dx=Math.sin(a)*r, dy=Math.cos(a)*r;
      m.beam([x+.77*dx,y+.77*dy,.74],[x+.92*dx,y+.92*dy,.74],.034,dark);
    }
    m.beam([x-.47*r,y+.32*r,.8],[x,y,.8],.045,dark);
    m.beam([x,y,.8],[x+.65*r,y+.31*r,.8],.036,dark);
  }
  stJohnsRoofs(m);
  // Nave, parapet and projecting cornices.
  m.box(42.35,31,63.05,gold,0,-12,-31.52,{trim:1});
  m.box(25,5.8,1.06,gold,0,16.2,-.47,{trim:1});
  m.box(13.45,22.8,59,buff,0,-1,-29.05,{trim:1});
  for(const y of [1,13.27,13.66,18.86]) {
    m.box(42.5,.27,1.32,pale,0,y,-.27,{trim:3});
    m.box(42.5,.096,1.2,shadow,0,y-.089,-.28);
  }
  m.roof(1.12,3.04,14.48,gold,0,21.81,.02,{ry:Math.PI/2,trim:1});
  for(const s of sides) {
    m.beam([s*7.29,21.7,.52],[0,24.92,.52],.22,pale);
    const x=s*17.1;
    m.box(8.2,34.7,8.8,gold,x,-4,-3.83,{trim:1});
    for(const a of sides) m.box(.8,29.8,.57,pale,x+a*3.63,.54,.368,{trim:1});
    for(const y of [1.23,13.4,21.05,21.67,30.13]) {
      m.box(8.96,.39,9.7,pale,x,y,-3.83,{trim:3});
      m.box(8.64,.15,9.42,shadow,x,y-.16,-3.83);
    }
    arch(x,23,.7,2.08,3.55,pale);
    arch(x,23.1,.72,1.53,3.42,dark);
    m.cyl(.86,.42,1.51,12,"#836744",x,24.16,.68);
    m.cyl(.93,.86,.15,12,dark,x,24.1,.68);
    m.box(.22,2.51,.21,dark,x,25,.74);
    for(const a of sides) m.box(.4,3.83,.34,pale,x+a*1.78,22.98,.81);
    if(s===1) {
      clock(x,18.24,1.75);
      for(const a of sides) clock(x+a*1.84,15.82,.87);
      for(const a of sides) m.box(1.31,3.61,1.37,pale,x+a*1.82,30.34,-.32,{tx:.58});
      m.box(4.79,.42,1.6,pale,x,33.81,-.32);
      m.cyl(.88,.43,1.28,10,dark,x,31.38,-.32);
    } else {
      for(const y of [14.46,17.56]) arch(x,y,.7,.57,1.39,dark);
      m.cyl(3.9,.07,5.52,4,pale,x,30.34,-3.85);
    }
    const peak=s===1?34.19:35.8, z=s===1?-.32:-3.85;
    m.box(.15,2.11,.17,dark,x,peak,z);
    m.box(1.43,.14,.17,dark,x,peak+1.27,z);
    arch(s*9.95,3.1,.1,1.78,5.19,pale);
    arch(s*9.95,3.32,.13,1.49,4.98,shadow);
    m.box(3.75,.21,.64,pale,s*9.95,3,.25);
    for(const u of [6.42,12.66]) m.box(.51,17.8,.52,gold,s*u,1.22,.32,{trim:1});
  }
  // Carved portal, fanlight, two columns and stone balcony.
  arch(0,0,.55,3.78,5.25,pale);
  arch(0,0,.57,2.94,5.25,dark);
  arch(0,12.37,.55,3.38,1.99,pale);
  arch(0,12.37,.59,2.89,1.99,shadow);
  m.pane(2.34,3.54,"#38423e",0,11.47,.63);
  for(const s of sides) {
    m.cyl(.72,.54,8.67,14,pale,s*4.06,.57,1.44);
    for(const y of [.5,1,8.81,9.18]) m.box(1.5,.35,1.48,gold,s*4.06,y,1.44);
    m.box(1.94,.37,1.97,pale,s*4.06,9.53,1.44);
  }
  for(let j=0;j<4;j++) m.box(11.24+j*.27,.21,2.45+j*.2,j%2?pale:buff,0,9.87+j*.21,1.16);
  if(!near) return;
  for(const y of [13.13,13.94,18.71,21.53]) {
    const w=y<19?25.9:13.9;
    m.box(w,.116,1.11,shadow,0,y,.1);
    m.box(w+.18,.129,1.36,pale,0,y+.106,.12);
  }
  for(const s of sides) {
    m.box(.49,3.08,.6,gold,s*1.49,11.39,.831,{trim:1});
    m.box(.78,.28,.86,pale,s*1.49,14.08,.891);
    for(const u of [13.47,20.71]) for(const y of [13.84,21.97,29.87])
      m.box(1.08,.26,.82,pale,s*u,y,.665);
  }
  // The recessed lunette over the balcony has radiating ribs and a
  // scalloped stone surround. Leave the pilasters reading as one plane.
  arch(0,14.44,.689,2.32,.001,"#63523d");
  m.box(5.26,.25,.89,pale,0,14.26,.381);
  m.pane(4.84,1.87,buff,0,12.39,.682,{trim:1});
  m.pane(2.17,2.64,"#354540",0,11.59,.704);
  for(let j=0;j<15;j++) {
    const angle=j*Math.PI/14;
    const ray=(r,z)=>[Math.cos(angle)*r,14.48+Math.sin(angle)*r,z];
    m.beam(ray(.43,.718),ray(2.29,.718),.039,pale);
    if(j<14) for(const r of [1.38,2.34,2.61]) {
      const t=(j+1)*Math.PI/14;
      m.beam(ray(r,.735),[r*Math.cos(t),14.48+r*Math.sin(t),.735],r>2?.117:.036,r>2?gold:buff);
    }
  }
  m.box(.61,.57,.47,pale,0,16.76,.77,{trim:1});
  m.cyl(.068,.039,10.3,8,"#746751",0,24.46,-.32);
  m.blob(.134,.163,.138,"#a57c3c",0,34.76,-.32);
  // Small bronze bust under the central flagstaff.
  m.box(2.62,.22,.71,pale,0,21.88,.67);
  m.cyl(.94,.43,.79,10,"#51635a",0,22.08,.76);
  m.blob(.37,.49,.36,"#43564d",0,23.16,.76,{rough:.04});
  m.box(5.6,5.31,.15,"#382724",0,-.06,.677,{trim:2});
  for(const s of sides) {
    m.beam([s*6.27,21.77,.72],[0,24.43,.72],.093,buff);
    for(let j=0;j<3;j++) for(let i=0;i<2;i++)
      m.box(1.13,1.43,.087,"#4e372f",s*(.708+1.38*i),.24+1.65*j,.779,{trim:2});
    m.blob(.115,.154,.092,"#bb945e",s*.42,1.74,.912);
    for(let j=0;j<4;j++) {
      const u=s*(5.92+j*2.42);
      m.cyl(.197,.146,.91,9,buff,u,0,5.13);
      m.cyl(.183,.187,.11,9,pale,u,.81,5.13);
      if(j<3) m.wire([u,.72,5.13],[u+s*2.42,.72,5.13],.27,dark,.032,8);
    }
  }
  for(const s of sides) {
    const x=s*17.1;
    for(let j=0;j<6;j++) {
      const t=j*Math.PI/6,u=(j+1)*Math.PI/6;
      m.beam([x+1.96*Math.cos(t),26.53+1.96*Math.sin(t),.94],
        [x+1.96*Math.cos(u),26.53+1.96*Math.sin(u),.94],.16,pale);
    }
    m.box(1.03,.49,.43,pale,x,28.43,.795);
    m.box(.76,.98,.29,"#50382a",s*6.55,10.77,.644);
    for(const v of sides) {
      const u=4.06*s+.565*v;
      m.cyl(.111,.085,7.37,8,gold,u,1.39,1.73);
      m.blob(.28,.31,.23,gold,u,9.294,2.04);
      m.box(.61,.16,.59,pale,u,9.38,2.02);
    }
    for(const y of [12.88,20.65,29.75]) for(let j=-7;j<=7;j++)
      m.box(.263,.264,.29,gold,x+j*.55,y,.8);
    // The paired iron lanterns frame the forecourt.
    const u=s*11.18;
    m.cyl(.37,.18,.97,10,dark,u,0,4.73);
    m.cyl(.13,.088,3.65,10,dark,u,.93,4.73);
    for(const d of [-1,0,1]) {
      const v=u+d*.59,y=d?4.31:4.96;
      m.beam([u,3.68,4.73],[v,y,4.73],.063,dark);
      m.cyl(.18,.265,.46,6,"#d8ccaf",v,y,4.73,{glow:NIGHT});
      m.cyl(.344,.045,.28,6,dark,v,y+.46,4.73);
      m.cyl(.07,.192,.134,6,dark,v,y-.11,4.73);
    }
  }
  for(let i=-15;i<=15;i++) m.cyl(.111,.071,.97,6,pale,i*.38,10.68,2.47);
  m.box(12.06,.21,.41,pale,0,11.63,2.47);
  for(let i=-3;i<=3;i++) m.box(.037,3.53,.04,shadow,i*.31,11.47,.73);
  for(let i=0;i<5;i++) m.box(2.28,.041,.04,shadow,0,11.83+i*.69,.73);
  for(const s of sides) for(let j=0;j<3;j++) {
    m.pane(2.26,1.27,"#593c2d",s*1.38,1.18+j*1.44,.607,{trim:2});
    m.pane(1.96,1.04,"#402a24",s*1.38,1.3+j*1.44,.628,{trim:2});
  }
  for(const {w,d,top} of stJohnsSteps) {
    m.box(w-.1,top,d-.08,gold,0,-.02,d/2-.04,{trim:1});
    m.box(w,.063,d,pale,0,top-.063,d/2);
  }
}
