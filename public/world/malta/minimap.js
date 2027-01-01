// A north-up Malta map. Refresh the street layer only when the player
// approaches its edge. The arrow and waypoint use a cheap cropped copy.
"use strict";
const localMap=(()=>{
  const button=$("miniMap"),canvas=button.querySelector("canvas"),g=canvas.getContext("2d");
  const cache=document.createElement("canvas"),ink="#14353f",paper="#fffaf0";
  cache.width=cache.height=560;
  const layer=cache.getContext("2d");
  let cx=NaN,cz=NaN,marker,elapsed=0,lastAngle,lastX,lastZ;
  function paint(ctx,x,z,width,depth,compact) {
    const w=ctx.canvas.width,h=ctx.canvas.height,s=w/width;
    ctx.save();
    ctx.fillStyle=compact?"#61999e":"#a6c3ab";
    ctx.fillRect(0,0,w,h);
    ctx.scale(s,h/depth);
    ctx.translate(width/2-x,depth/2-z);
    // Keep the coastline accurate at street zoom where the overview
    // polygons are too coarse to show small inlets.
    ctx.fillStyle="#347e90";
    const sample=width/(compact?88:140);
    for(let a=x-width/2;a<x+width/2;a+=sample)
      for(let b=z-depth/2;b<z+depth/2;b+=sample)
        if(malta.distance(a+sample/2,b+sample/2)<0) ctx.fillRect(a,b,sample+.15,sample+.15);
    const items=malta.nearby(x,z,Math.max(width,depth)*.5+8);
    ctx.lineJoin=ctx.lineCap="round";
    for(const f of items) {
      if(f.type>=100 && f.type!==103 || mercury.squares.has(f.mer)) continue;
      ctx.beginPath();
      for(const [a,b] of f.pts) ctx.lineTo(a,b);
      ctx.closePath();
      ctx.fillStyle=f.type===103?"#5c9969":f.type===4?"#d49572":f.type===8?"#e9b76c":compact?"#e0ceab":"#d3af90";
      ctx.fill();ctx.strokeStyle=compact?"#487278":"#97765b";ctx.lineWidth=.52;ctx.stroke();
    }
    for(const broad of [true,false]) for(const f of items) {
      if(f.type!==100) continue;
      ctx.beginPath();
      for(const [a,b] of f.pts) ctx.lineTo(a,b);
      ctx.lineWidth=Math.max(f.val,compact?3.3:2)+(broad?1.68:0);
      ctx.strokeStyle=broad?"#466269":paper;ctx.stroke();
    }
    ctx.restore();
    if(!compact) {
      ctx.save();ctx.textBaseline="middle";ctx.textAlign="center";
      ctx.font="bold 30px sans-serif";ctx.lineJoin="round";ctx.lineWidth=7;
      // Prefer a long visible segment near the centre. Keep labels
      // upright, avoid duplicate names and reserve space for each one.
      const candidates=[];
      if(width<400) for(const f of items) if(f.street) {
        for(let i=1;i<f.pts.length;i++){
          const [a,b]=f.pts[i-1],[u,v]=f.pts[i],dx=u-a,dz=v-b;
          const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1),.24,.76);
          const X=a+t*dx,Z=b+t*dz;
          if(Math.abs(X-x)>width/2 || Math.abs(Z-z)>depth/2)continue;
          const size=Math.hypot(dx,dz);
          if(size*s<54)continue;
          candidates.push([f.street,X,Z,Math.atan2(dz,dx),Math.hypot(X-x,Z-z)-Math.min(size,40)*.4]);
        }
      }
      const used=new Set(),boxes=[];
      for(const [name,a,b,angle] of [
        ...candidates.sort((a,b)=>a[4]-b[4]),
        ["Bay Street",40461,19465,0],["Santa Rita Steps",40542,19502,.608],
        ["St George’s Road",40604,19552,.785],["Paceville Piazza",40631,19577,0],
        ["Mercury",40592,19645,0],["St George’s Bay",40541,19312,0]
      ]) {
        const left=w/2+(a-x)*s,top=h/2+(b-z)*h/depth;
        if(used.has(name) || width>400 && name.length>9)continue;
        const r=Math.min(152,ctx.measureText(name).width/2)+10;
        const rx=Math.abs(Math.cos(angle))*r+21,ry=Math.abs(Math.sin(angle))*r+21;
        if(left<rx || left>w-rx || top<ry || top>h-ry)continue;
        if(boxes.some(([u,v,x,z])=>Math.abs(u-left)<rx+x && Math.abs(v-top)<ry+z))continue;
        used.add(name);boxes.push([left,top,rx,ry]);
        ctx.save();ctx.translate(left,top);ctx.rotate(Math.cos(angle)<0?angle+Math.PI:angle);
        ctx.strokeStyle=paper;ctx.fillStyle=ink;
        ctx.strokeText(name,0,0,304);ctx.fillText(name,0,0,304);ctx.restore();
      }
      ctx.restore();
    }
  }
  function setMarker(p) {
    marker=p;lastX=NaN;
    button.querySelector("span").hidden=!p;
    button.title=p?"Walking toward "+p.name:"Open street map";
  }
  function update(dt) {
    const {x,z}=RIG.position;
    const visible=x>8000;
    if(button.hidden===visible) button.hidden=!visible;
    if(!visible) {if(marker) setMarker(null);return;}
    elapsed+=dt;
    if(elapsed<.066 || busy || $("map").open) return;
    elapsed=0;
    const angle=-facing();
    if(Math.abs(x-lastX)<.08 && Math.abs(z-lastZ)<.08 && Math.abs(angle-lastAngle)<.012 && !together.list.length) return;
    lastX=x;lastZ=z;lastAngle=angle;
    if(!(Math.abs(x-cx)<40 && Math.abs(z-cz)<40)) {
      cx=x;cz=z;
      paint(layer,x,z,280,280,true);
    }
    g.drawImage(cache,106+2*(x-cx),106+2*(z-cz),348,348,0,0,256,256);
    g.save();g.translate(128,128);
    for(const p of maltaGuide) {
      const dx=(p.x-x)*256/174,dz=(p.z-z)*256/174;
      if(Math.hypot(dx,dz)>109) continue;
      g.fillStyle="#ffc93c";g.strokeStyle=ink;g.lineWidth=4;
      g.beginPath();g.arc(dx,dz,8,0,TAU);g.fill();g.stroke();
    }
    // Bus stops and, larger, the piers of the ferries
    g.fillStyle="#1f6fb2";g.strokeStyle=paper;g.lineWidth=3;
    const sign=(a,b,r)=>{ const dx=(a-x)*256/174,dz=(b-z)*256/174;if(Math.hypot(dx,dz)<112) { g.strokeRect(dx-r,dz-r,2*r,2*r);g.fillRect(dx-r,dz-r,2*r,2*r); } };
    if(maltaLines.ready) for(const s of maltaLines.stopsNear(x,z,80)) sign(s.x,s.z,4);
    for(const p of Object.values(maltaFerries.PIERS)) sign(p.land[0],p.land[1],7);
    // The other players; whoever is further away waits at the rim
    for(const o of together.list) {
      if(o.at.x<8000) continue;
      const dx=(o.at.x-x)*256/174,dz=(o.at.z-z)*256/174,k=Math.min(1,107/Math.hypot(dx,dz));
      g.fillStyle=together.shirt(o);g.strokeStyle=paper;g.lineWidth=4;
      g.beginPath();g.arc(dx*k,dz*k,k<1?7:10,0,TAU);g.fill();g.stroke();
    }
    if(marker) {
      const dx=marker.x-x,dz=marker.z-z,d=Math.hypot(dx,dz);
      if(d<4) {tell("You’ve reached "+marker.name);setMarker(null);}
      else {
        const scale=Math.min(256/174,109/d);
        g.save();g.strokeStyle="#c13066";g.lineWidth=6;g.setLineDash([8,7]);
        g.beginPath();g.moveTo(0,0);g.lineTo(dx*scale,dz*scale);g.stroke();
        g.setLineDash([]);g.beginPath();g.arc(dx*scale,dz*scale,10,0,TAU);g.fillStyle="#c13066";g.fill();
        g.strokeStyle=paper;g.lineWidth=4;g.stroke();g.restore();
        button.querySelector("span").textContent=d>=1000?(d/1000).toFixed(1)+" km":Math.round(d)+" m";
      }
    }
    g.rotate(angle);
    g.beginPath();g.moveTo(0,-27);g.lineTo(19,19);g.lineTo(0,11);g.lineTo(-19,19);g.closePath();
    g.lineJoin="round";g.strokeStyle=ink;g.lineWidth=10;g.stroke();g.fillStyle="#ea5537";g.fill();
    g.strokeStyle=paper;g.lineWidth=4;g.stroke();g.restore();
  }
  ON.step.push(update);
  return {paint,setMarker,get marker(){return marker;}};
})();
