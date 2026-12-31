// Three wild coasts on their measured ground: the cliffs at Dingli, the Blue Grotto and St Peter's Pool.
// The heights, the lines of the cliffs and the plan of the cave come from sights/coast-ground.js.
const wildCoast=(()=>{
  const {surface,cave,hole,cliffs}=coastGround;
  const put=(x,z,model,far=m=>model(m,false),o={})=>W3D.put(x,z,m=>model(m,true),far,o);
  const mix=(a,b,k)=>[lerp(a[0],b[0],k),lerp(a[1],b[1],k),lerp(a[2],b[2],k)];

  // ---------- bedded rock on the measured lines ----------
  function columns({x,z,lines}){
    return lines.map(l=>{
      const cols=[];
      for(let i=0;i<l.length;i+=9){
        const a=l[i+2]*Math.PI/180;
        cols.push({x:x+l[i]/10,z:z+l[i+1]/10,nx:Math.sin(a),nz:Math.cos(a),top:l[i+3]/10,bottom:l[i+4]/10,run:l[i+5]/10,inland:[l[i+6],l[i+7],l[i+8]].map(h=>(l[i+3]+h)/10)});
      }
      return cols;
    });
  }
  function rock(name,style){
    for(const cols of columns(cliffs[name])){
      const own=typeof style==="function"?style(cols):style;
      for(let i=0;i+1<cols.length;i+=6){
        const part=cols.slice(i,i+8),{x,z}=part[part.length>>1],y=Math.min(...part.map(c=>c.bottom));
        const local=part.map(c=>({...c,x:c.x-x,z:c.z-z,wx:c.x,wz:c.z,wy:y,top:c.top-y+.05,bottom:c.bottom-y-(c.bottom<1?2:1)}));
        // From nearby a column stands between every two of the survey, for a rougher outline.
        const fine=local.flatMap((c,k)=>{
          const d=local[k+1];
          if(!d)return [c];
          const half={};
          for(const e in c)if(e!=="inland")half[e]=(c[e]+d[e])/2;
          return [c,half];
        });
        put(x,z,(m,near)=>{
          maltaStone.face(m,near,near?fine:local,own);
          brink(m,near,part,x,y,z,own.turf||0);
          // Caper and samphire hang from the ledges.
          for(let k=0;k<(own.herbs||0)*(near?1:.5);k++){
            const s=i*7+k,c=local[Math.floor(hash2(s,3)*local.length)],t=.06+.8*hash2(s,4)**1.4,h=c.top-(c.top-c.bottom)*t,o=c.run*t+own.out*.9,w=.7+hash2(s,5)*1.3;
            if(h>3)m.blob(w,w*.9,w*.7,["#6b7146","#59653b","#7d7c4c"][k%3],c.x+c.nx*o,h,c.z+c.nz*o,{rough:.45});
          }
        },undefined,{y});
      }
      // The lip carries a walker to the very edge, over the ground that falls away behind the drawn rock.
      for(let i=1;i<cols.length;i++){
        const p=cols[i-1],q=cols[i],ry=Math.atan2(p.nx+q.nx,p.nz+q.nz),h=[(p.top+q.top)/2,...[0,1,2].map(k=>(p.inland[k]+q.inland[k])/2)];
        for(let k=0;k<3;k++){
          // Behind a hollow lip the columns fan out, so every length is as wide as they stand apart there.
          const d=3*k+1.35,a=p.x-p.nx*d,b=p.z-p.nz*d,u=q.x-q.nx*d,v=q.z-q.nz*d;
          W3D.ramp((a+u)/2,(b+v)/2,Math.hypot(u-a,v-b)+1,3.6,ry,(h[k]+h[k+1])/2+.05,0,(h[k]-h[k+1])/3);
        }
      }
    }
  }
  // The top of the rock behind the lip, bare at the edge and overgrown further in, where it dips under the ground.
  function brink(m,near,cols,x0,y0,z0,turf){
    const rows=near?6:3,start=m.n;
    m.room(cols.length*(rows+1),cols.length*rows*6);
    for(const c of cols)for(let j=0;j<=rows;j++){
      const d=9*j/rows,k=Math.min(2,Math.floor(d/3)),h=[c.top,...c.inland],x=c.x-c.nx*d,z=c.z-c.nz*d;
      const y=lerp(h[k],h[k+1],d/3-k)+.09-(j===rows?.3:0)+(j&&j<rows?.12*noise(x*.5,z*.5):0);
      const green=smooth(1.5,7,d+4*noise(x*.23,z*.23))*(.35+turf),e=.92+.12*noise(x*.7,z*.7);
      m.v(x-x0,y-y0,z-z0,...mix([214,200,168],[128,120,82],green).map(v=>v*e),29);
    }
    for(let i=0;i+1<cols.length;i++)for(let j=0;j<rows;j++){
      const a=start+i*(rows+1)+j,b=a+rows+1;
      m.t(a,b,b+1);m.t(a,b+1,a+1);
    }
  }
  // The ground, or the drawn lip of a cliff above it.
  const floor=(x,z)=>floorAt(x,z,999);
  const steep=(x,z)=>Math.hypot(floor(x+1.5,z)-floor(x-1.5,z),floor(x,z+1.5)-floor(x,z-1.5))/3;
  // Low bushes, tufts and loose stones over a stretch of ground. `free` keeps paths and rock clear.
  function garrigue(x,z,rx,rz,count,seed,free,{green=["#66703f","#7c7f4c","#55643a"],stone="#cdbb93",rocks=.35,big=1}={}){
    for(let i=0;i<count;i++){
      const u=x+(hash2(i,seed)*2-1)*rx,v=z+(hash2(i,seed+1)*2-1)*rz,y=floor(u,v),size=(.45+hash2(i,seed+2)**2*1.1)*big;
      if(y<1.2||!free(u,v,size)||steep(u,v)>.95)continue;
      const stony=hash2(i,seed+3)<rocks;
      put(u,v,(m,near)=>{
        if(stony)maltaStone.megalith(m,near,0,-.35*size,0,size*1.9,.95*size,size*1.4,i,i+seed,stone,{laid:true,fine:0,tag:29});
        else{
          const col=green[i%3];
          m.blob(size*.95,size*.55,size*.85,col,0,size*.2,0,{rough:.42});
          if(near){
            m.blob(size*.6,size*.42,size*.55,green[(i+1)%3],size*.7,size*.12,size*.3,{rough:.42});
            for(let k=0;k<3;k++)m.tuft((hash2(i,k)-.5)*size*2.2,0,(hash2(k,i)-.5)*size*2,.4+.3*hash2(i,k+4),"#7f7a45","#b8ae6a");
          }
        }
      },size<.7?null:undefined,{y});
    }
  }
  // A dry wall of field stones along a line of points.
  function dryWall(points,h=.9,seed=1){
    for(let i=1;i<points.length;i++){
      const [a,b]=points[i-1],[c,d]=points[i],l=Math.hypot(c-a,d-b),n=Math.max(1,Math.round(l/2.6)),ry=-Math.atan2(d-b,c-a);
      for(let k=0;k<n;k++){
        const t=(k+.5)/n,x=lerp(a,c,t),z=lerp(b,d,t),y=floor(x,z),w=l/n;
        const rise=floor(lerp(a,c,(k+1)/n),lerp(b,d,(k+1)/n))-floor(lerp(a,c,k/n),lerp(b,d,k/n));
        W3D.mass(x,z,w,.6,ry,y-1,y+h);
        put(x,z,(m,near)=>{
          if(!near){m.box(w+.06,h+.7,.52,"#c3ac80",0,-.7,0,{tz:.8,trim:1});return;}
          for(let r=0;r<3;r++)for(let j=0;j<4;j++){
            const s=seed*97+i*31+k*13+r*5+j,u=(j+.5)/4-.5+(r%2?.06:-.05);
            maltaStone.slab(m,false,u*w,(r-1)*h/3.1+rise*u-.02,0,w*.29,h/2.5,.52-r*.06,.16*(hash2(s,3)-.5),s,["#dccba6","#cdb98f","#e6d7b4"][s%3],29);
          }
          m.box(w,h*.8,.3,"#a8946e",0,-h*.35,0);
        },undefined,{y,ry});
      }
    }
  }

  // ---------- the arch of the Blue Grotto ----------
  const along=(path,t)=>{
    const k=Math.min(path.length-2,Math.floor(t*(path.length-1))),f=t*(path.length-1)-k;
    return [lerp(path[k][0],path[k+1][0],f),lerp(path[k][1],path[k+1][1],f)];
  };
  // Height of the roof. Near the two openings it runs level to the rim, because a point of the survey may lie past it.
  const lidAt=(x,z)=>{
    let y=surface(x,z);
    for(const [a,b] of [[0,2],[0,4],[-2,2],[-2,-1],[-3,-3],[0,-2]])if(edge(x+a,z+b)<1)y=Math.max(y,surface(x+a,z+b)-.35*Math.hypot(a,b));
    return y;
  };
  // Height of the vault. `a` runs from the west wall to the leg, `b` from the inlet to the way out.
  function vault(a,b){
    const [p,q]=along(cave.west,lerp(.18,.93,b)),[r,s]=along(cave.east,lerp(.2,.92,b));
    // The opening is broad and round at the crown, which stands close to the west wall.
    const t=Math.PI*(1-a),c=Math.cos(t),u=.5+.5*Math.sign(c)*Math.abs(c)**.8-.1*Math.sin(t)**2;
    const x=lerp(p,r,u),z=lerp(q,s,u),high=lerp(37,19,smooth(.25,1,b));
    const lid=lidAt(x,z);
    return [x,Math.min(-2.5+(high+2.5)*Math.sin(t)**.62,Math.max(-2.5,lid-(3.6+2.2*smooth(.3,.9,b)))),z];
  }
  function arch(m,near){
    const X=37645,Z=30965,N=near?40:26,D=near?18:10;
    const pale=rgbOf("#d9c8a0"),gold=rgbOf("#cfa36b"),dim=rgbOf("#a98c62"),wet=rgbOf("#5d4c3f"),green=rgbOf("#7d8058");
    const paint=(x,y,z,c)=>{
      const w=1-smooth(.1,1.5,y+noise(x*.3,z*.3)*.5);
      return m.v(x-X,y,z-Z,...mix(c,wet,w),29);
    };
    const rough=(x,y,z)=>1.1*noise(x*.13+z*.09,y*.14)+.55*noise(x*.41+z*.31,y*.47);
    // The inside: walls and vault in one sheet.
    const inner=m.n;
    m.room((N+1)*(D+1),N*D*6);
    for(let i=0;i<=N;i++)for(let j=0;j<=D;j++){
      const [x,y,z]=vault(i/N,j/D),e=j&&j<D?rough(x,y,z):0,side=i/N<.5?1:-1;
      // Stain runs down from the vault; the back wall is lit orange.
      const streak=.5+.5*noise(x*.5+z*.5,y*.05),k=j/D,c=mix(mix(gold,pale,streak*.5*(1-k)),dim,smooth(.2,1,k)*.6).map(v=>v*(1-.34*Math.sin(k*Math.PI)**.7)*(y>14?1-.012*(y-14):1));
      paint(x-side*e*.8,y+e*.5*(y>4),z+e*.3,c);
    }
    for(let i=0;i<N;i++)for(let j=0;j<D;j++){const a=inner+i*(D+1)+j,c=a+D+1;m.t(a,c+1,a+1);m.t(a,c,c+1);}
    // The two rims, from the edge of the vault up to the edge of the roof.
    for(const b of [0,1]){
      const F=near?6:3,start=m.n,out=b?1:-1;
      m.room((N+1)*(F+1),N*F*6);
      for(let i=0;i<=N;i++){
        const [x,y,z]=vault(i/N,b),lid=Math.max(y+1.2,b?lidAt(x-1.2,z-2.4):lidAt(x,z));
        for(let j=0;j<=F;j++){
          const t=j/F,h=lerp(y,lid,t),e=j&&j<F?rough(x,h,z):0;
          const c=mix(gold,pale,.3+.6*t+.2*noise(x*.4,h*.3));
          paint(x+e*.2*(1-t),h,z+out*(Math.sin(t*2.6)*1.5+e*.7)-out*.9*t*t,mix(c,green,t>.6?.3*smooth(-.1,.4,noise(x*.3,h*.3)):0));
        }
      }
      for(let i=0;i<N;i++)for(let j=0;j<F;j++){
        const a=start+i*(F+1)+j,c=a+F+1;
        if(b){m.t(a,c+1,a+1);m.t(a,c,c+1);}else{m.t(a,a+1,c+1);m.t(a,c+1,c);}
      }
    }
    // Metres past the line of the way out, where the roof ends at the rim.
    const [ex,,ez]=vault(0,1),[fx,,fz]=vault(1,1),el=Math.hypot(fx-ex,fz-ez);
    const beyond=(x,z)=>x>37643?((z-ez)*(fx-ex)-(x-ex)*(fz-ez))/el:0;
    // The roof: the measured surface over the cave, tied to the ground around it.
    const step=near?1.5:2.5,x0=37619,z0=30945,U=Math.ceil(50/step),V=Math.ceil(54/step),sheet=m.n,on=[];
    m.room((U+1)*(V+1),U*V*6);
    for(let i=0;i<=U;i++)for(let j=0;j<=V;j++){
      const x=x0+i*step,z=z0+j*step,d=edge(x,z),y=d<1?lidAt(x,z):surface(x,z);
      on.push(y>3&&d<3.4&&z>30948.6&&beyond(x,z)<.6);
      const slope=Math.hypot(surface(x+1,z)-surface(x-1,z),surface(x,z+1)-surface(x,z-1))/2;
      const veil=smooth(-.35,.35,noise(x*.13,z*.13)+.9*noise(x*.47,z*.47))*(1-smooth(.7,1.4,slope));
      paint(x,y+(d<2?.12:-.05),z,mix(mix([206,196,170],[176,160,130],.4+.4*noise(x*.7,z*.7)),[118,120,82],.15+veil*.7));
    }
    for(let i=0;i<U;i++)for(let j=0;j<V;j++){
      const a=i*(V+1)+j,c=a+V+1;
      if(!(on[a]&&on[a+1]&&on[c]&&on[c+1]))continue;
      m.t(sheet+a,sheet+c+1,sheet+c);m.t(sheet+a,sheet+a+1,sheet+c+1);
    }
  }
  // Metres from a point to the cave: 0 above it.
  function edge(x,z){
    if(inPoly(hole,x,z))return 0;
    let d=99;
    for(let i=0;i<hole.length;i++)d=Math.min(d,segDist(x,z,hole[i],hole[(i+1)%hole.length]));
    return d;
  }
  function grotto(){
    rock("grotto",{bed:3.1,out:1.25,lip:.5,lean:0,cap:.6,wet:.8,cleft:.9,herbs:7,tint:["#dacdb2","#ccb28a","#ded2ba","#c8ad82"]});
    W3D.put(37645,30965,m=>arch(m,true),m=>arch(m,false),{y:0});
    // The roof carries walkers.
    for(let x=37620;x<37670;x+=2.4)for(let z=30946;z<30998;z+=2.4){
      const y=surface(x,z);
      if(y<4||edge(x,z)>1.8)continue;
      W3D.ramp(x,z,2.5,2.5,0,y+.08,(surface(x+1.2,z)-surface(x-1.2,z))/2.4,(surface(x,z+1.2)-surface(x,z-1.2))/2.4);
    }
    // One rock in the pool, and boulders under the near cliff where part of the roof has fallen.
    put(37640,30943,(m,near)=>maltaStone.megalith(m,near,0,-2,0,7,4.6,3.8,.35,5,"#d3bf97",{laid:true,fine:1,tag:29}),undefined,{y:0});
    W3D.mass(37640,30943,6,3.2,.35,-4,2.3);
    for(let i=0;i<(LOW?90:150);i++){
      const x=lerp(37636,37672,hash2(i,81)),z=lerp(30876,30938,hash2(i,82)**.8),w=.7+hash2(i,83)**3*3.2,y=groundH(x,z);
      if(y>5||y<-1.6||x>37640+(30940-z)*.62)continue;
      const top=Math.max(y,-.3)+w*.45;
      if(w>1.2)W3D.mass(x,z,w*1.1,w*.85,i,y-2,top);
      put(x,z,(m,near)=>maltaStone.megalith(m,near,0,-.9-w*.2,0,w*1.3,1.3+w*.62,w,i,i,["#c2ad86","#ad9a78","#d2bf98"][i%3],{laid:i%3>0,fine:w>1.6?1:0,tag:29}),w<1?null:undefined,{y:Math.max(y,-.3)});
    }
    // The walled path from the road to the viewpoint, and the bushes on both sides of the inlet.
    // The wall leaves the edge open where the arch is seen best.
    dryWall([[37684,30833],[37698,30834.5],[37705,30839],[37712,30845.5]],.9,3);
    dryWall([[37729,30859.5],[37735,30862],[37743,30865],[37750,30862],[37752,30850],[37750,30835]],.9,5);
    const path=(x,z)=>Math.min(segDist(x,z,[37698,30830],[37722,30846]),segDist(x,z,[37722,30846],[37744,30858]),segDist(x,z,[37744,30858],[37748,30812]));
    garrigue(37700,30850,62,34,LOW?90:170,301,(x,z,s)=>path(x,z)>s+1.4&&!maltaRoads.limits(x,z));
    garrigue(37585,30935,58,80,LOW?90:190,311,(x,z)=>!maltaRoads.limits(x,z)&&edge(x,z)>1,{big:1.15});
    garrigue(37640,30972,16,22,30,317,(x,z)=>edge(x,z)>3);
    garrigue(37643,30968,20,24,LOW?40:80,323,(x,z)=>edge(x,z)<3&&surface(x,z)>6,{big:.9,rocks:.3});
    // Agaves grow below the wall of the viewpoint.
    for(const [x,z,h] of [[37732,30864,1.5],[37729.4,30863,1.1],[37713,30849.5,1.2],[37744,30867,1.4],[37748.6,30866.2,1.1]])
      put(x,z,m=>{
        for(let k=0;k<17;k++){
          const a=k*2.4,r=.35+.5*(k/17),l=h*(1.15-.35*k/17),u=Math.sin(a),v=Math.cos(a),n=m.n,w=.09*h;
          m.room(5,9);
          m.v(-v*w,.05,u*w,84,108,84);m.v(v*w,.05,-u*w,84,108,84);
          m.v(u*l*r*.6-v*w,l*.62,v*l*r*.6+u*w,118,142,108);m.v(u*l*r*.6+v*w,l*.62,v*l*r*.6-u*w,118,142,108);
          m.v(u*l*r,l,v*l*r,150,150,96);
          for(const t of [[0,1,3],[0,3,2],[2,3,4]]){m.t(n+t[0],n+t[1],n+t[2]);m.t(n+t[0],n+t[2],n+t[1]);}
        }
      },null);
  }

  // ---------- Dingli ----------
  function dingli(){
    const lines=columns(cliffs.dingli),sea=cols=>cols[0].top<180;
    rock("dingli",cols=>sea(cols)
      ?{bed:3.4,out:1.7,lip:.6,lean:0,cap:.6,wet:1.5,cleft:.8,herbs:3,tint:["#d8d0ba","#c9c0a8","#e2dbc8","#beb396"]}
      :{bed:1.9,out:.9,lip:.8,lean:0,cap:.6,cleft:1,turf:.35,tint:["#d8c59d","#cdb58c","#ddc9a3","#c8b088"]});
    // Great blocks have broken from the scarp and lie at its foot among carobs.
    const scarp=lines.filter(l=>!sea(l)).flat();
    for(let i=0;i<scarp.length;i++)for(let k=0;k<2;k++){
      const c=scarp[i],h=hash2(i,k+40),d=c.run+2+h*h*26,x=c.x+c.nx*d+(hash2(k,i)-.5)*3,z=c.z+c.nz*d,w=(1-h)*3+.8,y=groundH(x,z);
      if((i+k)%3===0||y>c.top-3)continue;
      W3D.mass(x,z,w*1.15,w*.9,i,y-1,y+w*.6);
      put(x,z,(m,near)=>maltaStone.megalith(m,near,0,-.6,0,w*1.25,.8+w*.6,w,i,i+k,i%2?"#c0ab84":"#d0bf99",{laid:i%4>1,fine:w>2?1:0,tag:29}),w<1.4?null:undefined);
    }
    // Small walled fields on the shelf below, as the aerial photo shows them.
    for(const [i,f] of [
      [[30566,27338],[30606,27338],[30611,27347],[30606,27358],[30574,27357]],[[30574,27357],[30606,27358],[30600,27368],[30560,27366]],
      [[30624,27372],[30645,27396],[30637,27404],[30618,27384]],[[30508,27310],[30540,27318],[30536,27332],[30500,27326]],
      [[30470,27282],[30500,27296],[30492,27310],[30458,27298]],[[30668,27404],[30700,27424],[30690,27440],[30660,27422]]].entries())
      dryWall([...f,f[0]],1.05,20+i);
    const road=(x,z)=>segDist(x,z,[30540,27208],[30700,27340]);
    const fields=(x,z)=>x>30562&&x<30608&&z>27340&&z<27366;
    const shelf=(x,z)=>road(x,z)>9&&!maltaRoads.limits(x,z)&&!fields(x,z);
    // Carob, olive and lentisk stand thick right under the edge and thin out towards the sea.
    for(let i=0;i<(LOW?46:80);i++){
      const c=scarp[Math.floor(hash2(i,71)*scarp.length)],d=c.run+7+hash2(i,72)**1.7*90,x=c.x+c.nx*d,z=c.z+c.nz*d;
      if(!shelf(x,z)||groundH(x,z)>c.top-9||steep(x,z)>.9)continue;
      W3D.kit(i%4?"tree_small":"tree_oak",x,z,{s:.75+.5*hash2(i,73),ry:i*1.7,solid:false});
    }
    garrigue(30560,27370,150,105,LOW?170:360,401,shelf,{big:1.5,rocks:.28});
    garrigue(30430,27400,110,90,LOW?70:150,407,shelf,{big:1.7,rocks:.22});
    // The rough verge between the road and the edge: thin red soil, stones and thyme.
    garrigue(30640,27305,80,70,LOW?80:170,411,(x,z,s)=>road(x,z)>5.6&&groundH(x,z)>239&&Math.hypot(x-30650,z-27319)>3.4,{big:.55,rocks:.5});
    // The bench of the viewpoint looks out over the sea.
    for(const [x,z] of [[30659,27320],[30609,27288],[30721,27379]])
      put(x,z,(m,near)=>{
        for(const s of [-.7,.7])m.box(.14,.44,.5,"#b7a98c",s,0,0,{trim:2});
        for(let k=0;k<(near?3:1);k++)m.box(1.9,.06,near?.14:.48,"#7a5a3c",0,.44,near?-.17+k*.17:0,{trim:2});
        for(let k=0;k<(near?2:1);k++)m.box(1.9,near?.13:.32,.05,"#7a5a3c",0,.62+k*.2,-.27,{trim:2});
        if(near)for(const s of [-.7,.7])m.box(.07,.5,.06,"#5b5148",s,.44,-.31);
      },undefined,{ry:-.75});
    for(const [x,z] of [[30659,27320],[30609,27288],[30721,27379]])W3D.block(x,z,1.9,.55,-.75,groundH(x,z)-.5,groundH(x,z)+.5,false);
    radar();
  }
  // The white dome of the aviation radar on its squat building, with the masts beside it, on the highest edge.
  function radar(){
    const x=30422,z=27120,ry=.72,y=Math.max(groundH(x,z),244);
    W3D.block(x,z,15,10,ry,y-3,y+8,false);
    W3D.put(x,z,m=>dome(m,true),m=>dome(m,false),{ry,y});
    function dome(m,near){
      m.box(15,8.6,10,"#cdbb95",0,-3,0,{trim:near?3:1});
      m.box(15.5,.4,10.5,"#ddd0b2",0,5.6,0);
      m.cyl(2.5,2.3,1.1,near?18:10,"#d9d6cc",1.5,6,0);
      const n=near?18:10,rows=near?9:5,start=m.n;
      m.room((n+1)*(rows+1),n*rows*6);
      for(let j=0;j<=rows;j++)for(let i=0;i<=n;i++){
        const a=i/n*TAU,b=lerp(-.95,Math.PI/2,j/rows),r=3.4*Math.cos(b),g=(i+j)%2&&near?.965:1;
        m.v(1.5+r*Math.sin(a),9.6+3.4*Math.sin(b),r*Math.cos(a),240*g,241*g,238*g,24);
      }
      for(let j=0;j<rows;j++)for(let i=0;i<n;i++){const p=start+j*(n+1)+i,q=p+n+1;m.t(p,p+1,q+1);m.t(p,q+1,q);}
      if(near)for(const [u,v,w,h] of [[-5,5.02,1.1,2.1],[-1.8,5.02,1.2,1.1],[2.2,5.02,1.2,1.1],[5.2,5.02,1.2,1.1]])m.box(w,h,.06,"#4c5558",u,h>2?0:1.4,v);
      for(const [u,v,h] of [[-10,2,17],[-13,-3,14],[11,-2,15]]){
        m.cyl(.14,.07,h,5,"#c9c9c5",u,0,v);
        for(let k=1;k<4;k++)m.box(.9,.1,.1,"#b9b9b4",u,h-k*1.6,v);
      }
    }
  }

  // ---------- St Peter's Pool ----------
  function pool(){
    rock("peters",cols=>cols[0].top>9||cols[cols.length>>1].top>9
      // Thick soft beds with a hard ledge between them, hollowed under the top.
      ?{bed:1.7,out:1.15,lip:1.5,lean:0,cap:.6,wet:-9,cleft:.35,tint:["#e2cb98","#d2b47c","#ead7ab","#c9a970"]}
      // The edges of the bathing shelves are thin, pale and undercut.
      :{bed:.55,out:.5,lip:1.7,lean:0,cap:.6,wet:.45,cleft:.5,tint:["#e6d6b0","#d8c394","#ecdfbf","#cdb789"]});
    const shelf=(x,z)=>{const y=groundH(x,z);return y>.9&&y<6.2&&steep(x,z)<.3;};
    // The bare shelf: pale rock over the soil colour of the ground, pitted like a honeycomb near the water.
    maltaStone.groundCover(47180,29622,40,20,"#d9caa6",29);
    maltaStone.groundCover(47240,29622,20,20,"#d6c6a2",29);
    maltaStone.groundCover(47220,29690,20,20,"#d3c39e",29);
    for(let i=0;i<(LOW?130:260);i++){
      const x=47150+hash2(i,61)*108,z=29603+hash2(i,62)*104,y=groundH(x,z),w=.35+hash2(i,63)**2*1.5;
      if(!shelf(x,z)||Math.hypot(x-47168,z-29622)<2)continue;
      put(x,z,(m,near)=>{
        const n=near?9:6,k=m.n,wet=y<2.6&&i%3===0,c=wet?[112,122,98]:[150,132,96];
        m.room(n*2+1,n*9);
        m.v(0,.07,0,...c,wet?4:29);
        for(const r of [.8,1.12])for(let a=0;a<n;a++){
          const t=a/n*TAU,q=w*r*(.8+.35*hash2(i,a));
          m.v(q*Math.sin(t),r<1?.075:.05,q*.7*Math.cos(t),...(r<1?c:[206,188,150]),29);
        }
        for(let a=0;a<n;a++){const b=(a+1)%n;m.t(k,k+1+a,k+1+b);m.t(k+1+a,k+1+n+a,k+1+n+b);m.t(k+1+a,k+1+n+b,k+1+b);}
      },w<.8?null:undefined,{ry:i});
    }
    // Blocks fallen from the cliff, some still standing on a worn foot.
    for(const [x,z,w,h] of [[47206,29609,2.6,1.7],[47214,29611.5,1.8,1.2],[47186,29606,1.6,1],[47238,29617,2.2,1.5],[47205,29699,2.4,1.9],[47209,29712,2,1.5],[47160,29617,1.5,.8]]){
      const y=groundH(x,z);
      if(y<.8)continue;
      W3D.mass(x,z,w*.9,w*.7,x,y-1,y+h);
      put(x,z,(m,near)=>{
        maltaStone.megalith(m,near,0,-.3,0,w*.62,h*.7+.3,w*.5,1,x%31,"#d2bd90",{fine:0,tag:29});
        maltaStone.megalith(m,near,0,h*.5,0,w,h*.55,w*.8,.6,x%17,"#e0cea6",{laid:true,fine:1,tag:29});
      },undefined,{ry:x});
    }
    // Tamarisk, thyme and fennel on the slopes above. The way down from the car park stays open.
    const way=(x,z)=>Math.min(segDist(x,z,[47133,29640],[47146,29622]),segDist(x,z,[47146,29622],[47172,29622]),segDist(x,z,[47133,29640],[47133,29600]));
    garrigue(47150,29640,60,75,LOW?110:230,501,(x,z,s)=>groundH(x,z)>7&&way(x,z)>s+1.6&&!maltaRoads.limits(x,z),{green:["#6f7a45","#5a6d3c","#878a55"],big:1.25,rocks:.22});
    garrigue(47220,29590,50,22,LOW?40:80,507,(x,z)=>groundH(x,z)>13,{green:["#6f7a45","#5a6d3c","#878a55"],big:1.1,rocks:.25});
  }
  function build(){grotto();dingli();pool();}
  return {build};
})();
