// The three white shelters over the temples of Ħaġar Qim, Mnajdra (both 2009) and Tarxien (2015).
// Each is a sheet of cloth hung from two steel arches and pulled down to low masts all round. The lines come from the
// aerial photo and the laser survey of 2018. Points are metres in the game; heights are metres above the floor inside.
const maltaShelters=(()=>{
  // arches: plan of the ridge, height at both ends and at the crown, and the two feet out on the ground.
  // left, right: the edge from the first end of its arch to the last, corner by corner, with the heights of the masts.
  const plans={
    qim:{x:36343,z:30229,floor:128.6,
      arches:[
        {line:[[36332,30250],[36332.6,30242],[36334.3,30225],[36337.5,30216],[36341,30209],[36346.5,30205]],low:2.6,high:11.6,feet:[[36331.6,30253.6],[36349,30202.6]]},
        {line:[[36341,30252],[36345,30247],[36350,30237.5],[36353.5,30228],[36355.3,30218],[36355.8,30210],[36355.3,30207.5]],low:2.6,high:11.8,feet:[[36339,30255],[36355.6,30203.4]]}],
      left:[[36324.7,30242,3.2],[36319.7,30229,3],[36324.5,30216.5,3],[36339,30205,3]],
      right:[[36351,30252,3],[36357.5,30247,3.2],[36359,30233,4.4],[36367,30222,3.2],[36363.5,30215.5,3.2]]},
    mnajdra:{x:35825,z:30338,floor:84.4,
      arches:[
        {line:[[35814.5,30367],[35813.6,30352],[35814.5,30337],[35817,30325],[35821,30315],[35827.5,30306.2]],low:3.2,high:13.4,feet:[[35816,30373],[35829.6,30303.4]]},
        {line:[[35822,30369],[35829,30362],[35835.5,30351],[35840,30338],[35842.5,30325],[35843.5,30311]],low:3.2,high:13.6,feet:[[35819,30371.5],[35843.4,30307.6]]}],
      left:[[35800.7,30358.5,3],[35796.2,30340.5,3.2],[35799.8,30326,3.6],[35813.5,30309.6,5.4]],
      right:[[35836.5,30366.2,2.8],[35857.5,30338.5,4.4],[35855.5,30318.8,4]]},
    tarxien:{x:42652,z:25621,floor:55,
      arches:[
        {line:[[42645.5,25595.5],[42646,25609],[42646.4,25623],[42646.8,25637],[42647,25650.5]],low:3.4,high:10.2,feet:[[42645.2,25588],[42647.7,25655.5]]},
        {line:[[42654,25593.8],[42664.2,25601],[42674.5,25608.2],[42684.8,25615.4],[42695,25622.5]],low:3.2,high:10.4,feet:[[42649.4,25590.4],[42701.5,25627]]}],
      left:[[42614,25615.5,2.8],[42615.2,25644,2.8]],
      right:[[42685.5,25597.5,3]]},
  };
  const steel="#e9e8e2",lattice="#a08c6a",cloth=rgbOf("#fbf9f1");
  const smoothed=(line,n)=>{                         // n+1 points at even steps along a line with its corners rounded
    let p=line;
    for(let k=0;k<2;k++)p=[p[0],...p.slice(1).flatMap((q,i)=>{const a=p[i];return [a.map((v,e)=>lerp(v,q[e],.25)),a.map((v,e)=>lerp(v,q[e],.75))];}),p[p.length-1]];
    return even(p,n);
  };
  function even(p,n){
    const at=[0];
    for(let i=1;i<p.length;i++)at.push(at[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));
    const out=[];
    for(let k=0,i=1;k<=n;k++){
      const d=at[at.length-1]*k/n;
      while(i<p.length-1&&at[i]<d)i++;
      out.push(p[i-1].map((v,e)=>lerp(v,p[i][e],(d-at[i-1])/(at[i]-at[i-1]||1))));
    }
    return out;
  }
  const crown=t=>Math.max(0,1-(2*t-1)**2)**.62;
  // The edge between two masts curves inwards, because the cloth is under tension.
  function edge(from,masts,to,cx,cz){
    const stops=[from,...masts,to],out=[from];
    for(let i=1;i<stops.length;i++){
      const a=stops[i-1],b=stops[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
      let nx=(b[1]-a[1])/l,nz=-(b[0]-a[0])/l;
      if(nx*(cx-a[0])+nz*(cz-a[1])<0){nx=-nx;nz=-nz;}
      for(let k=1;k<=6;k++){
        const t=k/6,s=4*t*(1-t)*Math.min(5.5,l*.13);
        out.push([lerp(a[0],b[0],t)+nx*s,lerp(a[1],b[1],t)+nz*s,lerp(a[2],b[2],t)+s*.12]);
      }
    }
    return out;
  }
  function draw(m,near,h,w,d,name){
    const plan=plans[name],{x:cx,z:cz}=plan,N=near?28:14,base=m.y;
    m.at(cx,base,cz,0);
    const ground=(x,z)=>groundH(x,z)-base;
    const [one,two]=plan.arches.map(a=>smoothed(a.line,N).map(([x,z],i)=>[x,z,a.low+(a.high-a.low)*crown(i/N)]));
    const rim=(arch,masts)=>even(edge(arch[0],masts,arch[N],cx,cz),N);
    const left=rim(one,plan.left),right=rim(two,plan.right);
    // Three sheets side by side: edge to arch, arch to arch, arch to edge. Lit from above, bright from below.
    const sheet=(A,B,rows,sag,scallop)=>{
      const n=m.n,put=(low)=>{
        for(let i=0;i<=N;i++)for(let j=0;j<=rows;j++){
          const t=j/rows,a=A[i],b=B[i],e=4*t*(1-t),pull=scallop?e*3*(Math.max(0,1-i/2.5)-Math.max(0,1-(N-i)/2.5)):0;
          const dir=scallop?[A[N][0]-A[0][0],A[N][1]-A[0][1]]:[0,0],l=Math.hypot(...dir)||1;
          m.v(lerp(a[0],b[0],t)+dir[0]/l*pull-cx,lerp(a[2],b[2],t)-sag*e*(scallop?crown(i/N):1)-(low?.05:0),lerp(a[1],b[1],t)+dir[1]/l*pull-cz,...cloth,low?88:0);
        }
      };
      m.room((N+1)*(rows+1)*2,N*rows*12);
      put(false);put(true);
      const s=(N+1)*(rows+1),up=(B[N>>1][0]-A[N>>1][0])*(A[N][1]-A[0][1])-(B[N>>1][1]-A[N>>1][1])*(A[N][0]-A[0][0])<0;
      for(let i=0;i<N;i++)for(let j=0;j<rows;j++){
        const a=n+i*(rows+1)+j,b=a+1,c=a+rows+1,e=c+1;
        for(const [q,flip] of [[0,up],[s,!up]])for(const [f,g,k] of [[a,b,e],[a,e,c]])flip?m.t(q+f,q+g,q+k):m.t(q+f,q+k,q+g);
      }
    };
    const R=near?7:4;
    sheet(left,one,R,1.1,false);sheet(one,two,R,1.3,true);sheet(two,right,R,1.1,false);
    const P=(p,dy=0)=>[p[0]-cx,p[2]+dy,p[1]-cz];
    plan.arches.forEach((a,k)=>{
      const arch=k?two:one,feet=a.feet;
      // The tube rides just above the cloth and comes down to the ground outside.
      for(let i=0;i<N;i++){
        m.beam(P(arch[i],.42),P(arch[i+1],.42),.27,steel);
        m.beam(P(arch[i],-1.5),P(arch[i+1],-1.5),.09,lattice);
        if(near){
          m.beam(P(arch[i],-1.5),P(arch[i+1],-.1),.05,lattice);
          m.beam(P(arch[i],-.1),P(arch[i],-1.5),.05,lattice);
          if(i%2===0)m.beam(P(arch[i],.4),P(arch[i],0),.05,steel);
        }
      }
      for(const [e,i] of [[0,0],[1,N]]){
        const [x,z]=feet[e],y=ground(x,z);
        m.beam([x-cx,y-.2,z-cz],P(arch[i],.42),.27,steel);
        m.box(1.5,.7,1.5,"#cfc6b2",x-cx,y-.3,z-cz);
      }
    });
    // Lattice girders cross from arch to arch below the cloth.
    for(let i=4;i<N-2;i+=near?5:4){
      const n=near?8:3;
      for(let j=0;j<n;j++){
        const q=(t,dy)=>{const a=one[i],b=two[i];return [lerp(a[0],b[0],t)-cx,lerp(a[2],b[2],t)-1.3*4*t*(1-t)*crown(i/N)-dy,lerp(a[1],b[1],t)-cz];};
        m.beam(q(j/n,1.5),q((j+1)/n,1.5),.07,lattice);
        if(near){m.beam(q(j/n,1.5),q((j+.5)/n,.15),.045,lattice);m.beam(q((j+.5)/n,.15),q((j+1)/n,1.5),.045,lattice);}
      }
    }
    // A mast under every corner, held by two stays outside.
    for(const [x,z,y] of [...plan.left,...plan.right]){
      const l=Math.hypot(x-cx,z-cz),u=(x-cx)/l,v=(z-cz)/l,foot=ground(x+u*.6,z+v*.6);
      m.beam([x-cx+u*.6,foot-.4,z-cz+v*.6],[x-cx,y+.15,z-cz],.13,steel);
      if(near)for(const s of [-1,1]){
        const a=x+u*3.4-v*s*1.7,b=z+v*3.4+u*s*1.7;
        m.wire([x-cx,y+.1,z-cz],[a-cx,ground(a,b)-.1,b-cz],0,steel,.025,1);
      }
    }
  }
  // Masts and feet stop whoever walks into them.
  function build(){
    for(const plan of Object.values(plans)){
      for(const [x,z] of [...plan.left,...plan.right])W3D.round(x,z,.25,4);
      for(const a of plan.arches)for(const [x,z] of a.feet)W3D.round(x,z,.8,2.5);
    }
  }
  return {draw,build};
})();
