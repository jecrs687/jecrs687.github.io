// Landmark shells use the same streamed meshes and surveyed collision rings as
// the rest of Malta. Match by position, since offsets change on a map rebuild.
"use strict";
const maltaDetails=[vallettaSights,centralSights,northernSights,harbourSights];
function maltaRoof(f,base,standard) {
  for(const site of maltaDetails) {
    const height=site.roof?.(f,base,standard);
    if(height!=null) return height;
  }
  if(f.monument) return groundH(f.monument.x,f.monument.z)+f.monument.h;
  if(f.site==="point") return 27.2;
  if(f.site==="mercury") return 148;
  if(f.site==="podium") return 33.6;
  if (f.type===3 && Math.abs(f.x0-34849.7)<1 && Math.abs(f.z0-21041.2)<1) return base+55;
  if (f.type===8 && Math.abs(f.x0-40866.5)<1 && Math.abs(f.z0-19724.2)<1) return base+97.5;
  if (f.type===3 && Math.abs(f.x0-42672.2)<1 && Math.abs(f.z0-22419.7)<1) return 68;
  return standard;
}
function maltaLandmarks(f,m,near,base,top) {
  for(const site of maltaDetails) if(site.draw?.(f,m,near,base,top)) return true;
  if (f.monument) { maltaHeritage.draw(f,m,near,top); return true; }
  if (maltaSites.draw(f,m,near)) return true;
  if (f.site) return false;
  const elevation=maltaRoof(f,0,0);
  if(!elevation) return false;
  const mosta=elevation===55;
  const prev = [m.x+m.ox, m.y, m.z+m.oz, m.ry];
  if (f.type===3 && !mosta) {
    m.at(42685.25,49,22475.1,-.9075);
    stJohnsFacade(m,near);
  } else if (mosta) {
    // Local +Z points out across the square, normal to the portico frontage.
    m.at(34878, groundH(34889,21119), 21087.5, Math.atan2(9.5,33.9));
    mostaRotunda(m,near);
  } else {
    m.at(40881.9,top-97.5,19739.6,-Math.atan2(20.2,20.3));
    portomasoTower(m,near,top-base);
  }
  m.at(...prev);
  return true;
}

