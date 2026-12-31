// The trees of Malta, grown from seeds: one sheet with pictures of leaves, fronds
// and bark, and the trunk, limbs and leaf cards of every kind, height and distance.
// malta/streets/canopy.js decides where they stand and draws them.
"use strict";
const treeForms=(()=>{
  // ---------- the sheet: 4 x 2 pictures of 512 px. Greys, coloured by the tree they hang on ----------
  const TILE=512, BROAD=0, NARROW=1, NEEDLES=2, SCALES=3, FAN=4, FROND=5, BARK=6, SMALL=7;
  const rng=mulberry32(61104);
  const grey=(tone,warm=.85)=>`rgb(${tone*255|0},${tone*250|0},${tone*255*warm|0})`;
  // One leaf: a lens with a lit half, a shaded half and a pale midrib.
  function blade(g,x,y,angle,length,width,tone,warm) {
    const dx=Math.sin(angle), dy=-Math.cos(angle), u=x+dx*length, v=y+dy*length;
    for(const side of [1,-1]) {
      g.fillStyle=grey(side>0?tone:tone*.7,warm);
      g.beginPath(); g.moveTo(x,y);
      g.quadraticCurveTo(x+dx*length*.45-dy*width*side,y+dy*length*.45+dx*width*side,u,v);
      g.fill();
    }
    if(width<8) return;
    g.strokeStyle=grey(Math.min(1,tone*1.18),warm); g.lineWidth=1.1;
    g.beginPath(); g.moveTo(x,y); g.lineTo(x+dx*length*.86,y+dy*length*.86); g.stroke();
  }
  // A branch from the foot of the picture with side twigs that fill a rounded outline. Each twig is [x, y, angle, length];
  // the ones behind come first.
  function branch(g,n) {
    const twigs=[], line=(x,y,u,v,width,sag)=>{
      g.strokeStyle="#5d4f3c"; g.lineWidth=width; g.lineCap="round";
      g.beginPath(); g.moveTo(x,y); g.quadraticCurveTo((x+u)/2+sag,(y+v)/2,u,v); g.stroke();
    };
    line(256,510,262,300,6,-10); line(262,300,244,150,3.6,12);
    for(let i=0;i<n;i++) {
      const a=i*2.4+.5*rng(), d=Math.sqrt((i+.5)/n), x=256+176*d*Math.cos(a), y=262+182*d*Math.sin(a);
      const t=clamp((430-y)/300,0,1), foot=[256+4*t,455-250*t], out=Math.atan2(x-foot[0],foot[1]+50-y);
      line(...foot,x,y,2.4,(rng()-.5)*30);
      twigs.push([x,y,out+(rng()-.5)*.7,46+34*rng(),rng()]);
    }
    return twigs.sort((p,q)=>p[4]-q[4]);
  }
  // Leaves along a branch: [length, width], how far apart, and how pale the odd underside is.
  function sprays(g,n,[long,wide],gap,pale) {
    for(const [x,y,out,length,near] of branch(g,n)) {
      const bend=(rng()-.5)*.9, steps=Math.round(length/gap);
      for(let layer=0;layer<2;layer++) for(let j=0,u=x-length*.4*Math.sin(out),v=y+length*.4*Math.cos(out);j<=steps;j++) {
        const a=out+bend*j/steps;
        for(const side of [-1,1]) {
          const turned=rng()<pale, tone=clamp((.3+.5*near)*(layer?1.1:.68)*(.7+.62*rng())*(turned?1.4:1)+.1*(j/steps),.16,1);
          blade(g,u+(rng()-.5)*7,v+(rng()-.5)*7,a+side*(.25+1.25*rng())+(rng()<.12?1.5:0),long*(.72+.56*rng()),
            wide*(.6+.6*rng()),tone,turned?.98:.7+.2*rng());
        }
        u+=gap*Math.sin(a); v-=gap*Math.cos(a);
      }
    }
  }
  const broad=g=>sprays(g,58,[19,8.5],7,.06);
  const narrow=g=>sprays(g,46,[27,4.8],7.5,.3);
  function needles(g) {
    const twigs=branch(g,50);
    g.lineCap="butt";
    for(const [x,y,out,,near] of twigs) for(let i=0;i<46;i++) {
      const a=out+(rng()-.5)*3.7, l=24+rng()*24, back=9*(rng()-.3), tone=(.3+.5*near)*(.6+.75*rng());
      const u=x-back*Math.sin(out), v=y+back*Math.cos(out);
      g.strokeStyle=grey(Math.min(1,tone),.66+.22*rng()); g.lineWidth=1.5+.9*rng();
      g.beginPath(); g.moveTo(u,v); g.quadraticCurveTo(u+l*.6*Math.sin(a),v-l*.6*Math.cos(a),u+l*Math.sin(a*1.06),
        v-l*Math.cos(a*1.06)+2); g.stroke();
    }
  }
  // Upright, scaly twigs of a cypress in the outline of a flame.
  function scales(g) {
    for(let i=0;i<230;i++) {
      const t=i/230, wide=170*Math.sin(.35+2.5*(1-t))**.8, x=256+(rng()-.5)*2*wide*(.4+.6*t), y=70+(1-t)*430;
      const a=(x-256)/330+(rng()-.5)*.5, l=52+rng()*44, tone=.4+.24*t+.34*rng();
      g.strokeStyle=grey(tone*.7,.8); g.lineWidth=7;
      g.beginPath(); g.moveTo(x,y); g.lineTo(x+l*.8*Math.sin(a),y-l*.8*Math.cos(a)); g.stroke();
      for(let j=0;j<11;j++) for(const side of [-1,1]) {
        const k=j/11, w=15*(1-.7*k);
        blade(g,x+l*k*Math.sin(a),y-l*k*Math.cos(a),a+side*.6,w,6,tone*(.75+.4*rng()),.8);
      }
    }
  }
  // A Washingtonia leaf with its stalk: pleats joined for half their length, then split, with loose threads.
  function fan(g) {
    const hx=256, hy=316, n=38;
    g.strokeStyle="#a99d6a"; g.lineWidth=13; g.beginPath(); g.moveTo(hx,510); g.lineTo(hx,hy); g.stroke();
    g.strokeStyle="#6d6237"; g.lineWidth=3; g.beginPath(); g.moveTo(hx+6,510); g.lineTo(hx+4,hy); g.stroke();
    const at=(a,r)=>[hx+r*Math.sin(a),hy-r*Math.cos(a)];
    for(let i=0;i<n;i++) {
      const k=(i*7)%n, a=(k/(n-1)-.5)*4.2, half=2.1/n, l=(238-14*Math.abs(a))*(.88+.14*rng()), tip=a+(rng()-.5)*.12;
      const fall=8*rng(), [tx,ty]=at(tip,l), tone=.62+.28*rng();
      for(const side of [1,-1]) {
        g.fillStyle=grey(side>0?tone:tone*.62,.72);
        g.beginPath(); g.moveTo(hx,hy); g.lineTo(...at(a,l*.55)); g.lineTo(tx,ty+fall);
        g.lineTo(...at(a+side*half*1.02,l*.55)); g.fill();
      }
      if(i%3===0) {
        const [u,v]=at(a+half,l*.6);
        g.strokeStyle="#cfc7a2"; g.lineWidth=1.2; g.beginPath(); g.moveTo(u,v);
        g.quadraticCurveTo(u+9*rng(),v+16,u-8+18*rng(),v+30); g.stroke();
      }
    }
  }
  function fronds(g) {
    // Left: a date palm frond. Right: the straw of dead leaves that hangs under a crown.
    for(let j=0;j<74;j++) for(const side of [-1,1]) {
      const t=j/74, l=124*Math.min(1,.3+3*t)*(1-.72*t**3)*(.9+.14*rng());
      blade(g,128,486-t*462,side*(1.12-.62*t+(rng()-.5)*.2),l,7.5,.52+.42*rng(),.74);
    }
    g.fillStyle="#b3a56f"; g.beginPath(); g.moveTo(122,510); g.lineTo(134,510); g.lineTo(129.5,18); g.lineTo(126.5,18); g.fill();
    for(let i=0;i<130;i++) {
      const x=264+240*rng(), top=i<40?2:120*rng(), l=230+rng()*160;
      blade(g,x,top,Math.PI+(rng()-.5)*.24,Math.min(l,498-top),10+rng()*8,.3+.6*rng()*(.5+.5*i/130),.72);
    }
  }
  // Three trunks side by side, each closed round its stem and along it.
  function barks(g) {
    const w=TILE/3, strip=(k,paint)=>{
      g.save(); g.beginPath(); g.rect(k*w,0,w,TILE); g.clip();
      for(const dx of [-w,0,w]) for(const dy of [-TILE,0,TILE]) { g.save(); g.translate(k*w+dx,dy); paint(mulberry32(77+k));
        g.restore(); }
      g.restore();
    };
    g.fillStyle="#7e766c"; g.fillRect(0,0,TILE,TILE);
    // Long plates between dark, wandering cracks.
    strip(0,r=>{ for(let i=0;i<900;i++) {
      const dark=i%3, x=r()*w, y=r()*TILE, l=8+r()*r()*70, wide=r();
      g.strokeStyle=dark?`rgba(34,27,22,${.16+.42*r()})`:`rgba(206,196,180,${.08+.3*r()})`; g.lineWidth=.7+wide*wide*(dark?3.4:5);
      g.beginPath(); g.moveTo(x,y); g.bezierCurveTo(x+(r()-.5)*13,y+l*.3,x+(r()-.5)*13,y+l*.7,x+(r()-.5)*8,y+l); g.stroke();
    } });
    // Cut leaf bases in rising rows.
    strip(1,r=>{ for(let j=0;j<8;j++) for(let i=0;i<4;i++) {
      const x=(i+.5*(j%2))*w/4, y=TILE-j*64, tone=.42+.3*r();
      g.fillStyle="#2b221b"; g.beginPath(); g.moveTo(x,y+8); g.lineTo(x+w/8+1,y-34); g.lineTo(x,y-74);
      g.lineTo(x-w/8-1,y-34); g.fill();
      g.fillStyle=grey(tone,.8); g.beginPath(); g.moveTo(x,y-2); g.lineTo(x+w/8-3,y-36); g.lineTo(x,y-58);
      g.lineTo(x-w/8+3,y-36); g.fill();
      g.fillStyle=grey(tone*1.35,.82); g.beginPath(); g.moveTo(x+w/8-3,y-36); g.lineTo(x,y-58); g.lineTo(x-w/8+3,y-36);
      g.lineTo(x,y-46); g.fill();
    } });
    // Close rings with fine upright cracks.
    strip(2,r=>{
      for(let y=0;y<TILE;y+=16) { g.fillStyle=`rgba(40,33,28,${.3+.3*r()})`; g.fillRect(0,y+r()*4,w,3);
        g.fillStyle=`rgba(196,186,172,${.12+.2*r()})`; g.fillRect(0,y+6,w,6); }
      for(let i=0;i<130;i++) { g.fillStyle=`rgba(36,30,26,${.2+.3*r()})`; g.fillRect(r()*w,r()*TILE,1.5+r()*1.5,14+r()*46); }
    });
  }
  // Quarter pictures: a head of blossom, a tuft of grass (engine/surfaces.js uses these two as well) and a strip of lawn.
  function small(g) {
    const flower=(x,y,r,tone)=>{
      for(let k=0;k<5;k++) {
        const a=k*TAU/5+x; g.fillStyle=grey(tone*(.82+.18*(k%2)),.98);
        g.beginPath(); g.ellipse(x+r*.55*Math.cos(a),y+r*.55*Math.sin(a),r*.58,r*.4,a,0,TAU); g.fill();
      }
      g.fillStyle=grey(tone*.62,.6); g.beginPath(); g.arc(x,y,r*.2,0,TAU); g.fill();
    };
    for(let i=0;i<46;i++) { const a=i*2.4, d=96*Math.sqrt(i/46);
      flower(128+d*Math.cos(a)+14*rng(),126+d*Math.sin(a)+14*rng(),15+rng()*7,.7+.3*rng()); }
    for(let i=0;i<46;i++) {
      const lean=(rng()-.5)*1.5, l=(130+rng()*110)*(1-.2*Math.abs(lean)), x=128+(rng()-.5)*70, tone=.5+.5*rng();
      const u=x+l*.8*Math.sin(lean), v=506-l*Math.cos(lean*.6);
      g.fillStyle=grey(tone,.78); g.beginPath(); g.moveTo(x-3.2,508); g.quadraticCurveTo(x-3+l*.2*lean,508-l*.6,u,v);
      g.quadraticCurveTo(x+3.4+l*.2*lean,508-l*.6,x+3.2,508); g.fill();
    }
    // A strip of lawn, squeezed: on the ground it is six times as wide as high.
    for(let i=0;i<120;i++) {
      const x=262+244*(i*.618%1), l=(60+rng()*180)*(1-((x-384)/128)**2)+12, u=x+(rng()-.5)*15;
      g.fillStyle=grey(.45+.5*rng(),.7);
      g.beginPath(); g.moveTo(x-2,508); g.quadraticCurveTo(x-1.6,508-l*.6,u,508-l);
      g.quadraticCurveTo(x+2,508-l*.6,x+2,508); g.fill();
    }
  }
  let sheet;
  function picture() {
    if(sheet) return sheet;
    const canvas=document.createElement("canvas"), k=LOW?.5:1, g=canvas.getContext("2d");
    canvas.width=4*TILE*k; canvas.height=2*TILE*k;
    [broad,narrow,needles,scales,fan,fronds,barks,small].forEach((paint,i)=>{
      g.setTransform(k,0,0,k,i%4*TILE*k,(i>>2)*TILE*k);
      g.save(); g.beginPath(); g.rect(2,2,TILE-4,TILE-4); g.clip(); paint(g); g.restore();
    });
    sheet=new THREE.CanvasTexture(canvas);
    sheet.anisotropy=LOW?2:4;
    // Without this the empty parts count as black in the small mip levels and every crown gets a dark rim.
    sheet.premultiplyAlpha=true;
    return sheet;
  }

  // ---------- growing: a form is a small mesh around (0,0,0) with normals of the whole crown ----------
  // Every vertex has a place on the sheet, a colour (stored as its root), how much it flutters and how much it leans.
  const pos=[], leaf=[], tint=[], uv=[], index=[];
  const lean=y=>255*Math.min(1,Math.max(0,y)/14)**1.4;
  function vertex(x,y,z,n,flutter,rgb,tone,u,v) {
    const l=127/Math.max(1e-4,Math.hypot(...n));
    pos.push(x,y,z); leaf.push(n[0]*l,n[1]*l,n[2]*l,flutter*127);
    for(const c of rgb) tint.push(255*Math.sqrt(clamp(c*tone,0,1)));
    tint.push(lean(y)); uv.push(u*65535,v*65535);
    return pos.length/3-1;
  }
  const place=(tile,a,b)=>[(tile%4+a)/4,1-((tile>>2)+1-b)/2];
  // A round, tapering limb through [x, y, z, radius] points. bark: 0 cracked, 1 leaf bases, 2 rings.
  // At a bend both parts share one ring, so that the light runs on without a step.
  function limb(points,sides,rgb,bark=0) {
    const rings=points.map((_,j)=>{
      const a=points[Math.max(0,j-1)], b=points[Math.min(points.length-1,j+1)], l=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])||1;
      const d=[0,1,2].map(k=>(b[k]-a[k])/l), m=Math.hypot(d[0],d[2]);
      // Two directions across the limb; the first is level.
      const p=m<.25?[1,0,0]:[-d[2]/m,0,d[0]/m];
      return [p,[d[1]*p[2],d[2]*p[0]-d[0]*p[2],-d[1]*p[0]]];
    });
    for(let j=1;j<points.length;j++) {
      const a=points[j-1], b=points[j], first=pos.length/3;
      const run=clamp(Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])/(bark?1.1:1.5),.15,1);
      for(let i=0;i<=sides;i++) for(const [e,v,[p,q]] of [[a,0,rings[j-1]],[b,run,rings[j]]]) {
        const t=i*TAU/sides, c=Math.cos(t), f=Math.sin(t), n=[c*p[0]+f*q[0],c*p[1]+f*q[1],c*p[2]+f*q[2]];
        const [U,V]=place(BARK,(bark+.03+.94*i/sides)/3,.01+.98*v);
        vertex(e[0]+n[0]*e[3],e[1]+n[1]*e[3],e[2]+n[2]*e[3],n,0,rgb,e[1]<.15?.7:1,U,V);
      }
      for(let i=0;i<sides;i++) { const k=first+2*i; index.push(k,k+1,k+2,k+2,k+1,k+3); }
    }
  }
  // A flat card of leaves round `c`: `up` runs from its foot to its tip, `side` across, both half as long as the card.
  function card(c,up,side,tile,normal,rgb,tone,flutter,[a0,a1]=[0,1],[b0,b1]=[0,1]) {
    const first=pos.length/3;
    for(const j of [-1,1]) for(const i of [-1,1]) {
      const p=[0,1,2].map(k=>c[k]+up[k]*j+side[k]*i), [u,v]=place(tile,i<0?a0:a1,j<0?b0:b1);
      vertex(...p,normal(p),flutter*(j>0?1:.45),rgb,tone,u,v);
    }
    index.push(first,first+1,first+2,first+2,first+1,first+3);
  }
  // A card that lies against a round surface with outward direction n, tipped up by `lift`.
  function facing(n,turn,lift,length,width) {
    const h=Math.hypot(n[0],n[2]), u=h<.05?[1,0,0]:[-n[2]/h,0,n[0]/h];
    const w=[-u[2]*n[1],u[2]*n[0]-u[0]*n[2],u[0]*n[1]], c=Math.cos(turn), s=Math.sin(turn), f=Math.cos(lift), e=Math.sin(lift);
    const mix=(a,b,k)=>[0,1,2].map(i=>(u[i]*a+w[i]*b)*k);
    const up=mix(-s,c,f), side=mix(c,s,width/2);
    return [up.map((v,i)=>(v+n[i]*e)*length/2),side];
  }

  // Part of the height that is crown radius and free trunk, trunk radius, picture, colour of leaves and wood, and habit:
  // how flat the lumps of leaves are, how full they are and how large the cards.
  const kinds={
    holm:{spread:.45,free:.4,girth:.03,tile:BROAD,leaves:[.155,.185,.085],wood:[.3,.26,.2],flat:.8,full:1,size:1},
    ficus:{spread:.5,free:.38,girth:.04,tile:BROAD,leaves:[.125,.19,.072],wood:[.5,.47,.41],flat:.8,full:1.15,size:1},
    carob:{spread:.62,free:.24,girth:.05,tile:BROAD,leaves:[.155,.19,.08],wood:[.36,.31,.25],flat:.85,full:1,size:1.05,low:true},
    olive:{spread:.52,free:.27,girth:.055,tile:NARROW,leaves:[.27,.3,.19],wood:[.42,.39,.33],flat:.9,full:.9,size:1.05,low:true},
    oleander:{spread:.5,free:.16,girth:.018,tile:NARROW,leaves:[.16,.22,.085],wood:[.38,.35,.27],flat:1,full:1,size:1,
      low:true,bloom:true},
    pine:{spread:.4,free:.5,girth:.026,tile:NEEDLES,leaves:[.175,.23,.08],wood:[.42,.33,.26],flat:.5,full:.95,size:1.1,wild:.5},
  };
  // Cards per lump, their size and the sides of trunk and limbs: beside Emma, across the street, far off.
  const DETAIL=LOW?[[9,1.12,6,4],[4,1.65,4,3],[2,2.2,3,0]]:[[17,.92,8,5],[10,1.18,5,3],[4,1.8,4,0]];

  function broadleaf(k,H,tier,r) {
    const [count,grow,round,thin]=DETAIL[tier], R=H*k.spread;
    const foot=k.low?H*k.free:Math.max(H*k.free,Math.min(2.25,H*.46)), cy=(foot+H)/2, ry=(H-foot)/2, twist=r()*TAU;
    const n=clamp(Math.round(6+R*2.4),8,LOW?12:17), q=R*1.12/Math.cbrt(n)*.95, shift=(r()-.5)*(k.wild?.3:.12)*H*.5;
    const crown=p=>[(p[0]-shift)/R*.55,(p[1]-cy)/ry*.55,p[2]/R*.55], heads=[];
    for(let i=0;i<n;i++) {
      const ny=1-1.62*(i+.5)/n, l=Math.sqrt(Math.max(.12,1-ny*ny)), a=i*2.4+twist, w=(k.wild||.26)*(r()-.5);
      const reach=(R-q*.55)*l*(1+w);
      heads.push([shift+Math.cos(a)*reach,cy+ny*(ry-q*k.flat*.6)*(1+w*.4),Math.sin(a)*reach,q*(.86+.3*r()),.88+.26*r()]);
    }
    const g=k.girth*H+.035, fork=[shift*.45+(r()-.5)*.1*H*.3,foot*(k.wild?1.05:.84),(r()-.5)*.05*H];
    if(tier>1) limb([[0,-.2,0,g*1.2],[shift*.8,cy,0,g*.5]],round,k.wood);
    else {
      limb([[0,-.25,0,g*1.75],[0,.18,0,g*1.18],[fork[0]*.35-.04*foot,foot*.45,fork[2]*.2,g],[...fork,g*.82]],round,k.wood);
      if(thin) branches(heads,fork,g,thin,tier,k.wood,r);
    }
    // One more lump in the middle closes the crown.
    heads.push([shift,cy,0,Math.min(ry,R)*.62,.62]);
    for(const [x,y,z,s,shade] of heads) {
      const m=Math.max(2,Math.round(count*k.full*(tier?1:clamp(s/.9,.75,1.35)))), a0=r()*TAU;
      for(let j=0;j<m;j++) {
        const ny=1-1.5*(j+.5)/m, l=Math.sqrt(1-ny*ny), a=a0+j*2.4, d=[Math.cos(a)*l,ny,Math.sin(a)*l];
        const size=clamp(s*grow*k.size,.42,tier?3.4:1.5)*(.85+.32*r()), far=s*(j%6===5?.95:.6),
          p=[x+d[0]*far,y+d[1]*far*k.flat,z+d[2]*far];
        const [up,side]=facing(d,r()*TAU,.25+.75*r(),size,size*(.86+.24*r()));
        const deep=Math.min(1,Math.hypot((p[0]-shift)/R,(p[1]-cy)/ry,p[2]/R)),
          light=(.56+.44*deep*deep)*(.86+.14*ny)*shade*(.86+.28*r());
        const flower=k.bloom && ny>.1 && j%3===0;
        card(p,up,side,flower?SMALL:k.tile,v=>{ const c=crown(v); return [c[0]+d[0]*.45,c[1]+d[1]*.45+.12,c[2]+d[2]*.45]; },
          flower?[.75,.24,.33]:k.leaves,light,.55,flower?[0,.5]:undefined,flower?[.5,1]:undefined);
      }
    }
    return {lumps:heads.map(([x,y,z,s])=>[x,y,z,s*1.15+.25])};      // as far as the tips of the leaves reach
  }
  // Main limbs rise from the fork to the lowest lumps; the others leave a main limb on their side of the crown.
  function branches(heads,fork,g,sides,tier,wood,r) {
    const main=heads.slice(-5), joints=[];
    for(const h of main) {
      const k=.44+.16*r(), joint=[lerp(fork[0],h[0],k),lerp(fork[1],h[1],k*.8)+.04*g,lerp(fork[2],h[2],k),g*.4];
      joints.push(joint);
      limb([[...fork,g*.6],joint,[h[0],h[1],h[2],g*.09]],sides,wood);
    }
    for(const h of tier?[]:heads.slice(0,-5)) {
      let from=joints[0];
      for(const j of joints) if((j[0]-h[0])**2+(j[2]-h[2])**2<(from[0]-h[0])**2+(from[2]-h[2])**2) from=j;
      const mid=[lerp(from[0],h[0],.45),lerp(from[1],h[1],.6),lerp(from[2],h[2],.45),g*.2];
      limb([[from[0],from[1],from[2],g*.36],mid,[h[0],h[1],h[2],g*.06]],4,wood);
    }
  }
  // An Italian cypress: upright sprays against a dark, narrow core.
  function cypress(H,tier,r) {
    const R=clamp(H*.105,.4,1.15), foot=H*.07, rows=Math.max(3,Math.round(H/(LOW?[1.1,1.9,3.2]:[.72,1.3,2.6])[tier])),
      round=[7,5,3][tier];
    const wide=t=>R*Math.sin(.42+2.55*t)**.7*(1-.35*t), leaves=[.085,.12,.045];
    limb([[0,-.2,0,H*.018+.05],[0,foot+.3,0,H*.015+.03]],[7,5,3][tier],[.3,.25,.2]);
    limb([[0,foot,0,R*.35],[0,H*.35,0,R*.66],[0,H*.93,0,.04]],[8,6,4][tier],[.05,.07,.028]);
    for(let i=0;i<rows;i++) for(let j=0;j<round;j++) {
      const t=(i+.5*(j%2)+.3*r())/rows, a=j*TAU/round+i*1.1, w=wide(t), d=[Math.cos(a),.22,Math.sin(a)],
        long=(H-foot)/rows*(1.5+.4*r());
      const y=foot+(H-foot)*(t*.94+.02), size=w*[1.35,1.75,2.3][tier], c=[d[0]*w*.62,y,d[2]*w*.62];
      const up=[-d[0]*.08*long+(r()-.5)*.12,long*.56,-d[2]*.08*long+(r()-.5)*.12], side=[-d[2]*size*.5,0,d[0]*size*.5];
      card(c,up,side,SCALES,()=>[d[0],.32,d[2]],leaves,(.72+.4*r())*(.8+.25*t),.25,[.16,.84]);
    }
    return {lumps:[.25,.5,.75].map(t=>[0,H*t,0,wide(t)])};
  }
  // A leaf that leaves the head of a palm at height y, `lift` above level, and bows under its weight.
  // Three rows of vertices give it a keel, so it is never seen as a line.
  function bough(y,a,length,lift,sag,half,keel,steps,tile,[a0,a1],rgb,tone,from=0) {
    const c=Math.cos(a), s=Math.sin(a), first=pos.length/3;
    for(let j=0;j<=steps;j++) {
      const t=j/steps, out=length*t*Math.cos(lift), up=length*(t*Math.sin(lift)-sag*t*t), w=half*(j===0?.55:j===steps?.8:1);
      for(const i of [-1,0,1]) {
        const x=c*out-s*w*i, z=s*out+c*w*i, h=y+up+(i?keel*w*(1-.3*t):0), [u,v]=place(tile,lerp(a0,a1,.5+.5*i),lerp(from,1,t));
        vertex(x,h,z,[c*.5-s*i*.45,.75,s*.5+c*i*.45],t*t*.9+.05,rgb,tone*(.62+.38*t),u,v);
      }
      if(j) for(const i of [0,1]) { const p=first+j*3+i, q=p-3; index.push(q,q+1,p,p,q+1,p+1); }
    }
  }
  function datePalm(H,tier,r) {
    const g=.23+.012*H, bend=(r()-.5)*.3, n=(LOW?[24,15,9]:[38,22,12])[tier], length=2.7+.09*H, steps=[5,3,2][tier],
      wood=[.34,.27,.2];
    const at=(t,k)=>[bend*t*t,H*t,0,g*k], rise=tier?[0,1]:[0,.2,.4,.6,.8,1];
    limb([[0,-.25,0,g*1.5],at(.06,1.12)],tier?6:9,wood,1);
    limb(rise.map(t=>at(.06+.86*t,1.08-.12*t)),tier?6:9,wood,1);
    limb([at(.92,.96),at(.97,1.4),at(1.03,.9)],tier?6:9,[.4,.31,.2],1);
    const m=pos.length;
    for(let i=0;i<n;i++) {
      const k=(i+.5)/n, dry=k<.1;             // old leaves hang low, young ones stand up
      bough(H,i*2.4,length*(.82+.3*r())*(1-.28*k*k),lerp(-.42,1.32,k**.85),lerp(.34,.42,k)+.12*r(),length*.15,.42-.5*(1-k),
        steps,FROND,[0,.5],
        dry?[.42,.3,.14]:[.23,.28,.115],.8+.4*r(),.03);
    }
    for(let i=m;i<pos.length;i+=3) pos[i]+=bend;
    return {lumps:[[bend,H,0,2.1]]};
  }
  function fanPalm(H,tier,r) {
    const g=.15+.011*H, bend=(r()-.5)*.6, n=(LOW?[18,12,8]:[30,18,10])[tier], skirt=Math.min(2.1,H*.28), wood=[.42,.38,.33];
    const rise=tier?[0,1]:[0,.17,.33,.5,.67,.83,1];
    limb([[0,-.25,0,g*2],[bend*.01,H*.07,0,g*1.25]],tier?5:9,wood,2);
    limb(rise.map(t=>{ const h=.07+.9*t; return [bend*h*h,H*h,0,g*(1.25-.35*t)]; }),tier?5:9,wood,2);
    const m=pos.length, round=(LOW?[7,5,4]:[10,7,5])[tier], rings=tier?1:3;
    for(let j=0;j<rings;j++) for(let i=0;i<round;i++) {
      const a=(i+.5*j)*TAU/round, c=Math.cos(a), s=Math.sin(a), long=skirt*(tier?1:.62), top=H-.1-j*skirt*.22,
        w=(tier?.72:.5)*(.9+.3*r()), out=.3+.05*j;
      card([c*(out+.1),top-long/2,s*(out+.1)],[-c*.16,long/2,-s*.16],[-s*w*.62,0,c*w*.62],FROND,()=>[c,.25,s],[.4,.29,.17],
        (.75+.4*r())*(1-.12*j),.12,[.5+.02,.98],[.02,1]);
    }
    for(let i=0;i<n;i++) {
      const k=(i+.5)/n, dry=k<.14;
      bough(H,i*2.4,2.2*(.88+.24*r()),lerp(-.8,1.36,k**.8),lerp(.1,.2,k)+.1*r(),.98,-.34,tier?2:3,FAN,[0,1],
        dry?[.45,.36,.15]:[.2,.29,.1],.8+.36*r());
    }
    for(let i=m;i<pos.length;i+=3) pos[i]+=bend;
    return {lumps:[[bend,H-.2,0,1.9]]};
  }

  // ---------- the store ----------
  const SIZES=[1.8,2.5,3.4,4.4,5.6,7,8.8,11,14,18], VARIANTS=LOW?2:3, forms=new Map();
  function sizeOf(h) {
    let best=0;
    for(let i=1;i<SIZES.length;i++) if(Math.abs(Math.log(SIZES[i]/h))<Math.abs(Math.log(SIZES[best]/h))) best=i;
    return best;
  }
  // The form nearest to a height. `scale` stretches it to fit exactly.
  function form(kind,h,tier,seed) {
    const size=sizeOf(h), variant=Math.floor(hash2(seed,41)*VARIANTS), id=`${kind} ${size} ${tier} ${variant}`;
    let made=forms.get(id);
    if(!made) {
      for(const list of [pos,leaf,tint,uv,index]) list.length=0;
      const H=SIZES[size], r=mulberry32(size*97+variant*13+7);
      const grown={spire:cypress,date:datePalm,fan:fanPalm}[kind];
      const shape=grown?grown(H,tier,r):broadleaf(kinds[kind],H,tier,r);
      forms.set(id,made={...shape,H,pos:new Float32Array(pos),leaf:new Int8Array(leaf),tint:new Uint8Array(tint),
        uv:new Uint16Array(uv),index:new Uint16Array(index)});
    }
    return made;
  }
  return {picture,form,place,BROAD,NEEDLES,SMALL};
})();
