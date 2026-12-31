// Figures of bronze and stone for the monuments of Valletta and Floriana. A figure is built from rings of a body wrapped
// in cloth: the folds deepen towards the hem, and the hollows of the cloth are darker than its ridges.
// All sizes are for a person 1.8 m tall. `k` scales the whole figure.
"use strict";
const statues=(()=>{
  const BRONZE="#5d6a5c", DARK="#3f4740", MARBLE="#e9e4d8";
  // Draws in the frame of one figure: u to its left hand, h up, v to where it looks.
  function sculptor(m,[x,y,z],ry,k,close,metal) {
    const c=Math.cos(ry),s=Math.sin(ry), tag=metal?30:24;
    const place=(u,h,v)=>[x+k*(c*u+s*v),y+k*h,z+k*(c*v-s*u)];
    const point=(u,h,v,[r,g,b],a)=>{
      // Rain runs down bronze: pale green where it stays wet, bare brown on the parts that wear.
      const w=metal?.93+.16*Math.sin(9*u+4*h)*Math.sin(7*v-3*h):1;
      return m.v(...place(u,h,v),clamp(r*a*w,0,255),clamp(g*a*(metal?1.01:1),0,255),clamp(b*a*w,0,255),tag);
    };
    // A body of rings [height, half width, half depth, how deep the folds are, u, v].
    function body(rows,col,{n=close?22:9,folds=7,twist=.5,cap=true}={}) {
      const rgb=rgbOf(col),first=m.n;
      m.room(n*rows.length+1,n*rows.length*6);
      for(const [h,a,b,deep=0,u=0,v=0] of rows) for(let i=0;i<n;i++) {
        const t=i*TAU/n, wave=close?Math.sin(folds*t+twist*h*4)+.45*Math.sin((folds+4)*t-h*3):0, r=1+deep*wave;
        point(u+a*r*Math.sin(t),h,v+b*r*Math.cos(t),rgb,.86+.14*wave*Math.min(1,deep*9));
      }
      for(let j=1;j<rows.length;j++) for(let i=0;i<n;i++) {
        const p=first+(j-1)*n+i,q=first+(j-1)*n+(i+1)%n;
        m.t(p,q,p+n);m.t(q,q+n,p+n);
      }
      if(!cap) return;
      const [h,,,,u=0,v=0]=rows.at(-1), t=point(u,h,v,rgb,1), f=first+(rows.length-1)*n;
      for(let i=0;i<n;i++) m.t(t,f+i,f+(i+1)%n);
    }
    const ball=(u,h,v,a,b,d,col,n=close?12:7)=>body([-.98,-.8,-.45,0,.45,.8,.98].map(q=>[h+b*q,a*Math.sqrt(1-q*q),d*Math.sqrt(1-q*q),0,u,v]),col,{n,cap:true});
    // An arm, a scroll or a flagpole: a round bar through points [u, h, v, radius].
    function limb(points,col,n=close?8:5) {
      const rgb=rgbOf(col),first=m.n,P=points.map(p=>new THREE.Vector3(...p));
      const along=new THREE.Vector3(),side=new THREE.Vector3(),up=new THREE.Vector3();
      m.room(n*points.length+2,n*points.length*6);
      for(let j=0;j<P.length;j++) {
        along.subVectors(P[Math.min(j+1,P.length-1)],P[Math.max(j-1,0)]).normalize();
        side.set(Math.abs(along.y)>.9?1:0,Math.abs(along.y)>.9?0:1,0).cross(along).normalize();up.crossVectors(along,side);
        for(let i=0;i<n;i++) {
          const t=i*TAU/n,r=points[j][3],a=r*Math.cos(t),b=r*Math.sin(t);
          point(P[j].x+a*side.x+b*up.x,P[j].y+a*side.y+b*up.y,P[j].z+a*side.z+b*up.z,rgb,.9+.1*Math.sin(t));
        }
      }
      for(let j=1;j<P.length;j++) for(let i=0;i<n;i++) {
        const p=first+(j-1)*n+i,q=first+(j-1)*n+(i+1)%n;
        m.t(p,p+n,q);m.t(q,p+n,q+n);m.t(p,q,p+n);m.t(q,q+n,p+n);
      }
    }
    // Thin cloth or metal between two lines of points, seen from both sides.
    function sheet(lines,col) {
      const rgb=rgbOf(col),n=lines[0].length,first=m.n;
      m.room(n*lines.length,n*lines.length*12);
      for(const [j,line] of lines.entries()) for(const [i,p] of line.entries()) point(...p,rgb,.88+.12*Math.sin(i*1.7+j));
      for(let j=1;j<lines.length;j++) for(let i=1;i<n;i++) {
        const a=first+(j-1)*n+i-1,b=a+1,c2=a+n,d=c2+1;
        m.t(a,b,c2);m.t(b,d,c2);m.t(a,c2,b);m.t(b,c2,d);
      }
    }
    return {body,ball,limb,sheet,place};
  }
  function head(S,h,v,col,{hair="short",veil=false,u=0,close=true}={}) {
    S.body([[h-.13,.062,.066,0,u,v-.01],[h-.02,.056,.062,0,u,v]],col,{n:close?10:6,cap:false});
    S.ball(u,h+.095,v+.012,.078,.118,.096,col);
    if(!close) return;
    S.ball(u,h+.082,v+.11,.013,.026,.022,col,6);           // nose
    S.ball(u,h+.03,v+.085,.034,.022,.03,col,6);            // chin
    if(veil) S.body([[h-.2,.17,.14,.1,u,v-.05],[h,.115,.115,.08,u,v-.035],[h+.14,.1,.115,.05,u,v-.02],[h+.225,.05,.06,0,u,v-.01]],col,{n:14});
    else if(hair==="long") {
      S.body([[h-.19,.135,.09,.1,u,v-.075],[h,.105,.09,.1,u,v-.05],[h+.13,.09,.1,.07,u,v-.025],[h+.222,.045,.055,0,u,v-.005]],col,{n:14,folds:9});
      S.body([[h-.075,.028,.02,.1,u,v+.085],[h+.01,.055,.03,.1,u,v+.08],[h+.05,.05,.02,0,u,v+.085]],col,{n:9});
    } else S.body([[h+.07,.085,.08,.05,u,v-.035],[h+.16,.08,.093,.06,u,v-.01],[h+.218,.04,.05,0,u,v+.005]],col,{n:12});
  }
  // A person who stands in a long robe or a coat. `arms`: how each arm is held, [its elbow, its hand].
  const ARMS={
    chest:[[.26,1.16,.05],[.06,1.24,.2]], down:[[.27,1.13,-.02],[.27,.88,.08]], open:[[.36,1.2,.04],[.52,1.02,.2]],
    high:[[.34,1.52,.04],[.27,1.86,.1]], out:[[.38,1.28,.1],[.62,1.2,.22]], hip:[[.36,1.18,-.04],[.21,.99,.1]]};
  function standing(m,at,ry,k,close,{col=BRONZE,metal=true,robe=true,left="chest",right="chest",hair="long",veil=false,cloak=false}={}) {
    const S=sculptor(m,at,ry,k,close,metal);
    if(robe) S.body([[0,.29,.27,.13],[.09,.265,.24,.12],[.45,.22,.195,.1],[.82,.2,.165,.07],[1.02,.185,.145,.045],[1.2,.2,.15,.03],
      [1.36,.215,.145,.02],[1.45,.17,.11],[1.5,.075,.07]],col);
    else {
      for(const s of [-1,1]) S.limb([[s*.12,0,.09,.075],[s*.12,.06,.02,.062],[s*.115,.45,0,.07],[s*.1,.86,0,.1]],col);
      S.body([[.72,.235,.19,.09],[.92,.19,.15,.05],[1.05,.17,.135,.02],[1.25,.2,.15],[1.38,.215,.14],[1.46,.16,.105],[1.51,.075,.07]],col);
    }
    if(cloak) S.body([[.06,.33,.16,.16,0,-.14],[.6,.29,.15,.13,0,-.12],[1.1,.25,.14,.08,0,-.09],[1.42,.22,.13,.04,0,-.05]],col,{folds:9});
    for(const [s,pose] of [[1,left],[-1,right]]) {
      const [e,h]=ARMS[pose];
      S.limb([[s*.19,1.41,0,.07],[s*e[0],e[1],e[2],.062],[s*h[0],h[1],h[2],.04]],col);
      S.ball(s*h[0],h[1],h[2],.036,.05,.04,col,7);
      // The sleeve hangs from the forearm.
      if(robe && close) S.sheet([[[s*e[0],e[1]+.05,e[2]],[s*h[0]*1.02,h[1]+.03,h[2]*.9]],[[s*e[0]*1.02,e[1]-.24,e[2]-.03],[s*(h[0]*.9+.03),h[1]-.13,h[2]*.75]]],col);
    }
    head(S,1.58,0,col,{hair,veil,close});
    return S;
  }
  // Head and shoulders, cut off below the chest. y is the top of the pedestal.
  function bust(m,at,ry,k,close,{col=MARBLE,metal=false,hair="short",half=false}={}) {
    const S=sculptor(m,at,ry,k,close,metal), low=half?.36:0;
    S.body([[0,.1,.09],[.05,.12,.1],[.09,.09,.08],[.14,.13,.1,.03],[.3+low*.5,.21,.13,.05],[.42+low,.235,.14,.03],[.5+low,.16,.105],[.55+low,.075,.07]],col);
    if(half) for(const s of [-1,1]) S.limb([[s*.2,.46+low,0,.07],[s*.25,.36,.08,.06],[-s*.02,.4+s*.05,.2,.045]],col);
    head(S,.63+low,0,col,{hair,close});
  }
  return {sculptor,standing,bust,head,BRONZE,DARK,MARBLE};
})();