function mostaRotunda(m,near) {
  const stone="#e6c694", chalk="#f6dfb3", buff="#ccaa79", shadow="#a88356", dark="#493733";
  const n=near?72:36, sides=[-1,1];
  // A single continuous stone surface for drum mouldings and the stepped
  // springing of the dome. Profiles are [height, radius, tint] bottom up.
  function lathe(rows) {
    const start=m.n;
    m.room(n*rows.length,6*n*(rows.length-1));
    for (const [y,r,col] of rows) {
      const rgb=rgbOf(col);
      for (let i=0;i<n;i++) {
        const a=TAU*i/n;
        m.v(Math.sin(a)*r,y,Math.cos(a)*r,...rgb,24);
      }
    }
    for (let j=1;j<rows.length;j++) for (let i=0;i<n;i++) {
      const a=start+(j-1)*n+i,b=start+(j-1)*n+(i+1)%n;
      m.t(a,b,a+n); m.t(a+n,b,b+n);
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
  const shell=[[-7,25.75,shadow],[2,25.75,buff],[2.4,25.5,chalk],[18,25.5,stone],
    [18.2,26.1,shadow],[19,26.1,chalk],[19.4,25.2,buff],[30,25.2,stone],
    [30.4,26,shadow],[31,26,chalk],[31.2,25.5,stone],[32,25.5,buff]];
  for (let i=0;i<=5;i++) {
    const r=25.25-i*.55, y=32+i*.83;
    shell.push([y,r,stone],[y+.75,r,buff]);
  }
  for (let i=1;i<=(near?13:7);i++) {
    const a=.53+i*(1.46-.53)/(near?13:7);
    shell.push([26.2+23.9*Math.sin(a),25.35*Math.cos(a),"#c5ad8d"]);
  }
  lathe(shell);
  m.cyl(3.65,3.65,.73,20,chalk,0,49.83,0);
  m.cyl(2.7,2.7,3.1,16,dark,0,50.5,0);
  for (let i=0;i<10;i++) m.cyl(.32,.29,3.1,6,stone,2.75*Math.sin(i*TAU/10),50.5,2.75*Math.cos(i*TAU/10));
  m.cyl(3.37,3.37,.65,16,chalk,0,53.6,0);
  m.cyl(3,1,2.05,16,buff,0,54.25,0);
  m.box(.24,3.35,.24,dark,0,56.3,0);
  m.box(2,.22,.24,dark,0,58.3,0);
  // Radial pilasters frame the clerestory. Rotate the builder around the
  // drum to keep every opening in exactly the same local tangent plane.
  const center=[m.x+m.ox,m.y,m.z+m.oz,m.ry];
  for (let i=0;i<24;i++) {
    m.at(center[0],center[1],center[2],center[3]+i*TAU/24);
    m.box(1,10.4,.64,stone,3.24,19.5,25,{ry:Math.PI/24});
    inset(0,22.3,25.24,1.28,4.25,shadow);
    inset(0,22.54,25.28,1.03,3.96,dark);
    if (!near) continue;
    m.box(3.2,.26,.57,chalk,0,22.13,25.18);
    m.pane(.12,4.95,buff,0,22.54,25.31);
    m.pane(2.1,.12,buff,0,26.37,25.31);
    m.box(1.56,.46,.96,chalk,3.24,29.28,25,{ry:Math.PI/24});
    if (Math.abs(Math.sin(i*TAU/24))>.74) {
      m.box(1.68,15.6,.5,buff,0,2.4,25.5);
      m.box(2.12,.46,.8,chalk,0,17.5,25.5);
      m.pane(1.85,3,dark,3.32,9.2,25.37,{ry:Math.PI/24});
    }
  }
  m.at(...center);
  // Rear sacristies down the sloping street.
  m.box(36.2,23.5,25.5,stone,.5,-6.8,-29.45);
  m.box(36.85,.83,25.95,chalk,.5,16.7,-29.45);
  for (let i=-4;i<=4;i++) {
    m.box(.8,20.9,.5,buff,.5+i*4,-5.1,-42.2);
    if(i<4) for(const y of [1,10]) m.pane(1.65,3.1,dark,2.5+i*4,y,-42.27,{ry:Math.PI});
  }

  // Recessed walnut doors behind the six freestanding Ionic columns.
  m.box(36,21.5,8.8,buff,1.8,-3,22.2);
  for (let j=0;j<6;j++) m.box(36.7-j*.26,.2,13.46-j*.48,j%2?stone:chalk,1.8,-.21+j*.2,29.73-j*.24,{trim:3});
  for (const i of [-1,0,1]) {
    const x=1.8+i*8.8, r=i?1.62:2.48, h=i?6.1:8.5;
    inset(x,.98,26.66,r+.65,h,stone);
    inset(x,.98,26.7,r+.22,h,dark);
    m.pane(r*2,h,"#79402e",x,1,26.76);
    m.box(r*2+.65,.32,.72,chalk,x,h+.88,26.77);
    if (near) for (const s of sides) {
      m.box(.48,h,.64,stone,x+s*(r+.46),1,26.75);
      for (let k=0;k<3;k++) {
        m.pane(r*.82,h*.27,dark,x+s*r*.5,1.18+k*h/3,26.79);
        m.pane(r*.73,h*.24,"#884c35",x+s*r*.5,1.25+k*h/3,26.81);
      }
    }
  }
  for (let i=0;i<6;i++) {
    const x=1.8+(i-2.5)*4.4;
    m.box(2.47,.71,2.47,chalk,x,.99,32.48);
    m.cyl(1.14,.95,.6,12,buff,x,1.7,32.48);
    m.cyl(.95,.78,13.5,near?20:10,chalk,x,2.3,32.48);
    m.cyl(.84,1.21,.88,12,stone,x,15.8,32.48);
    m.box(2.46,.4,2.46,chalk,x,16.68,32.48);
    if (near) for (const s of sides) {
      inset(x+s*.87,16.45,33.55,.41,0,buff);
      inset(x+s*.87,16.45,33.57,.24,0,chalk);
    }
  }
  m.box(36.3,.59,8.83,shadow,1.8,17.08,29.545);
  m.box(36.55,1.68,8.97,stone,1.8,17.67,29.545);
  m.box(37,.55,9.41,chalk,1.8,19.35,29.545);
  m.roof(9.23,5.35,24.8,buff,1.8,19.9,29.545,{ry:Math.PI/2,trim:3});
  for (const s of sides) {
    m.beam([1.8,25.25,34.33],[1.8+s*12.6,19.85,34.33],.34,chalk);
    m.beam([1.8,24.44,34.28],[1.8+s*10.2,20.05,34.28],.14,stone);
  }
  inset(1.8,21.99,34.36,1.48,0,stone);
  inset(1.8,21.99,34.39,1.16,0,shadow);
  inset(1.8,21.99,34.43,.86,0,chalk);
  if(near) for(let i=-21;i<=21;i++) m.box(.28,.39,.47,chalk,1.8+i*.79,18.95,34.08);

  // Open belfries with suspended bronze bells and clock faces.
  for (const s of sides) {
    const x=1.8+s*15.1;
    m.box(6.2,16.05,6.1,stone,x,1,29.1);
    inset(x,3,32.2,1.53,5.5,buff);
    inset(x,3.18,32.24,1.27,5.32,shadow);
    m.box(3.8,.4,.86,chalk,x,2.85,32.3);
    m.box(5.9,5.34,6.15,stone,x,19.9,29.1);
    inset(x,22.56,32.21,2.14,0,shadow);
    inset(x,22.56,32.25,1.92,0,chalk);
    if(near) for(let j=0;j<12;j++) inset(x+1.62*Math.sin(j*TAU/12),22.56+1.62*Math.cos(j*TAU/12),32.29,.115,0,dark);
    m.beam([x,22.56,32.32],[x-.86,23.25,32.32],.08,dark);
    m.beam([x,22.56,32.32],[x+1.27,23.31,32.32],.07,dark);
    for (const y of [25.24,31.35]) m.box(6.88,.69,6.84,chalk,x,y,29.1);
    for (const a of sides) for (const b of sides) {
      const u=x+a*2.29,v=29.1+b*2.29;
      m.box(1.32,5.42,1.32,stone,u,25.93,v);
      m.box(1.65,.38,1.65,chalk,u,30.64,v);
      m.cyl(.25,.08,1.43,6,buff,u,32.04,v);
    }
    m.cyl(1.5,.88,1.1,12,"#544535",x,27.46,29.1);
    m.cyl(.88,.62,1.65,12,"#726548",x,28.56,29.1);
    m.box(.38,1.2,.38,dark,x,30.2,29.1);
    m.cyl(2.98,2.36,1.19,8,stone,x,32.04,29.1);
    m.cyl(2.36,.57,1.49,8,buff,x,33.23,29.1);
    m.cyl(.46,.1,1.82,8,chalk,x,34.72,29.1);
  }
}

// Portomaso Business Tower. Use the mapped 97.5 m roof line and the
// developer's count of 23 floors, including the double-height entrance.
function portomasoTower(m,near,height) {
  const slate="#335269", silver="#c8c8bd", blue="#588cac", sand="#ca8b57";
  m.box(28.6,height+1,14.96,slate,0,96.5-height,0);
  for (let i=0;i<4;i++) {
    const ry=i*Math.PI/2, c=Math.cos(ry), s=Math.sin(ry);
    const w=i%2?14.96:28.6, d=i%2?14.3:7.48;
    const panel=(u,y,r,width,h,col,glow=0)=>m.pane(width,h,col,c*u+s*r,y,c*r-s*u,{ry,glow,trim:3});
    for (let j=0;j<22;j++) {
      const y=7+j*4;
      panel(0,y,d+.05,w,3.36,j>14?"#769db3":j%3?blue:"#4b7b99");
      panel(0,y+3.36,d+.06,w,.18,silver);
      if(near) for(let k=1;k<Math.floor(w/1.55);k++) {
        const f=hash2(k+8*i,j);
        if(f>.85) panel(k*1.55-w/2,y+.2,d+.08,1.34,2.76,"#efce93",NIGHT);
        else if(f<.55) panel(k*1.55-w/2,y+.2,d+.08,1.34,2.76,f<.22?"#6991a8":"#496b82",2);
      }
    }
    if (near) for(let k=1;k<=Math.floor(w/1.55);k++) panel(k*1.55-w/2-.775,7,d+.11,.085,88,slate);
    for(const a of [-1,1]) {
      const x=a*(w/2-.78);
      m.box(1.6,height,.6,sand,c*x+s*d,97.5-height,c*d-s*x,{ry});
      if(near) for(let j=0;j<23;j++) panel(x,6.65+4*j,d+.32,1.58,.083,"#743d2c");
      panel(a*w*.33,7,d+.14,.23,88,silver);
    }
    panel(0,.05,d+.1,w-1,6.75,"#48728b");
    if(near) for(let k=-2;k<=2;k++) {
      const u=k*2;
      m.box(.29,6.5,.37,silver,c*u+s*(d+.19),0,c*(d+.19)-s*u,{ry});
    }
  }
  m.box(29,.79,15.4,silver,0,6.25,0);
  m.box(29,.66,15.4,silver,0,95,0);
  m.box(25,1.84,13.9,blue,0,95.66,0);
  // Recessed plant floors and the antenna frame above the roof.
  m.box(21,2.48,11.2,slate,0,97.5,0);
  m.box(21.52,.47,11.7,silver,0,99.98,0);
  m.box(12.2,1.43,7.7,"#a8acaa",0,100.45,0);
  m.cyl(.35,.11,13.8,8,silver,0,101.88);
  for(const side of [-1,1]) {
    m.beam([side*4,101.88,0],[0,108,0],.124,silver);
    m.beam([0,101.88,side*3],[0,108,0],.124,silver);
    for(const x of [-8,-4,0,4,8]) m.box(.27,2.44,.28,silver,x,97.5,side*5.62);
  }
  m.cyl(.191,.191,.42,8,"#ee402c",0,115.66,0,{glow:NIGHT});
}

// Local +Z points southwest across Misraħ San Ġwann. The right tower has
// the large clock and two smaller calendar dials. The left has a spire.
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
  for(let j=0;j<5;j++) {
    const depth=5.17-j*.61;
    m.box(16.6-j*.68,.165,depth,gold,0,j*.158,depth/2,{trim:1});
    m.box(16.71-j*.68,.063,depth+.09,pale,0,j*.158+.113,depth/2);
  }
}
