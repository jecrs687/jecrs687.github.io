// Real buildings and street furniture around Paceville that the map only
// gives as plain outlines. Shapes follow openly licensed photographs; the
// list of photographs is in docs/MALTA-PHOTOS.md.
"use strict";
const stJuliansSights = (() => {
  const cream="#ecd6ab", pale="#f3e6c8", stone="#e2c18a", shade="#6d5c49", iron="#25282a", glass="#4b5a63";
  const near1=(f,x0,z0)=>f.type<100 && Math.abs(f.x0-x0)<1 && Math.abs(f.z0-z0)<1;
  const is={
    westin:f=>near1(f,40797.3,19307.9), wilga:f=>near1(f,40872.1,19616), stables:f=>near1(f,40855.3,19627.6),
  };
  const TOWER=15801160, CAFE=15802463, POLICE=new Set([15801018,15805494]), COLLEGE=15771028, SEAFRONT=15772100, BEHIND=15770966, PALACE=15338318, BARRACKS=new Set([15767902,15774852,15767461]);
  const ESTATE=new Set([15767498,15767519,15767540,15767561,15767582,15767623,15767644,15767689,15767710,15765651,15765672,15765693]);
  // Portomaso: flats round the marina, and the Hilton above it.
  const FLATS=new Map([[15732954,["#e8c486",28.5]],[15732847,["#e0a052",30]],[15732876,["#e09c4c",31]],[15732905,["#e3a558",31.5]]]), HILTON=new Map([[15738462,34.5],[15729539,30]]);
  const basin=(x,z)=>x>40868 && x<41046 && z>19776 && z<19932;
  // The quays are level; the ground only climbs behind them.
  function level(x,z,h) {
    const r=(x-40925)**2+(z-19764)**2; if(r<34*34) h=lerp(10.6,h,smooth(17,34,Math.sqrt(r)));
    if(!basin(x,z)) return h;
    const d=malta.distance(x,z), k=smooth(11,25,d)+smooth(41012,41046,x);
    return k<1?lerp(1.9,h,k):h;
  }
  // The outlines standing in the marina are moored boats, not houses.
  const prepare=f=>!(f.type<100 && basin(f.x0,f.z0) && basin(f.x1,f.z1) && malta.distance((f.x0+f.x1)/2,(f.z0+f.z1)/2)<1);
  const high=f=>Math.max(...f.pts.map(([x,z])=>groundH(x,z)));
  function roof(f,base) {
    if(f.id===SEAFRONT) return Math.max(...f.pts.filter(([,z])=>z>19235).map(([x,z])=>groundH(x,z)))+7.4;
    if(f.id===TOWER || f.id===CAFE) return high(f)+3.3;
    if(POLICE.has(f.id)) return high(f)+(f.val?12.4:12.2);
    if(FLATS.has(f.id)) return FLATS.get(f.id)[1];
    if(HILTON.has(f.id)) return HILTON.get(f.id);
    if(f.id===COLLEGE) return high(f)+6.9;
    if(f.id===BEHIND) return high(f)+6.8;
    if(f.id===PALACE) return high(f)+7.6;
    if(BARRACKS.has(f.id)) return high(f)+9;
    if(ESTATE.has(f.id)) return high(f)+12.6;
    if(is.westin(f)) return base+22.6;
    if(is.wilga(f) || is.stables(f)) return Math.max(...f.pts.map(([x,z])=>groundH(x,z)))+7.7;
    return null;
  }

  // Plain walls and a flat top, then a local frame for each wall: x runs to
  // the right as seen from the street, z points out of it, y 0 is the ground.
  function shell(m,f,top,colour,trim,face) {
    const p=f.pts, n=p.length, [r,g,b]=rgbOf(colour);
    let area=0; for(let i=0;i<n;i++) { const [x,z]=p[i],[u,v]=p[(i+1)%n]; area+=x*v-u*z; }
    const s=area>0?1:-1, prev=[m.x+m.ox,m.y,m.z+m.oz,m.ry];
    m.at(m.ox,0,m.oz,0);
    const k=m.n, faces=THREE.ShapeUtils.triangulateShape(p.map(([x,z])=>new THREE.Vector2(x,z)),[]);
    m.room(n,faces.length*3);
    for(const [x,z] of p) m.v(x-m.ox,top,z-m.oz,196,184,162,12);
    for(const [i,j,l] of faces) m.t(k+i,k+l,k+j);
    for(let i=0;i<n;i++) {
      const [a,c]=p[i],[d,e]=p[(i+1)%n],L=Math.hypot(d-a,e-c); if(L<.2) continue;
      const nx=(e-c)/L*s, nz=-(d-a)/L*s, y0=groundH(a,c), y1=groundH(d,e), low=Math.min(y0,y1);
      m.at((a+d)/2,low,(c+e)/2,Math.atan2(nx,nz));
      const f0=m.n; m.room(4,6);
      for(const [u,h,q] of [[-L/2,-.7,.86],[L/2,-.7,.86],[L/2,top-low,1],[-L/2,top-low,1]]) m.v(u,h,0,r*q,g*q,b*q,trim*8);
      m.t(f0,f0+1,f0+2); m.t(f0,f0+2,f0+3);
      // The ground can fall along the wall. foot(u) follows it.
      const [ax]=turn(a-(a+d)/2,c-(c+e)/2,-m.ry), left=ax<0?y0:y1, right=ax<0?y1:y0;
      face(m,L,top-low,u=>lerp(left,right,clamp(u/L+.5,0,1))-low,nx,nz,i);
    }
    m.at(...prev);
  }
  // A round-headed ring of cut stone, standing proud of the wall.
  function ring(m,x,y,z,r,w,d,colour,n=9) {
    const [cr,cg,cb]=rgbOf(colour), f=m.n; m.room((n+1)*4,n*18);
    for(let i=0;i<=n;i++) {
      const a=Math.PI*i/n, c=Math.cos(a), s=Math.sin(a);
      for(const [q,e,k] of [[r,z,.8],[r,z+d,1],[r+w,z+d,1],[r+w,z,.9]]) m.v(x+c*q,y+s*q,e,cr*k,cg*k,cb*k,24);
      if(i) for(const j of [0,1,2]) { const a=f+(i-1)*4+j, b=f+i*4+j; m.t(a,b,a+1); m.t(b,b+1,a+1); }
    }
  }
  function fan(m,x,y,z,r,colour,tag=0,n=9) {            // the half disc that fills an arch
    const [cr,cg,cb]=rgbOf(colour), f=m.v(x,y,z,cr,cg,cb,tag); m.room(n+1,n*3);
    for(let i=0;i<=n;i++) { const a=Math.PI*i/n; m.v(x+Math.cos(a)*r,y+Math.sin(a)*r,z,cr,cg,cb,tag); if(i) m.t(f,f+i,f+i+1); }
  }
  function balusters(m,w,x,y,z,near,ry=0) {
    const c=Math.cos(ry), s=Math.sin(ry), at=(u,v=0)=>[x+c*u+s*v,z-s*u+c*v];
    m.box(w,.12,.24,pale,x,y,z,{ry,trim:3}); m.box(w+.06,.13,.28,pale,x,y+.82,z,{ry,trim:3});
    const n=Math.max(2,Math.round(w/(near?.26:.8)));
    for(let i=0;i<n;i++) { const [p,q]=at(-w/2+w*(i+.5)/n); near ? (m.cyl(.05,.085,.32,5,pale,p,y+.12,q,{cap:false}),m.cyl(.085,.05,.38,5,pale,p,y+.44,q,{cap:false})) : m.box(.3,.7,.1,pale,p,y+.12,q,{ry}); }
  }

  // The Westin Dragonara: rose and sand render, a cream arcade at the foot,
  // six floors of shaded balconies between piers and little roof pavilions.
  function westin(m,f,near,base,top) {
    const rose="#cf8f76", sand="#e0b77f";
    shell(m,f,top-1.2,rose,3,(m,L,H,foot,nx,nz,edge)=>{
      if(L<7) return;
      const n=Math.max(2,Math.round(L/5.1)), w=L/n, y=5.1, floors=5, fh=(H-y-.5)/floors;
      m.box(L,.34,.5,cream,0,y-.5,.2,{trim:3}); m.box(L+.4,.4,.9,cream,0,H-.1,.2,{trim:3});
      for(let i=0;i<n;i++) {
        const u=-L/2+w*(i+.5), g=foot(u), r=w*.33, spring=y-1-r-.2;
        // arcade
        m.pane(r*2,spring-g+.1,"#2b2622",u,g-.1,.04); fan(m,u,spring,.04,r,"#2b2622");
        if(near) { m.pane(r*1.5,2.3,glass,u,g+.1,.07,{trim:5}); ring(m,u,spring,.03,r,.34,.2,cream); }
        for(const s of [-1,1]) m.box(w/2-r,spring-g+.3,.42,cream,u+s*(r+(w/2-r)/2),g-.2,.1,{trim:3});
        const bay=(i+edge)%6===2;
        for(let j=0;j<floors;j++) {
          const b=y+.1+j*fh, h=fh-.55, inner=w-1.1;
          m.pane(inner,h,"#40342c",u,b+.2,.03);
          m.pane(inner*.62,h-.35,glass,u,b+.2,.06,{trim:5});
          m.box(inner+.5,.2,1.1,cream,u,b,.5,{trim:3});
          if(near) {
            m.box(inner+.3,.07,.07,iron,u,b+1.1,1); m.box(inner+.3,.05,.05,iron,u,b+.36,1);
            for(let k=0;k<=12;k++) m.pane(.025,.74,iron,u-inner/2+inner*k/12,b+.36,1.01);
            if((i*7+j*3)%5===0) m.pane(inner*.9,h*.45,"#d9c39a",u,b+.2+h*.55,.09,{trim:3});
          } else m.pane(inner+.3,.85,"#77604c",u,b+.25,1.02);
        }
        for(const s of [-1,1]) m.box(.52,H-y,.62,bay?sand:cream,u+s*(w/2-.27),y,.2,{trim:3});
        if(bay) {                                    // open pavilion with a low pyramid roof
          const Y=H+.3; for(const a of [-1,1]) for(const c of [-1,1]) m.box(.36,2.7,.36,cream,u+a*2,Y,-1.6+c*1.7,{trim:3});
          m.box(5,.4,4.6,cream,u,Y+2.7,-1.6,{trim:3}); m.box(5.2,1.1,4.8,"#c4825f",u,Y+3.1,-1.6,{tx:.05,tz:.05,trim:4});
        }
      }
    });
  }

  // A terrace of the 1930s: two floors of soft limestone, a three-sided bay
  // with tall louvres, a balustraded balcony over it and one bright paint
  // colour per house. "porch" swaps the bay for a columned porch.
  const paints=["#2f55b8","#2f55b8","#4b2033","#2f55b8","#2a9a95","#7d3a33","#3c6a52","#8b6b48"];
  function terrace(m,f,near,top,porch,seed) {
    shell(m,f,top-.9,stone,1,(m,L,H,foot,nx,nz,edge)=>{
      m.box(L+.1,.3,.42,cream,0,H-.25,.12,{trim:3}); m.box(L,.9,.3,stone,0,H-.02,-.14,{trim:1}); m.box(L+.08,.12,.42,pale,0,H+.86,-.12,{trim:3});
      if(L<5) return;
      const front=L>12, n=Math.max(1,Math.round(L/6.7)), w=L/n;
      for(let i=0;i<n;i++) {
        const u=-L/2+w*(i+.5), g=foot(u), paint=paints[(i*3+edge+seed)%paints.length], wall=[cream,stone,"#f0dcb0","#e9cb97"][(i+edge)%4];
        const louvre=(x,y,z,W,h,ry=0)=>{                // a closed pair of slatted shutters in a stone surround
          m.pane(W+.34,h+.3,pale,x,y-.12,z,{ry,trim:3});
          const c=Math.cos(ry), s=Math.sin(ry), d=.04;
          for(const e of [-1,1]) m.pane(W/2-.03,h,paint,x+s*d+c*e*W/4,y,z+c*d-s*e*W/4,{ry,trim:2.75});
        };
        if(near) m.pane(w-.05,H+.2,wall,u,-.2,.012,{trim:(i+edge)%3?1:3});
        if(!front) { for(const y of [g+1,g+4.4]) if(y<H-1.6) louvre(u,y,.05,1,1.6); continue; }
        const up=g+4.05, door=u-w*.27, bay=u+w*.2;
        m.pane(1.5,2.95,pale,door,g,.03,{trim:3}); m.pane(1.1,2.2,paint,door,g+.1,.06,{trim:2}); m.pane(1.1,.42,glass,door,g+2.36,.06,{trim:5}); m.box(1.7,.18,.5,pale,door,g-.1,.25,{trim:3});
        if(near) { m.pane(.03,2.2,shade,door,g+.1,.08); m.box(.05,.16,.05,"#c79a4c",door+.12,g+1.1,.1); for(const e of [-1,1]) { m.pane(.36,.7,shade,door+e*.27,g+.3,.075); m.pane(.32,.66,paint,door+e*.27,g+.32,.085,{trim:2}); } }
        if(porch) {
          m.box(w*.92,.26,2.1,pale,u,up-.42,1.05,{trim:3});
          for(const e of [-1,1]) { m.cyl(.2,.16,up-g-1.1,near?10:6,pale,u+e*w*.42,g+.7,1.9); m.box(.44,.75,.44,pale,u+e*w*.42,g-.05,1.9,{trim:3}); m.box(.42,.2,.42,pale,u+e*w*.42,up-.6,1.9,{trim:3}); }
          balusters(m,w*.92,u,up-.16,1.98,near); for(const e of [-1,1]) balusters(m,1.9,u+e*w*.45,up-.16,1.05,near,Math.PI/2);
          louvre(bay,g+.75,.05,1.05,1.75); louvre(bay,up+.1,.05,1.1,2.3); louvre(door,up+.75,.05,.95,1.6);
        } else {
          // splayed bay: a wide front light and two narrow ones on the slant
          const D=.95, W=1.5, h=up-g-.35;
          m.box(W+.12,h,.2,wall,bay,g-.1,D-.1,{trim:1});
          for(const e of [-1,1]) m.box(1.25,h,.2,wall,bay+e*(W/2+.42),g-.1,D/2-.05,{ry:e*.82,trim:1});
          for(const e of [-1,1]) louvre(bay+e*W*.25,g+.75,D+.02,.56,2.05); for(const e of [-1,1]) louvre(bay+e*(W/2+.5),g+.75,D/2+.09,.62,2.05,e*.82);
          m.box(W+1.9,.26,D+.34,pale,bay,up-.36,D/2+.05,{trim:3});
          balusters(m,W+.2,bay,up-.1,D+.1,near); for(const e of [-1,1]) balusters(m,1.15,bay+e*(W/2+.47),up-.1,D/2+.12,near,e*.82);
          louvre(bay,up+.1,.05,1.1,2.25); louvre(door,up+.7,.05,.95,1.6);
          m.box(1.5,.14,.42,pale,door,up+.42,.2,{trim:3});
        }
        if(near) { m.box(.1,H-g,.1,"#8f8776",u+w/2-.12,g,.08); m.box(w,.14,.2,pale,u,up-.12,.06,{trim:3}); }
      }
      // A dwarf wall with iron railings encloses the narrow front areas.
      if(front) { const Z=porch?3.1:2.3, n=Math.round(L/2.2); for(let i=0;i<n;i++) { const u=-L/2+L*(i+.5)/n; if(((i*2.2)%6.7)<1.6) continue; const g=foot(u); m.box(L/n,.5,.22,stone,u,g-.15,Z,{trim:1}); m.box(L/n,.05,.05,iron,u,g+.92,Z); if(near) for(let k=0;k<9;k++) m.box(.022,.62,.022,iron,u-L/n/2+L/n*k/9,g+.33,Z); } }
    });
  }
  function opening(m,x,y,z,w,h,near,{arch=false,frame="#f4efe2",surround=pale}={}) {
    if(surround) { m.pane(w+.36,h+.3,surround,x,y-.14,z,{trim:3}); if(arch) fan(m,x,y+h,z,w/2+.18,surround,24); }
    m.pane(w,h,glass,x,y,z+.03,{trim:5}); if(arch) fan(m,x,y+h,z+.03,w/2,"#3f4d56",0);
    if(near) { m.box(.07,h+(arch?w/2:0),.06,frame,x,y,z+.05); for(const e of [-1,1]) m.box(.07,h,.06,frame,x+e*(w/2-.03),y,z+.05); m.box(w,.07,.06,frame,x,y+h*.68,z+.05); m.box(w,.07,.06,frame,x,y+h-.04,z+.05); }
  }
  function balcony(m,x,y,w,near,slab=pale,D=1) {
    m.box(w,.17,D,slab,x,y-.17,D/2,{trim:3}); m.box(w,.05,.05,iron,x,y+.98,D-.05);
    if(near) { for(const e of [-1,1]) { m.box(.05,.05,D,iron,x+e*(w/2-.03),y+.98,D/2); m.box(.25,.5,D*.7,slab,x+e*w*.32,y-.62,D*.35,{trim:3,tz:1}); } const n=Math.round(w/.14); for(let k=0;k<=n;k++) m.pane(.02,.98,iron,x-w/2+w*k/n,y,D-.04); for(const e of [-1,1]) for(let k=1;k<6;k++) m.box(.02,.98,.02,iron,x+e*(w/2-.03),y,D*k/6); }
    else m.pane(w,.9,"#7d7466",x,y,D-.04);
  }
  function slope(m,w,x,y0,z0,y1,z1,colour) {              // an awning, seen from above and below
    const [r,g,b]=rgbOf(colour), f=m.n; m.room(4,12);
    for(const [u,y,z,k] of [[-w/2,y1,z1,1],[w/2,y1,z1,1],[w/2,y0,z0,.94],[-w/2,y0,z0,.94]]) m.v(x+u,y,z,r*k,g*k,b*k,0);
    m.t(f,f+1,f+2); m.t(f,f+2,f+3); m.t(f,f+2,f+1); m.t(f,f+3,f+2); m.box(w,.22,.03,colour,x,y1-.2,z1);
  }
  // The café row on St George's Bay, west to east. Each house: width share,
  // colour, floors, arched windows, awning and the shop's board.
  const houses=[
    [[.34,"#d9dcdd",2,true,"#eee6d2","#20282c"],[.21,"#e3a9ab",3,false,"#efe7d4","#1f2a25"],[.2,"#e6cd8b",3,false,"#f0ead9","#e8e6dc"],[.25,"#eedfae",3,true,"#d9d2bf","#2d6f96"]],
    [[.5,"#eedfae",3,true,null,null],[.5,"#ead09a",2,false,null,null]],
    [[1,"#dcb27c",2,true,null,null]],
  ];
  function seafront(m,f,near,top) {
    shell(m,f,top-.6,"#e4d3ab",3,(m,L,H,foot,nx,nz)=>{
      const x=m.x+m.ox; if(L<15 || nz<.3) return;
      const row=houses[x<40434?0:x<40452?1:2]; let u=-L/2;
      for(const [share,colour,storeys,arched,awning,board] of row) {
        const w=L*share, c=u+w/2, g=foot(c), old=row.length===1, floors=Math.max(storeys,Math.min(4,Math.floor((H-g+.6)/3.45))), h=floors*3.45+.5; u+=w;
        m.box(w-.04,h+.7,floors>2?8:.3,colour,c,g-.6,floors>2?-3.97:-.13,{trim:old?1:3});
        m.box(w+.02,.2,.36,pale,c,g+h,.06,{trim:3}); m.box(w-.04,.6,.24,colour,c,g+h+.16,-.1,{trim:old?1:3});
        const n=Math.max(2,Math.round(w/3.6)), b=w/n;
        for(let j=0;j<floors;j++) for(let i=0;i<n;i++) {
          const v=c-w/2+b*(i+.5), y=g+j*3.45, door=(i+floors)%2===0;
          if(!j) {
            if(awning) opening(m,v,y+.1,.05,b*.78,2.5,near,{surround:"#3b3a36",frame:"#e9e4d6"});
            else if(i%3===1) { m.pane(1.25,2.5,pale,v,y,.04,{trim:3}); m.pane(.95,2.25,old?"#6b3f2a":"#35586a",v,y,.07,{trim:2}); if(old) fan(m,v,y+2.25,.07,.48,"#40555c"); }
            else opening(m,v,y+1,.05,1.05,1.3,near,{arch:arched});
          } else if(door) { opening(m,v,y+.1,.05,1.15,arched?1.85:2.25,near,{arch:arched}); balcony(m,v,y+.08,Math.min(2.5,b*.8),near,colour); }
          else opening(m,v,y+.95,.05,1.05,1.25,near,{arch:arched && j===floors-1});
        }
        if(awning) {
          m.box(w-.4,.62,.12,board,c,g+2.8,.1,{trim:3}); slope(m,w-.6,c,g+2.8,.16,g+2.25,2.3,awning);
          if(near) for(let k=0;k<9;k++) m.box(.16,.26,.02,board==="#e8e6dc"?"#1d6fa8":"#e8d9a8",c-1.3+k*.32,g+2.98,.17);
        }
        if(near) { for(let k=0;k<2;k++) m.wire([c-w/2,g+3.6+k*.2,.06],[c+w/2,g+3.55+k*.2,.06],.12,"#2c2c2c",.012,4); m.box(.85,.6,.32,"#e4e4df",c+w*.36,g+4.4,.2); m.cyl(.035,.035,1.8,5,"#8b8f90",c-w*.3,g+h+.7,-1.5); }
      }
    });
  }
  // St Julian's Tower: one of De Redin's watchtowers of 1658. Rough blocks,
  // leaning walls, two string courses and a raised corner towards the sea.
  function tower(m,near) {
    const s="#e3c385", W=10.6;
    m.box(W,4.6,W,s,0,-.8,0,{trim:1,tx:.95,tz:.95}); m.box(W*.965,.26,W*.965,"#efd6a2",0,3.7,0,{trim:3}); m.box(W*.945,5.4,W*.945,s,0,3.9,0,{trim:1,tx:.975,tz:.975});
    m.box(W*.955,.3,W*.955,"#efd6a2",0,9.2,0,{trim:3}); for(const e of [-1,1]) { m.box(W*.92,1.15,.6,s,0,9.45,e*W*.43,{trim:1}); m.box(.6,1.15,W*.92,s,e*W*.43,9.45,0,{trim:1}); }
    m.box(3.4,2.5,3.4,s,-W*.29,9.45,-W*.29,{trim:1}); m.box(3.6,.22,3.6,"#efd6a2",-W*.29,11.9,-W*.29,{trim:3});
    for(const [x,z,ry,y,w,h] of [[W*.476,0,Math.PI/2,5.6,.75,1.5],[0,W*.476,0,5.6,.75,1.5],[-W*.476,1,-Math.PI/2,5.7,.6,1.1]]) { m.pane(w+.4,h+.4,"#efd6a2",x,y-.2,z+(ry?0:.01),{ry,trim:3}); m.pane(w,h,"#4a3a2c",x+Math.sin(ry)*.03,y,z+Math.cos(ry)*.03,{ry}); }
    m.pane(1.4,2.4,"#efd6a2",0,0,W*.5+.02,{trim:3}); m.pane(1.05,2.1,"#7a4a2c",0,0,W*.5+.05,{trim:2}); if(near) for(const y of [.4,1.6]) m.box(1.05,.07,.04,iron,0,y,W*.5+.07);
    m.cyl(.045,.03,4,6,"#d9d6cd",-W*.29,12,-W*.29); m.pane(1.3,.85,"#f3f1ea",-W*.29+.7,15,-W*.29); m.pane(.65,.85,"#c3282e",-W*.29+1.02,15,-W*.29+.01);
    m.pane(1.3,.85,"#c3282e",-W*.29+.7,15,-W*.29-.01,{ry:Math.PI});
    for(let k=0;k<5;k++) { const x=-4+k*2; if(!k||k===2) continue; m.cyl(.24,.3,.5,8,"#8c5a3c",x,0,W*.5+.7); m.blob(.42,.5,.42,"#56703c",x,.8,W*.5+.7); }
  }
  function cafe(m,f,near,top) {
    shell(m,f,top-.3,"#c79a63",2,(m,L,H,foot)=>{
      m.box(L+.5,.35,.9,"#8a4a2e",0,H-.1,.2,{trim:2}); if(L<5) return; const n=Math.round(L/2.6), w=L/n;
      for(let i=0;i<n;i++) { const u=-L/2+w*(i+.5), g=foot(u); m.pane(w-.3,1.75,"#2f6f55",u,g+.75,.04,{trim:2}); m.pane(w-.55,1.5,glass,u,g+.88,.07,{trim:5}); if(near) m.box(.07,1.5,.05,"#2f6f55",u,g+.88,.08); }
    });
  }
  // The police station on the bend: three floors of dressed stone, blue
  // louvres in pairs and a balustrade against the sky.
  function police(m,f,near,top) {
    const tone="#e6c48c", blue="#3a67b4";
    shell(m,f,top-1,tone,1,(m,L,H,foot)=>{
      m.box(L+.2,.3,.6,cream,0,H-.1,.16,{trim:3}); balusters(m,L,0,H+.12,-.05,near); if(L<2) return;
      const n=Math.max(1,Math.round(L/3)), w=L/n;
      for(const y of [3.9,7.8]) m.box(L+.05,.22,.3,cream,0,y,.08,{trim:3});
      for(let i=0;i<n;i++) { const u=-L/2+w*(i+.5), g=foot(u);
        for(let j=0;j<3;j++) { const y=(j?j*3.9:g)+.95, W=Math.min(1.15,w*.6), h=j?1.95:1.8; if(y+h>H-.3) continue;
          m.pane(W+.4,h+.4,pale,u,y-.18,.03,{trim:3}); for(const e of [-1,1]) m.pane(W/2-.03,h,blue,u+e*W/4,y,.07,{trim:2.75}); if(near) m.box(W+.6,.16,.3,pale,u,y+h+.2,.12,{trim:3}); }
        if(near && w>2.2) m.box(.3,H,.16,cream,u-w/2,0,.05,{trim:3}); }
    });
  }
  // The long stone school above the coast road: tall arched windows.
  function college(m,f,near,top) {
    shell(m,f,top-.5,"#e2c795",1,(m,L,H,foot)=>{
      m.box(L+.3,.26,.6,cream,0,H-.1,.16,{trim:3}); m.box(L,.55,.26,"#e2c795",0,H+.1,-.1,{trim:1}); if(L<8) return;
      const n=Math.round(L/3.9), w=L/n;
      for(let i=0;i<n;i++) { const u=-L/2+w*(i+.5), g=foot(u);
        for(const y of [g+.95,g+4.5]) if(y<H-2) opening(m,u,y,.04,1.45,1.35,near&&!LOW&&L<60,{arch:true});
        if(i%4===0) { m.box(.5,H-g+.3,.35,"#e8d2a6",u-w/2,g-.3,.1,{trim:3}); }
        if(i%14===7) m.box(w*1.7,3.2,5,"#e2c795",u,H,-2.4,{trim:1,tx:.1}); }
      m.box(L,.2,.3,cream,0,foot(0)+3.9,.08,{trim:3});
    });
  }
  // Barracks of the 1850s and after: arcades on both floors, white piers.
  function barracks(m,f,near,top) {
    shell(m,f,top-.5,stone,1,(m,L,H,foot)=>{
      m.box(L+.4,.3,.7,cream,0,H-.1,.2,{trim:3}); m.box(L,.5,.3,stone,0,H+.2,-.1,{trim:1}); if(L<9) return;
      const n=Math.round(L/3.7), w=L/n, r=w*.38;
      for(let i=0;i<n;i++) for(const j of [0,1]) {
        const u=-L/2+w*(i+.5), g=foot(u)+j*4.35, h=2.25;
        m.pane(r*2,h+.02,"#4b3f33",u,g,.05); fan(m,u,g+h,.05,r,"#4b3f33"); ring(m,u,g+h,.03,r,.32,.22,j?"#efe9da":cream,near?9:5);
        m.pane(1,2,i%3?"#36433f":"#6d4d35",u-.3,g+.05,.08,{trim:2}); if(near) m.pane(.8,1,glass,u+.75,g+1,.08,{trim:5});
        for(const e of [-1,1]) m.box(w/2-r,h+.1,.3,j?"#f0ebde":stone,u+e*(r+(w/2-r)/2),g-(j?0:.2),.1,{trim:j?3:1});
        m.box(r*2,.05,.05,iron,u,g+.95,.16); if(near) for(let k=0;k<12;k++) m.pane(.02,.95,iron,u-r+r*2*(k+.5)/12,g,.17); else m.pane(r*2,.85,"#6a6052",u,g,.12);
      }
      m.box(L,.22,.42,cream,0,foot(0)+4.1,.14,{trim:3});
    });
  }
  // The yellow stone flats along Triq Pietru Russel, with curved gables.
  function estate(m,f,near,top) {
    const tone="#e9c37b";
    shell(m,f,top-.6,tone,1,(m,L,H,foot,nx,nz,edge)=>{
      m.box(L+.2,.22,.4,cream,0,H-.1,.1,{trim:3}); m.box(L,.55,.26,tone,0,H+.1,-.1,{trim:1}); if(L<4.5) return;
      const n=Math.max(1,Math.round(L/7.4)), w=L/n, floors=4, fh=(H-.4)/floors;
      for(let i=0;i<n;i++) {
        const u=-L/2+w*(i+.5), a=u-w*.2, b=u+w*.24, g=foot(u);
        for(let j=0;j<floors;j++) {
          const y=Math.max(g,j*fh)+.1; if(y+2.4>(j+1)*fh) continue;
          if(j) { opening(m,a,y+.05,.05,1.35,2.05,near,{frame:"#2d3133"}); balcony(m,a,y+.03,2.3,near,tone,.95); } else { m.pane(1.5,2.3,cream,a,y-.1,.04,{trim:3}); m.pane(1.15,2.05,"#5a4030",a,y-.1,.07,{trim:2}); }
          if(w>5) { opening(m,b,y+.9,.05,1,1.2,near,{frame:"#2d3133"}); if(!j && near) for(let k=0;k<6;k++) m.box(.025,1.2,.025,iron,b-.42+k*.168,y+.9,.14); }
        }
        if((i+edge)%2===0 && w>5) for(const z of [.03,-.24]) { const r=Math.min(1.9,w*.27); m.box(r*2,.6,.24,tone,a,H+.4,-.11,{trim:1}); fan(m,a,H+.95,z>0?z:-.2,r,tone,8,12); if(z>0) ring(m,a,H+.95,-.2,r,.2,.3,cream,12); }
        if(near) m.box(w,.09,.05,"#cda866",u,fh*2,.03);
      }
    });
  }
  // The Dragonara Palace: one tall floor on a plinth, white columns all
  // round, a balustrade on the roof and a horseshoe stair at the front.
  function palace(m,f,near,top) {
    const prev=[m.x+m.ox,m.y,m.z+m.oz,m.ry], g=Math.min(...f.pts.map(([x,z])=>groundH(x,z))), P=top-7.6+1.9-g, W=46.7, D=46.1, wall="#dcb878";
    m.at(41090.4,g,19271.4,-.434);
    m.box(W,P+1,D,wall,0,-1,0,{trim:3}); m.box(W+.5,.25,D+.5,pale,0,P-.12,0,{trim:3});
    m.box(W-8.4,5,D-8.4,wall,0,P,0,{trim:3}); m.box(W+.7,.65,D+.7,pale,0,P+4.75,0,{trim:3}); m.box(W+1.2,.2,D+1.2,cream,0,P+5.4,0,{trim:3}); m.box(W-14,1.9,D-14,wall,0,P+5.5,0,{trim:3}); m.box(W-13.4,.2,D-13.4,pale,0,P+7.4,0,{trim:3});
    const n=13;
    for(let q=0;q<4;q++) {
      const ry=q*Math.PI/2, c=Math.cos(ry), s=Math.sin(ry), at=(u,v)=>[c*u+s*v,-s*u+c*v], l=q%2?D:W, d=(q%2?W:D)/2;
      for(let i=0;i<=n;i++) {
        const u=-l/2+.6+(l-1.2)*i/n; if(i<n) { const [x,z]=at(u,d-.6); m.box(.72,.35,.72,pale,x,P,z,{ry,trim:3}); m.cyl(.3,.25,3.95,near?12:6,"#f4eedd",x,P+.35,z); m.box(.74,.3,.74,pale,x,P+4.3,z,{ry,trim:3}); }
        if(i===n) continue;
        const v=u+(l-1.2)/n/2, gap=(l-1.2)/n; const door=q===0 && i===6;
        if(!door) { const [x,z]=at(v,d-.6); balusters(m,gap-.7,x,P-.02,z,near&&q===0,ry); }
        { const [x,z]=at(v,d-.7); balusters(m,gap-.2,x,P+5.55,z,near&&q===0,ry); }
        const [x,z]=at(v,d-4.17); m.pane(door?2.2:1.5,door?3.6:3,pale,x,P,z,{ry,trim:3}); const [X,Z]=at(v,d-4.13); m.pane(door?1.8:1.15,door?3.3:2.7,door?"#5b2f22":"#43565e",X,P+.05,Z,{ry,trim:door?2:5});
        if(q===0) { const [a,b]=at(v,d+.03); m.box(.35,P,.12,pale,a-gap/2*c,0,b,{ry,trim:3}); }
      }
    }
    const Z=D/2, steps=near?15:7;
    m.box(5.2,P-.1,2.2,wall,0,0,Z+1,{trim:3}); fan(m,0,.9,Z+2.13,1.15,"#5a4733",0); m.pane(2.3,.9,"#5a4733",0,0,Z+2.13); ring(m,0,.9,Z+2.1,1.15,.3,.12,pale); m.box(5.4,.18,2.5,pale,0,P-.12,Z+1.1,{trim:3}); balusters(m,4.4,0,P+.04,Z+2.15,near);
    for(const e of [-1,1]) for(let k=0;k<steps;k++) {
      const t=(k+.5)/steps, a=t*1.35, x=e*(2.4+6.2*Math.sin(a)), z=Z+1.2+4.6*(1-Math.cos(a)), y=(P-.1)*(1-t);
      m.box(6.6/steps*1.5,y+.12,2,"#e6d6b3",x,-.1,z,{ry:-e*a,trim:3}); m.box(6.6/steps*1.4,y+1,.24,pale,x,-.1,z+Math.cos(a)*1.05,{ry:-e*a,trim:3});
    }
    m.at(...prev);
  }
  // Six floors of deep loggias, arched on the upper floors, over two floors
  // of planted terraces; a lighter storey stands back on the roof.
  function flats(m,f,near,top) {
    const [tone]=FLATS.get(f.id);
    shell(m,f,top-3.6,tone,3,(m,L,H,foot,nx,nz,edge)=>{
      m.box(L+.3,.3,.8,cream,0,H-.1,.2,{trim:3}); m.box(L,.7,.25,tone,0,H+.15,-.1,{trim:3}); if(L<5) return;
      const n=Math.max(1,Math.round(L/4.3)), w=L/n, fh=3.25, floors=Math.floor((H-.3)/fh), from=H-.3-floors*fh, podium=H>25?2:0;
      if(L>16) for(let i=0;i<n;i+=1) { const u=-L/2+w*(i+.5); if(i<1 || i>n-2) continue; m.box(w+.02,3.1,.3,"#ecd9b2",u,H+.1,-3.2,{trim:3}); m.pane(w*.7,2.2,glass,u,H+.4,-3.02,{trim:5}); m.box(w+.1,.25,4.4,cream,u,H+3.2,-4.6,{trim:3}); }
      for(let i=0;i<n;i++) {
        const u=-L/2+w*(i+.5), g=foot(u), bay=(i+edge)%5===2, r=Math.min(1.35,w*.33);
        for(let j=0;j<floors;j++) {
          const y=from+j*fh; if(y+2.6<g) continue; const b=Math.max(y,g), arch=j>podium && j<floors-1 && !bay, h=arch?fh-1.25-r*.55:fh-.75;
          if(j<podium) {
            m.pane(w,fh-.5,"#4a3f35",u,b,.03); m.pane(w*.8,fh-.95,glass,u,b,.06,{trim:5}); m.box(w+.02,.45,1.7,"#e9dcc0",u,y+fh-.42,.75,{trim:3});
            for(let k=0;k<(near?4:1);k++) m.blob(near?.5:w*.45,.26+.1*hash2(i,k),.34,k%2?"#57743c":"#48652f",u+(near?-w/2+w*(k+.5)/4:0),y+fh+.1,1.35); if(i%2===0) m.box(.45,fh,.5,tone,u-w/2,y,.2,{trim:3}); continue;
          }
          m.pane(r*2,h,"#51402f",u,b+.12,.03); if(arch) { const f0=m.n; fan(m,u,b+.12+h,.03,r,"#51402f"); ring(m,u,b+.12+h,.02,r,.2,.14,cream,near?9:5); }
          m.pane(r*1.35,Math.min(h,2.2),glass,u,b+.12,.06,{trim:5});
          if(bay) { m.box(r*2+.9,.18,1.3,cream,u,b-.06,.6,{trim:3}); m.box(r*2+.8,.06,.06,iron,u,b+1,1.18); if(near) for(let k=0;k<=14;k++) m.pane(.022,.95,iron,u-r-.4+(r*2+.8)*k/14,b+.08,1.18); else m.pane(r*2+.8,.85,"#7b6a52",u,b+.1,1.18); }
          else { m.box(r*2+.2,.12,.34,cream,u,b,.12,{trim:3}); m.box(r*2,.05,.05,iron,u,b+1.05,.12); if(near) for(let k=1;k<12;k++) m.pane(.02,.9,iron,u-r+r*2*k/12,b+.14,.12); else m.pane(r*2,.85,"#6a5b48",u,b+.14,.1); }
        }
        if(i%4===0) m.box(.5,H-from-podium*fh,.35,cream,u-w/2,from+podium*fh,.08,{trim:3});
      }
      for(const j of [podium,floors-1]) m.box(L+.1,.2,.4,cream,0,from+j*fh-.12,.12,{trim:3});
    });
  }
  // The Hilton: pale render, rows of small arches, a heavy cornice.
  function hilton(m,f,near,top) {
    const tone="#eed9a9";
    shell(m,f,top-1,tone,3,(m,L,H,foot,nx,nz,edge)=>{
      m.box(L+.4,.34,.9,cream,0,H-.12,.22,{trim:3}); m.box(L+.05,.75,.25,tone,0,H+.2,-.1,{trim:3}); if(L<2.4) return;
      const n=Math.max(1,Math.round(L/3.6)), w=L/n, fh=3.35, floors=Math.floor((H-.5)/fh), from=H-.5-floors*fh;
      for(let i=0;i<n;i++) {
        const u=-L/2+w*(i+.5), g=foot(u), r=Math.min(.95,w*.3);
        for(let j=0;j<floors;j++) {
          const y=from+j*fh; if(y+2.8<g) continue; const b=Math.max(y,g), arch=j<floors-1;
          if(b-g<1.6 && L>8) { m.pane(w*.76,2.3,"#40352b",u,b+.05,.03); m.pane(w*.66,2.1,glass,u,b+.05,.06,{trim:5}); m.box(w*.24,2.7,.35,cream,u-w/2,b-.1,.1,{trim:3}); continue; }
          if(arch) { m.pane(r*2,1.75,"#54442f",u,b+.3,.03); fan(m,u,b+2.05,.03,r,"#54442f"); ring(m,u,b+2.05,.02,r,.16,.12,cream,near?8:5); m.pane(r*1.4,1.7,glass,u,b+.3,.06,{trim:5}); m.box(r*2,.05,.05,iron,u,b+1.25,.12); if(near) for(let k=1;k<8;k++) m.pane(.02,.95,iron,u-r+r*2*k/8,b+.3,.12); m.box(r*2+.4,.14,.3,cream,u,b+.16,.1,{trim:3}); }
          else opening(m,u,b+.7,.04,1.25,1.4,near,{frame:"#4a463f"});
        }
      }
      m.box(L+.05,.22,.4,cream,0,from+(floors-1)*fh+.1,.12,{trim:3});
    });
  }
  // A motor yacht, bow along +x, floating at y 0.
  function yacht(m,near,L,seed) {
    const W=L*.135, deck=L*.095, hull=seed%5===2?"#1d2b45":seed%7===3?"#d8d4c8":"#f2f1ec", white="#f4f3ee", dark="#1c252d", N=near?12:6;
    const loft=(x0,x1,rings,colour,tag=0)=>{           // rings: t => [half width, y] from the bottom up
      const k=rings(0).length, [r,g,b]=rgbOf(colour), f=m.n; m.room((N+1)*k*2,N*k*12+24);
      for(let i=0;i<=N;i++) { const t=i/N, x=lerp(x0,x1,t), q=rings(t); for(const s of [1,-1]) for(let j=0;j<k;j++) m.v(x+(q[j][2]||0),q[j][1],s*q[j][0],r*(.8+.2*j/(k-1)),g*(.8+.2*j/(k-1)),b*(.82+.18*j/(k-1)),tag); }
      const at=(i,s,j)=>f+i*k*2+s*k+j;
      for(let i=0;i<N;i++) { for(let j=0;j<k-1;j++) { let a=at(i,0,j),b=at(i+1,0,j),c=at(i+1,0,j+1),d=at(i,0,j+1); m.t(a,b,c); m.t(a,c,d); a=at(i,1,j);b=at(i+1,1,j);c=at(i+1,1,j+1);d=at(i,1,j+1); m.t(a,c,b); m.t(a,d,c); }
        const a=at(i,0,k-1),b=at(i+1,0,k-1),c=at(i+1,1,k-1),d=at(i,1,k-1); m.t(a,b,c); m.t(a,c,d); }
      for(const [i,flip] of [[0,0],[N,1]]) for(let j=0;j<k-1;j++) { const a=at(i,0,j),b=at(i,0,j+1),c=at(i,1,j+1),d=at(i,1,j); flip?(m.t(a,d,c),m.t(a,c,b)):(m.t(a,b,c),m.t(a,c,d)); }
    };
    const beam=t=>W*(t<.55?1:Math.sqrt(Math.max(0,1-((t-.55)/.45)**2.3))), rise=t=>deck*(1+.28*t*t);
    loft(-L/2,L/2,t=>[[beam(t)*.5,-.55],[beam(t)*.86,.06,-L*.06*t**3],[beam(t),rise(t)]],hull);
    loft(-L/2+.02,L/2-L*.055,t=>[[beam(t)*.88+.02,.05],[beam(t)*.9+.02,.17]],seed%3?"#22324c":"#7c2422");
    loft(-L*.33,L*.27,t=>[[beam(.35+.5*t)*.8,rise(.5)-.1],[beam(.35+.5*t)*.7,deck+L*.075,-L*.09*t*t]],white);
    loft(-L*.29,L*.245,t=>[[beam(.35+.5*t)*.8+.015,deck+L*.02],[beam(.35+.5*t)*.735+.015,deck+L*.058,-L*.07*t*t]],dark,40);
    loft(-L*.34,L*.09,t=>[[W*.74,deck+L*.075],[W*.68,deck+L*.103,-L*.02*t]],white);
    loft(L*.02,L*.075,t=>[[W*.56,deck+L*.1],[W*.48,deck+L*.128,-L*.02]],dark,40);
    for(const s of [-1,1]) { m.beam([-L*.24,deck+L*.1,s*W*.6],[-L*.19,deck+L*.19,s*W*.42],L*.006,white); m.pane(L*.09,.12,dark,L*.1,deck*.62,s*(beam(.6)*.97+.02),{ry:s>0?0:Math.PI}); }
    m.box(L*.05,L*.012,W*.95,white,-L*.19,deck+L*.185,0); m.blob(L*.018,L*.014,L*.018,white,-L*.19,deck+L*.208,0,{rough:0}); m.cyl(.03,.012,L*.09,5,white,-L*.2,deck+L*.19,W*.2);
    m.box(L*.15,.06,W*1.7,"#a67c4e",-L*.42,deck+.01,0,{trim:2}); m.box(L*.05,.12,W*1.7,"#a67c4e",-L*.52,.32,0,{trim:2}); m.box(L*.02,deck*.5,W*1.3,"#e5e0d2",-L*.36,deck,0);
    if(near) {
      for(const s of [-1,1]) { let p=null; for(let k=0;k<=8;k++) { const t=.5+.48*k/8, q=[(t-.5)*L-.1,rise(t)+.62,s*Math.max(.05,beam(t)*.93)]; m.box(.025,.62,.025,"#c9ced1",q[0],rise(t),q[2]); if(p) m.beam(p,q,.016,"#d5dadc"); p=q; } for(let k=0;k<3;k++) m.blob(.14,.36,.14,seed%2?"#20375f":"#ece9e0",-L*.3+k*L*.2,deck*.45,s*(W+.13),{rough:0}); }
    }
    m.wire([-L*.5,deck,W*.8],[-L*.5-1.9,1.95,W*1.25],.12,"#d8d2c2",.02,4); m.wire([-L*.5,deck,-W*.8],[-L*.5-1.9,1.95,-W*1.25],.12,"#d8d2c2",.02,4);
  }
  // Round pool in the hotel forecourt, granite rim, grass and a bronze ring.
  function pool(m,near) {
    const n=near?40:18;
    m.cyl(10.8,10.6,.3,n,"#c9c3b5",0,-.12,0,{trim:3}); m.cyl(10.4,10.4,.05,n,"#6b8a44",0,.17,0); m.cyl(7.9,7.7,.85,n,"#a59a8c",0,-.05,0,{cap:false,trim:3}); m.cyl(7.75,7.15,.1,n,"#c2b8aa",0,.8,0,{cap:false,trim:3}); m.cyl(7.2,7.2,.02,n,"#3fa99b",0,.62,0,{glow:4});
    m.cyl(1.5,1.1,.75,14,"#8e8578",-3.6,.2,3.2); m.cyl(.65,.3,.5,12,"#a59a8c",-3.6,.95,3.2); m.box(3.6,.35,2,"#8e8578",1.5,.5,-1.2,{trim:3});
    let p=null; const R=2.15; for(let k=0;k<=(near?26:12);k++) { const a=-1.35+k/(near?26:12)*5.55, q=[1.5+Math.cos(a)*R,3.05+Math.sin(a)*R,-1.2]; if(p) m.beam(p,q,.085,"#48685a"); p=q; }
    m.beam([.2,3.1,-1.2],[1.5,3.4,-1.2],.11,"#3e5a4e"); m.beam([1.5,3.4,-1.2],[2.5,3.9,-1.2],.07,"#3e5a4e"); m.beam([.35,3.15,-1.2],[-.55,2.8,-1.05],.05,"#3e5a4e"); m.blob(.15,.17,.15,"#3e5a4e",.02,3.17,-1.2,{rough:0});
    for(let k=0;k<(near?18:8);k++) { const a=k*TAU/(near?18:8); m.blob(.62,.5,.62,k%3?"#4b6b34":"#5d7d3e",Math.cos(a)*9.1,.6,Math.sin(a)*9.1); }
    if(near) for(let k=0;k<6;k++) { const a=k*TAU/6+.3; for(let i=0;i<6;i++) { const t=(i+.5)/6; m.blob(.07+.03*i,.12,.07+.03*i,"#e6f5f3",Math.cos(a)*(6.4-2.4*t),.7+1.5*4*t*(1-t)*.6,Math.sin(a)*(6.4-2.4*t),{rough:.3,glow:24}); } }
  }
  function canopy(m,near) {                              // glass barrel over the hotel door
    const n=near?12:6; let p=null;
    for(let k=0;k<=n;k++) { const a=Math.PI*k/n, q=[Math.cos(a)*3.6,4+Math.sin(a)*2.5]; if(p) { const l=Math.hypot(q[0]-p[0],q[1]-p[1]), t=Math.atan2(q[1]-p[1],q[0]-p[0]); for(let z=0;z<3;z++) m.beam([p[0],p[1],.2+z*2.6],[q[0],q[1],.2+z*2.6],.06,"#4d6d63"); const f=m.n; m.room(4,12); for(const [x,y,z] of [[...p,.1],[...q,.1],[...q,5.6],[...p,5.6]]) m.v(x,y,z,120,165,152,40); m.t(f,f+1,f+2); m.t(f,f+2,f+3); m.t(f,f+2,f+1); m.t(f,f+3,f+2); } p=q; }
    for(const s of [-1,1]) for(const z of [.6,5]) { m.box(.8,4,.8,cream,s*3.6,0,z,{trim:3}); m.box(1,.25,1,pale,s*3.6,3.85,z,{trim:3}); }
    m.pane(5.6,3.6,"#33291f",0,0,.06); m.pane(5,3.4,glass,0,0,.1,{trim:5}); for(const x of [-1.25,0,1.25]) m.box(.09,3.4,.08,"#6a4b31",x,0,.13);
    for(const s of [-1,1]) for(let k=0;k<2;k++) { const x=s*(6+k*2.1); m.cyl(.045,.03,6.5,6,"#e6e6e2",x,0,5); m.pane(1.3,.8,["#c3282e","#2347a0"][k],x+.66,5.5,5); m.pane(1.3,.8,["#c3282e","#2347a0"][k],x+.66,5.5,4.99,{ry:Math.PI}); }
  }
  function lamp(m) { m.cyl(.16,.1,.7,8,iron,0,0,0); m.cyl(.07,.05,4.3,8,iron,0,.6,0); let p=[0,4.9,0]; for(let k=1;k<=6;k++) { const a=k*Math.PI/6, q=[0,4.9+.55*Math.sin(a),-.5*(1-Math.cos(a))]; m.beam(p,q,.03,iron); p=q; } m.cyl(.3,.07,.24,10,iron,0,4.62,-1); m.cyl(.2,.24,.05,8,"#f6e6c2",0,4.56,-1,{glow:NIGHT}); }
  const berth=[[41039,19842],[40991,19842],[40961,19813],[40962,19796],[40944,19796],[40891,19846],[40887,19862],[40890,19877],[40917,19904],[40947,19904],[40966,19885],[40983,19885],[40988,19890],[41033,19889]];
  // Slide each corner to just inside the shoreline of the map.
  let slid=null;
  const quay=()=>slid ||= berth.map(([x,z])=>{ for(let k=0;k<30;k++) { const d=malta.distance(x,z), a=malta.distance(x+2,z)-malta.distance(x-2,z), b=malta.distance(x,z+2)-malta.distance(x,z-2), l=Math.hypot(a,b)||1; if(Math.abs(d-1.3)<.05) break; x-=a/l*(d-1.3)*.6; z-=b/l*(d-1.3)*.6; } return [x,z]; });
  function marina() {
    const edge=quay(), boats=[]; let q=0;
    for(let i=1;i<edge.length;i++) {
      const [a,b]=edge[i-1],[c,d]=edge[i],L=Math.hypot(c-a,d-b),ry=Math.atan2(-(d-b),c-a),n=Math.max(1,Math.round(L/6));
      for(let k=0;k<n;k++) {
        const u=(k+.5)/n,x=a+(c-a)*u,z=b+(d-b)*u,j=q++,W=L/n;
        W3D.put(x,z,m=>{ m.box(W+.05,3.6,1.7,"#b9ad96",0,-1.72,-.35,{trim:1}); m.box(W+.06,.16,.75,"#d2c8b2",0,1.84,-.82,{trim:3}); if(j%2) { m.cyl(.16,.13,.42,8,iron,W*.3,2,-.7); m.cyl(.13,.2,.1,8,iron,W*.3,2.4,-.7); } if(j%5===2) { m.box(.42,1.05,.34,"#e9e7e0",-W*.3,1.95,-.1); m.box(.44,.16,.36,"#2b5fa0",-W*.3,2.85,-.1); } },null,{ry,y:0});
        const spot=(v,w=0)=>{ const [p,r]=turn(w,v,ry); return [x+p,z+r]; };
        if(j%4===1) { const [X,Z]=spot(2.2); W3D.put(X,Z,lamp,null,{ry}); W3D.round(X,Z,.2,5); }
        if(j%4===3) { const [X,Z]=spot(6.6); if(malta.distance(X,Z)<10.5) { W3D.put(X,Z,m=>{ m.box(3.2,.6,1.9,"#dfcfab",0,-.12,0,{trim:3}); m.box(2.9,.04,1.6,"#5b4937",0,.47,0); for(let k=0;k<4;k++) m.blob(.5,.36,.5,k%2?"#4a6a34":"#5b7a3c",-1.1+k*.73,.72,.1*k-.15); },null,{ry}); W3D.kit("palm_a",X,Z,{s:1.7+.4*hash2(j,3),dy:.4,ry:j*1.3,solid:false}); W3D.block(X,Z,3.2,1.9,ry,1,2.6,false); } }
        if(j%8===5) { const [X,Z]=spot(1.6,1.2); W3D.put(X,Z,m=>{ m.box(.4,1.15,.34,"#c14a2b",0,0,0); m.cyl(.05,.05,.3,6,"#888",0,1.1,0); },null,{ry}); }
        if(hash2(j,91)<.16) continue;
        const l=11.5+6*hash2(j,17), [mx,mz]=spot(-3.2-l/2), [bx,bz]=spot(-3.2-l), [sx,sz]=spot(-3.4), own=[[mx,mz],[bx,bz],[sx,sz]];
        if(malta.distance(bx,bz)>-3.4 || malta.distance(mx,mz)>-3 || boats.some(([e,g])=>own.some(([r,s])=>(r-e)**2+(s-g)**2<27))) continue;
        boats.push(...own); const Y=ry+Math.PI/2;
        W3D.put(mx,mz,m=>yacht(m,true,l,j),m=>yacht(m,false,l,j),{ry:Y,y:0}); W3D.block(mx,mz,l,l*.27,Y,-2,3);
      }
    }
    W3D.put(40925,19764,m=>pool(m,true),m=>pool(m,false)); W3D.round(40925,19764,7.9,1);
    W3D.put(40937.4,19736,m=>canopy(m,true),m=>canopy(m,false)); for(const s of [-1,1]) W3D.block(40937.4+s*3.6,19738.8,.8,5.2,0);
  }
  function draw(f,m,near,base,top) {
    if(FLATS.has(f.id)) { flats(m,f,near,top); return true; }
    if(HILTON.has(f.id)) { hilton(m,f,near,top); return true; }
    if(f.id===SEAFRONT) { seafront(m,f,near,top); return true; }
    if(f.id===TOWER) return true;                    // stands in build(), larger than its outline
    if(f.id===CAFE) { cafe(m,f,near,top); return true; }
    if(POLICE.has(f.id)) { police(m,f,near,top); return true; }
    if(f.id===COLLEGE) { college(m,f,near,top); return true; }
    if(f.id===PALACE) { palace(m,f,near,top); return true; }
    if(BARRACKS.has(f.id)) { barracks(m,f,near,top); return true; }
    if(ESTATE.has(f.id)) { estate(m,f,near,top); return true; }
    if(is.westin(f)) westin(m,f,near,base,top);
    else if(is.wilga(f)) terrace(m,f,near,top,false,0);
    else if(is.stables(f)) terrace(m,f,near,top,true,5);
    else return false;
    return true;
  }

  // ---------- free-standing gates ----------
  // Main gate of the Dragonara: a triumphal arch with paired half columns,
  // banded masonry, an inscription and a stepped crown. 11 m wide.
  function mainGate(m,near) {
    const W=10.6, H=9.3, r=1.78, spring=5.1, d=3, seg=near?18:8, side=(W/2-r)/2, mid=r+side;
    for(const s of [-1,1]) {
      m.box(side*2,H+.6,d,cream,s*mid,-.6,0,{trim:3}); m.box(side*2+.24,1,d+.24,cream,s*mid,-.5,0,{trim:3});
      if(near) for(let j=0;j<13;j++) for(const z of [-1,1]) m.box(side*2-.02,.05,.03,"#a88d60",s*mid,.95+j*.6,z*(d/2+.005));
      if(near) for(let j=0;j<13;j++) m.box(.03,.05,d-.05,"#a88d60",s*(W/2+.005),.95+j*.6,0);
      m.box(side*2+.12,.2,d+.14,pale,s*mid,5,0,{trim:3});
      for(const z of [-1,1]) {                       // one engaged column, its own block of entablature above
        const u=s*3.95, Z=z*(d/2+.2);
        m.box(1.2,.7,.75,cream,u,-.2,Z,{trim:3}); m.cyl(.47,.43,.25,near?16:8,pale,u,.5,Z); m.cyl(.41,.35,5.7,near?16:8,cream,u,.75,Z); m.cyl(.36,.5,.3,near?16:8,pale,u,6.45,Z); m.box(1.1,.2,.8,pale,u,6.75,Z,{trim:3});
        m.box(1.05,1.6,.7,cream,u,6.95,Z-z*.05,{trim:3}); m.box(1.3,.28,.95,pale,u,8.5,Z,{trim:3}); m.box(1.7,.22,1.2,pale,u,8.9,Z,{trim:3});
      }
      // pedestal with a ball, and a scrap of parapet on the outer edge
      m.box(1.25,.9,1.4,cream,s*3.95,H-.1,0,{trim:3}); m.box(1,1.1,1.1,cream,s*3.95,H+.8,0,{trim:3,tx:.8,tz:.8}); m.box(1.25,.2,1.35,pale,s*3.95,H+1.85,0,{trim:3}); m.cyl(.2,.12,.22,8,pale,s*3.95,H+2.05,0); m.blob(.33,.33,.33,pale,s*3.95,H+2.55,0,{rough:0,glow:24});
      m.box(.5,.95,d-.5,cream,s*(W/2-.3),H-.05,0,{trim:3});
      // shoulder scrolls between the panel and the pedestals
      for(let j=0;j<(near?7:3);j++) { const t=j/(near?7:3); m.box(.32,.3+2*t**2.2,1.1,cream,s*(3.15-.62*t),H,0,{trim:3}); }
      m.cyl(.22,.13,.62,8,"#cbb486",s*(r+.25),-.05,d/2+.3);
    }
    const [R,G,B]=rgbOf(cream), f=m.n; m.room((seg+1)*6,seg*18);
    for(let i=0;i<=seg;i++) {
      const a=Math.PI*i/seg, x=Math.cos(a)*r, y=spring+Math.sin(a)*r;
      for(const z of [d/2,-d/2]) { m.v(x,y,z,R*.72,G*.7,B*.66,24); m.v(x,y,z,R,G,B,24); m.v(x,H,z,R,G,B,24); }
      if(i) { const p=f+(i-1)*6, q=f+i*6; m.t(p,p+3,q); m.t(q,p+3,q+3); m.t(p+1,q+1,p+2); m.t(q+1,q+2,p+2); m.t(p+4,p+5,q+4); m.t(q+4,p+5,q+5); }
    }
    for(const z of [-1,1]) {
      ring(m,0,spring,z>0?d/2-.02:-d/2-.12,r,.3,.14,pale,seg);
      if(near) for(let k=0;k<9;k++) { const a=Math.PI*(k+.5)/9, c=Math.cos(a), q=Math.sin(a); m.beam([c*(r+.3),spring+q*(r+.3),z*(d/2+.01)],[c*(r+1.25),spring+q*(r+1.25),z*(d/2+.01)],.02,"#a88d60"); }
      m.box(3.1,1.05,.05,pale,0,H+.75,z*.62,{trim:3});
      if(near) for(const [y,w] of [[1.4,.8],[1,2.6]]) for(let k=0,n=Math.round(w/.17);k<n;k++) if((k*7+n)%6) m.box(.1,.22,.02,"#4c3d2a",-w/2+w*(k+.5)/n,H+y,z*.655);
    }
    m.box(W+.3,.28,d+.4,pale,0,7,0,{trim:3}); m.box(W+.7,.26,d+.7,pale,0,8.55,0,{trim:3}); m.box(W+1,.2,d+1,pale,0,8.95,0,{trim:3});
    m.box(5,2.3,1.2,cream,0,H,0,{trim:3}); m.box(5.5,.26,1.6,pale,0,H+2.3,0,{trim:3});
    m.cyl(.055,.03,5.2,6,"#eceae3",0,H+2.5,0);
  }
  // The older baroque gate beside the entrenchment: rough stone, sloping
  // shoulders, ball finials and a carved crest, with iron leaves.
  function oldGate(m,near) {
    const r=1.75, spring=3.3, d=1.25, rough="#d6b277", seg=near?14:7;
    for(const s of [-1,1]) {
      m.box(1.35,5.9,d,rough,s*2.42,-.4,0,{trim:1}); m.box(1.5,4.3,d*.8,rough,s*3.75,-.4,0,{trim:1,tx:.45}); m.box(1.2,.25,d+.3,cream,s*2.42,5.5,0,{trim:3});
      m.box(.7,.9,.7,rough,s*2.42,5.75,0,{trim:3,tx:.6,tz:.6}); m.blob(.3,.34,.3,cream,s*2.42,6.95,0,{rough:0,glow:24});
      for(let k=0;k<(near?9:4);k++) m.box(.035,3.1+.35*Math.sin(k/9*3),.035,iron,s*(.1+(r-.2)*k/(near?9:4)),0,-.1);
      for(const y of [.25,1.5,2.9]) m.box(r-.06,.06,.05,iron,s*(r/2),y,-.1);
    }
    const [R,G,B]=rgbOf(rough), f=m.n; m.room((seg+1)*6,seg*18);
    for(let i=0;i<=seg;i++) {
      const a=Math.PI*i/seg, x=Math.cos(a)*r, y=spring+Math.sin(a)*r;
      for(const z of [d/2,-d/2]) { m.v(x,y,z,R*.7,G*.68,B*.64,24); m.v(x,y,z,R,G,B,8); m.v(x,5.5,z,R,G,B,8); }
      if(i) { const p=f+(i-1)*6, q=f+i*6; m.t(p,p+3,q); m.t(q,p+3,q+3); m.t(p+1,q+1,p+2); m.t(q+1,q+2,p+2); m.t(p+4,p+5,q+4); m.t(q+4,p+5,q+5); }
    }
    for(const z of [-1,1]) ring(m,0,spring,z>0?d/2-.02:-d/2-.1,r,.36,.12,cream,seg);
    m.box(2.6,2.1,.9,rough,0,5.4,0,{trim:1,tx:.72}); m.box(2.2,.24,1.1,cream,0,7.4,0,{trim:3}); m.box(1.7,.5,.8,rough,0,7.6,0,{trim:3,tx:.5});
    for(const z of [-1,1]) { m.box(1.3,1.35,.14,cream,0,5.75,z*.48,{trim:3}); if(near) m.blob(.36,.46,.12,cream,0,6.4,z*.55,{rough:.2,glow:24}); }
  }
  // ---------- the railing along the bay ----------
  // Blue bars bent over at the top, a red tube to lean on and white posts.
  // It follows the seaward edge of the coast road's pavement.
  // It stands on the sea side of the footway, from the coast road down
  // to the start of Triq id-Dragunara.
  const line=[[40576,19160],[40554.3,19179.4],[40536.3,19199],[40518,19219.7],[40500,19233.3],[40471.7,19251.6],[40444,19267.6],[40438.3,19274.3],[40436.1,19286],[40436.6,19293],[40438.8,19300],[40470.5,19343.8],[40508,19390]];
  // A line moved sideways: to the right of its direction of travel.
  const aside=(pts,d)=>pts.map(([x,z],i)=>{ const [a,b]=pts[Math.max(0,i-1)],[c,e]=pts[Math.min(pts.length-1,i+1)],l=Math.hypot(c-a,e-b); return [x-d*(e-b)/l,z+d*(c-a)/l]; });
  // The garden wall on the other side of the coast road: rendered cream,
  // pillars, and white rails that step with the hill.
  const coast=[[40667,19085],[40665,19093],[40659,19103],[40645,19116],[40622,19129],[40584,19147],[40571,19155],[40550,19173],[40541,19182],[40520,19206],[40504,19222],[40497,19227]], garden=aside(coast,4);
  function gardenWall(m,L,rise,near,j) {
    m.box(L+.04,2.1,.3,"#e6cf98",0,-.6,0,{trim:3}); m.box(L+.04,.12,.4,"#f0e2bd",0,1.5,0,{trim:3});
    m.box(.5,3.3,.5,"#e6cf98",-L/2,-.6,0,{trim:3}); m.box(.62,.14,.62,"#f0e2bd",-L/2,2.7,0,{trim:3}); m.box(.4,.16,.4,"#f0e2bd",-L/2,2.84,0,{tx:.2,tz:.2,trim:3});
    for(const y of [1.72,2.5]) m.box(L-.5,.05,.05,"#efece2",0,y,0); if(near) for(let k=1;k<18;k++) m.box(.03,1,.03,"#efece2",-L/2+.25+(L-.5)*k/18,1.6,0); else m.pane(L-.5,.8,"#cfc7ac",0,1.65,0);
    if(j%2===0) for(let k=0;k<4;k++) m.blob(.6,.5+.2*hash2(j,k),.55,["#4c6b32","#5d7a38","#44602f","#567235"][k],-1.2+k*.8,1.5+.6*hash2(k,j),-.75);
  }
  // ---------- the promenade along Tower Road ----------
  // Cream stone posts and kerb, bowed black panels, twin lamps and benches.
  const sea=[[41514,20230],[41522,20229.7],[41587,20261.2],[41587.4,20267.4],[41660.9,20306.4],[41683,20315],[41709.6,20323.8],[41754,20341],[41802,20357],[41849,20373],[41889.9,20390.2],[41910,20401],[41930,20423],[41947,20448],[41972,20472]];
  const walk=[[41360,20547],[41369,20531],[41380,20504],[41387,20484],[41406,20425],[41421,20369],[41440,20286]], gardens=aside(walk,-1.6);
  function posts(m,L,near,j) {
    m.box(L+.02,.6,.42,"#dccba6",0,-.25,0,{trim:3}); m.box(L+.04,.1,.52,"#eadcb9",0,.33,0,{trim:3});
    m.box(.62,1.55,.62,"#e3d3ae",-L/2,-.2,0,{trim:3}); m.box(.76,.14,.76,"#f0e4c4",-L/2,1.32,0,{trim:3}); m.box(.5,.12,.5,"#f0e4c4",-L/2,1.46,0,{tx:.5,tz:.5,trim:3});
    m.box(L-.62,.055,.055,iron,0,1.22,0); m.box(L-.62,.04,.04,iron,0,.52,0);
    if(near) for(let k=1;k<24;k++) m.box(.022,.72,.022,iron,-L/2+.31+(L-.62)*k/24,.5,.05*Math.sin(k/24*Math.PI)); else m.pane(L-.62,.6,"#8d9094",0,.52,0);
    if(j%4===1) {
      const x=-L/2; m.cyl(.17,.12,.6,8,iron,x,1.5,0); m.cyl(.085,.055,3.3,8,iron,x,2.1,0);
      for(const e of [-1,1]) { m.beam([x,5.1,0],[x+e*.62,5.5,0],.03,iron); m.cyl(.1,.05,.25,8,iron,x+e*.62,5.35,0); m.cyl(.36,.12,.26,10,iron,x+e*.62,5.1,0); m.cyl(.2,.24,.06,8,"#f6e6c2",x+e*.62,5.03,0,{glow:NIGHT}); }
    }
  }
  function bench(m) {
    for(const e of [-1,1]) { m.box(.06,.45,.5,iron,e*.8,0,0); m.box(.06,.5,.06,iron,e*.8,.42,-.26); m.box(.06,.05,.5,iron,e*.8,.62,0); }
    for(let k=0;k<4;k++) m.box(1.8,.045,.1,"#5f4431",0,.44,-.18+k*.125,{trim:2}); for(let k=0;k<3;k++) m.box(1.8,.1,.04,"#5f4431",0,.58+k*.14,-.28-k*.02,{trim:2});
  }
  function fountain(m,near) {
    m.cyl(4.7,4.6,.62,near?28:14,"#d9cdb0",0,-.1,0,{cap:false}); m.cyl(4.6,4.2,.04,near?28:14,"#ece2c8",0,.52,0,{cap:false}); m.cyl(4.2,4.2,.02,near?28:14,"#3f9fb2",0,.36,0,{glow:4});
    m.cyl(.5,.35,.5,10,"#d9cdb0",0,.1,0);
    if(near) for(let k=0;k<7;k++) { const a=k*TAU/6, r=k<6?1.7:0, h=k<6?.9:1.9; for(let i=0;i<4;i++) m.blob(.09+.03*i,.28,.09+.03*i,"#e4f3f5",Math.cos(a)*r+.05*i,.45+h*(i+.5)/4,Math.sin(a)*r,{rough:.35,glow:24}); }
    if(near) for(let k=0;k<22;k++) { const a=k*TAU/22; m.box(1.5,.04,.03,iron,Math.cos(a)*5.3,.6,Math.sin(a)*5.3,{ry:-a+Math.PI/2}); m.box(.03,.62,.03,iron,Math.cos(a)*5.3,0,Math.sin(a)*5.3); }
  }
  function railing(m,L,rise,near,j) {
    const at=(u,y,z=0)=>[u*L-L/2,y+rise*(u-.5),z];
    m.box(L,.28,.24,"#c3b9a4",0,-.12,0,{trim:3});
    m.beam(at(0,1.1),at(1,1.1),.036,"#b3292b"); m.beam(at(0,.24),at(1,.24),.018,"#1f5f94");
    if(!near) { m.beam(at(0,.66),at(1,.66),.03,"#2a6ea6"); }
    else for(let i=0;i<9;i++) { const u=(i+.5)/9; m.beam(at(u,.24),at(u,.86),.011,"#1f69a6"); m.beam(at(u,.86),at(u+.055,1.02,.05),.011,"#1f69a6"); m.beam(at(u+.055,1.02,.05),at(u+.1,.86),.011,"#1f69a6"); }
    if(j%3===0) { const p=at(0,0); m.cyl(.17,.15,1.16,near?12:6,"#eeebe2",p[0],p[1]-.1,0); m.cyl(.2,.2,.07,near?12:6,"#e0dccf",p[0],p[1]+1.02,0); if(near) m.blob(.17,.13,.17,"#eeebe2",p[0],p[1]+1.12,0,{rough:0,glow:24}); }
    if(j%9===4) { m.cyl(.2,.17,1.5,8,"#dcd9d0",0,-.1,.02); m.cyl(.09,.06,5,8,"#9ba3a6",0,1.4,.02); let p=[0,6.3,0]; for(let k=1;k<=6;k++) { const a=k*Math.PI/6, q=[0,6.3+.5*Math.sin(a),.55*(1-Math.cos(a))]; m.beam(p,q,.03,"#9ba3a6"); p=q; } m.cyl(.3,.07,.2,10,"#8a9093",0,6.1,1.1); m.cyl(.2,.24,.05,8,"#f1e5c8",0,6.05,1.1,{glow:NIGHT}); }
  }
  function build() {
    const gate=(x,z,ry,w,d,gap,fn)=>{
      W3D.put(x,z,m=>fn(m,true),m=>fn(m,false),{ry});
      for(const s of [-1,1]) { const [dx,dz]=turn(s*(gap+(w-gap)/2),0,ry); W3D.block(x+dx,z+dz,w-gap,d,ry,groundH(x,z)-1,groundH(x,z)+9); }
    };
    gate(40838,19503,Math.atan2(22,-11),5.6,2.7,2.15,mainGate);
    gate(40871.5,19577,.62,4.2,1.3,1.78,oldGate);
    let j=0;
    for(let i=1;i<line.length;i++) {
      const [a,b]=line[i-1],[c,d]=line[i],L=Math.hypot(c-a,d-b),n=Math.max(1,Math.round(L/2.05));
      for(let k=0;k<n;k++,j++) {
        const u=(k+.5)/n, x=a+(c-a)*u, z=b+(d-b)*u, ry=Math.atan2(-(d-b),c-a), h=t=>groundH(a+(c-a)*(k+t)/n,b+(d-b)*(k+t)/n), rise=h(1)-h(0), q=j;
        W3D.put(x,z,m=>railing(m,L/n,rise,true,q),m=>railing(m,L/n,rise,false,q),{ry,y:(h(0)+h(1))/2+.1});
        W3D.block(x,z,L/n,.2,ry,h(.5)-1,h(.5)+1.2,false);
        // Red and blue benches, and palms in big stone tubs, on the land side.
        const [px,pz]=turn(0,2.9,ry), X=x+px, Z=z+pz;
        if(q%8===3) { const paint=q%16===3?"#a8322e":"#2a6ea6"; W3D.put(X,Z,m=>{ for(const e of [-1,1]) { m.box(.08,.9,.08,paint,e*.85,0,-.24); m.box(.08,.46,.08,paint,e*.85,0,.24); m.box(.08,.07,.6,paint,e*.85,.6,0); } for(let k=0;k<3;k++) m.box(1.75,.05,.13,"#70513a",0,.44,-.16+k*.16,{trim:2}); for(let k=0;k<2;k++) m.box(1.75,.13,.05,"#70513a",0,.62+k*.17,-.25,{trim:2}); },null,{ry:ry+Math.PI}); W3D.block(X,Z,1.8,.5,ry,h(.5)-.5,h(.5)+.9,false); }
        if(q%16===11) { W3D.put(X,Z,m=>{ m.cyl(1.05,1.15,.85,8,"#cfc8b8",0,-.08,0); m.cyl(1.2,1.2,.12,8,"#ddd7c8",0,.72,0); m.cyl(1,1,.03,8,"#5b4a39",0,.84,0); }); W3D.kit("palm_a",X,Z,{s:.95,dy:.7,ry:q,solid:false}); W3D.round(X,Z,1.1,1.2); }
      }
    }
    for(let i=1,q=0;i<garden.length;i++) {
      const [a,b]=garden[i-1],[c,d]=garden[i],L=Math.hypot(c-a,d-b),n=Math.max(1,Math.round(L/3.6));
      for(let k=0;k<n;k++,q++) { const u=(k+.5)/n,x=a+(c-a)*u,z=b+(d-b)*u,ry=Math.atan2(-(d-b),c-a),j=q; W3D.put(x,z,m=>gardenWall(m,L/n,0,true,j),m=>gardenWall(m,L/n,0,false,j),{ry:ry+Math.PI}); W3D.block(x,z,L/n,.4,ry); }
    }
    W3D.put(41483,20219.6,m=>tower(m,true),m=>tower(m,false),{ry:-.04}); W3D.block(41483,20219.6,10.4,10.4,-.04,undefined,groundH(41483,20219.6)+10);
    W3D.put(41379,20462,m=>fountain(m,true),m=>fountain(m,false)); W3D.round(41379,20462,4.7,.9);
    marina();
    let r=0;
    for(const [pts,trees] of [[sea,4.6],[gardens,3.1]]) for(let i=1;i<pts.length;i++) {
      const [a,b]=pts[i-1],[c,d]=pts[i],L=Math.hypot(c-a,d-b),n=Math.max(1,Math.round(L/4.6)),ry=Math.atan2(-(d-b),c-a);
      for(let k=0;k<n;k++) { const u=(k+.5)/n,x=a+(c-a)*u,z=b+(d-b)*u,j=r++; if([-.45,-.15,.15,.45].some(t=>maltaStairs.near(x+(c-a)/n*t,z+(d-b)/n*t,.8))) continue; W3D.put(x,z,m=>posts(m,L/n,true,j),m=>posts(m,L/n,false,j),{ry}); W3D.block(x,z,L/n,.5,ry,groundH(x,z)-1,groundH(x,z)+1.3,false);
        if(L<8) continue;
        if(j%4===3) { const [p,q]=turn(0,1.2,ry); W3D.put(x+p,z+q,bench,null,{ry}); W3D.block(x+p,z+q,1.8,.55,ry,groundH(x,z)-.5,groundH(x,z)+.9,false); }
        if(j%2===0) { const [p,q]=turn(0,trees,ry); W3D.put(x+p,z+q,m=>streetTree(m,0,0,0,j*7+3,4.4+hash2(j,2)*1.3)); W3D.round(x+p,z+q,.3,3); }
        }
    }
    // Café terrace: yellow and cream parasols over small tables.
    for(let i=0;i<9;i++) { const x=40404+i*3.1+3, z=19276.8-(x-40400.9)*.3994+3.9; W3D.put(x,z,m=>{
      const c=i%3===1?"#f0ead8":i%3?"#e9c93c":"#ece2c4"; m.cyl(.03,.03,2.5,6,"#e8e6e0"); m.cyl(1.5,.05,.55,8,c,0,2.15,0,{cap:false}); m.cyl(1.48,1.48,.02,8,"#b9b093",0,2.13,0);
      m.cyl(.42,.42,.04,10,"#d9d4c8",0,.72,0); m.cyl(.04,.04,.72,5,"#777",0,0,0);
      for(const a of [.4,2.5,4.6]) { const X=Math.cos(a)*.85, Z=Math.sin(a)*.85; m.box(.42,.05,.42,"#efece4",X,.44,Z,{ry:-a}); m.box(.05,.45,.42,"#efece4",X*1.24,.46,Z*1.24,{ry:-a}); for(const [p,q] of [[-.17,-.17],[.17,.17],[-.17,.17],[.17,-.17]]) m.box(.03,.44,.03,"#cfcac0",X+p,0,Z+q); }
    },null,{ry:.38}); W3D.round(x,z,.5,1.1); }
    // Tall palms down the middle of Triq id-Dragunara.
    for(let i=0;i<11;i++) { const x=40706+i*9.4, z=19514.6-.045*(x-40706);
      W3D.kit("palm_a",x,z,{s:1.75+.3*hash2(i,4),ry:i*1.7,solid:false}); W3D.round(x,z,.34,6);
      W3D.put(x,z,m=>{ m.box(1.7,.17,1.7,"#a79c89",0,-.04,0,{trim:3}); m.box(1.4,.02,1.4,"#5c4a3a",0,.13,0); for(const e of [-1,1]) m.box(9.45,.2,.32,"#a9a296",0,-.08,e*1.36,{ry:.045,trim:3}); }); }
  }
  // Property walls and hedges stay away from the terraces and the gates.
  const spots=[[40420,19280,19],[41078,19306,25],[40897,19612,30],[40853,19648,30],[40838,19503,12],[40871,19577,9]];
  const beside=(pts,x,z,r)=>pts.some(([c,d],i)=>{ if(!i) return false; const [a,b]=pts[i-1], u=c-a, v=d-b, t=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v),0,1); return (x-a-t*u)**2+(z-b-t*v)**2<r*r; });
  const open=(x,z)=>basin(x,z) && malta.distance(x,z)<15 || (x-40925)**2+(z-19764)**2<26**2 || x>41340 && x<41990 && z>20200 && z<20560 && (beside(sea,x,z,11) || beside(gardens,x,z,9) || Math.hypot(x-41483,z-20222)<30) || spots.some(([a,b,r])=>(x-a)**2+(z-b)**2<r*r) || x>40425 && x<40680 && z>19075 && z<19398 && (beside(line,x,z,4.7) || beside(garden,x,z,4.7));
  // The Wilga terrace opens straight on to the pavement.
  // Bare slabs on the map where there is a planted slope behind a wall.
  const ground=f=>{ if(f.id===19529255) f.type=103; };
  function paving(g) {
    const path=(pts,w,c)=>{ g.strokeStyle=c; g.lineWidth=w; g.lineCap=g.lineJoin="round"; g.beginPath(); for(const [x,z] of pts) g.lineTo(x,z); g.stroke(); };
    g.fillStyle="#ff00ff"; g.beginPath(); for(const [x,z] of [[40400,19279],[40434,19266],[40425,19275],[40424.5,19291],[40407,19283]]) g.lineTo(x,z); g.fill();
    path([[40403,19279],[40434,19266.6]],5.5,"#ff0080");
    path(aside(line,2.3),4.7,"#ff0080"); path(aside(sea.slice(1),3.6),7.6,"#ff0080"); path(aside(gardens,2.7),5.6,"#ff0080");
    path([[41455,20236],[41512,20234]],7,"#ff0080");
    // Fan-laid grey setts on the marina quays and the hotel forecourt.
    path(aside(quay(),4.6),11.4,"#ff3080"); path([[40926,19782],[40926,19806],[40930,19810]],5,"#ff3080");
    g.fillStyle="#ff3080"; g.beginPath(); g.arc(40925,19764,20,0,TAU); g.fill();
    g.fillStyle="#ff0080"; g.beginPath(); for(const [x,z] of [[40868,19606.8],[40884,19606.9],[40928,19610.9],[40922,19622],[40872,19619]]) g.lineTo(x,z); g.fill();
    g.strokeStyle="#ff3080"; g.lineWidth=2.7; g.lineCap="butt"; g.beginPath(); g.moveTo(40699,19514.9); g.lineTo(40807,19510); g.stroke(); }
  return {roof,draw,build,open,paving,ground,level,prepare,parts:{ring,fan,opening}};
})();
