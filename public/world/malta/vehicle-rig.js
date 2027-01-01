// Vehicles that move. The body and the four wheels are separate parts: each
// tyre stands on its own patch of road, turns by the distance driven and
// steers, and the body leans on its springs. Used by the traffic of Malta and
// by the cars on the approaches to Msida and Santa Venera.
"use strict";
const vehicleRig=(()=>{
  const MOST=LOW?14:34, BEAM=9, fleet=new Set();   // BEAM: how far the headlamps reach on the road, in metres
  const spin=new THREE.Quaternion(), steer=new THREE.Quaternion(), base=new THREE.Quaternion();
  const euler=new THREE.Euler(0,0,0,"YXZ"), at=new THREE.Vector3(), size=new THREE.Vector3(1,1,1);
  const matrix=new THREE.Matrix4(), Y=new THREE.Vector3(0,1,0), Z=new THREE.Vector3(0,0,1);

  // ---------- shared parts, one draw call each ----------
  const batches={};
  function batch(name,geometry,material,most) {
    const mesh=new THREE.InstancedMesh(geometry,material,most);
    mesh.count=0;mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(mesh);
    return batches[name]=mesh;
  }
  function wheelBatch(kind) {
    if(batches[kind]) return batches[kind];
    const m=new Builder();
    maltaCars.wheelPart(m,kind);
    const mesh=batch(kind,m.geometry(),MAT,MOST*4);
    mesh.castShadow=mesh.receiveShadow=true;
    return mesh;
  }
  // The dark patch under a car, where neither sun nor sky reaches.
  function shadowBatch() {
    if(batches.under) return batches.under;
    const c=document.createElement("canvas");c.width=128;c.height=64;
    const g=c.getContext("2d");
    for(let i=0;i<12;i++) { g.globalAlpha=.13;g.beginPath();g.roundRect(3+i,3+i,122-2*i,58-2*i,15-i);g.fill(); }
    const flat=new THREE.PlaneGeometry(1,1);flat.rotateX(-Math.PI/2);
    const mesh=batch("under",flat,new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),color:0,opacity:.72,transparent:true,
      depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),MOST);
    mesh.renderOrder=1;
    return mesh;
  }
  // The light of the headlamps on the road: two soft cones that widen and fade.
  function beamBatch() {
    if(batches.beams) return batches.beams;
    const c=document.createElement("canvas");c.width=64;c.height=32;
    const g=c.getContext("2d"), image=g.createImageData(64,32);
    for(let j=0;j<32;j++) for(let i=0;i<64;i++) {
      const u=(63.5-i)/64, v=(j+.5)/16-1, wide=.16+.5*u;   // u: from the bumper outwards
      const cone=o=>Math.exp(-Math.pow((v-o)/wide,2)*2);
      const k=(cone(-.26)+cone(.26))*smooth(0,.16,u)*Math.pow(1-u,1.4)*smooth(1,.72,Math.abs(v));
      const q=(j*64+i)*4;
      image.data[q]=image.data[q+1]=image.data[q+2]=Math.min(255,k*300);image.data[q+3]=255;
    }
    g.putImageData(image,0,0);
    const flat=new THREE.PlaneGeometry(1,1);flat.rotateX(-Math.PI/2);
    const mesh=batch("beams",flat,new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),color:new THREE.Color(.2,.165,.11),
      transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,
      polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}),MOST);
    mesh.renderOrder=1;
    return mesh;
  }
  // Brake lights, tail lights and headlamps. More than 1 is brighter than white paint, so the lamps glow.
  const red=new THREE.Color(3,.09,.05), dim=new THREE.Color(.95,.025,.018), white=new THREE.Color(3.4,3.1,2.5);
  function lampBatch() {
    if(batches.lamps) return batches.lamps;
    const mesh=batch("lamps",new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial(),MOST*4);
    mesh.setColorAt(0,red);
    return mesh;
  }

  // ---------- one vehicle ----------
  // shape: {near,mid,far,length,half,front,back,track,wheel,radius,lamps,bus}
  // front and back are the distances of the axles from the middle. Only buses have a `mid`; their `near` shows when v.open.
  const shapes=new Map();
  function shape(name,car) {
    let got=shapes.get(name);
    if(got) return got;
    const build=far=>{ const m=new Builder();maltaCars.body(m,car,far);return m.geometry(); };
    shapes.set(name,got={...maltaCars.chassis(car),...(car.bus?maltaBuses.geometries(maltaBuses.TYPES[car.type]):{near:build(LOW),far:build(true)})});
    return got;
  }
  function create(shape) {
    const mesh=new THREE.Mesh(shape.near,MAT);
    mesh.receiveShadow=true;
    scene.add(mesh);
    const v={mesh,shape,length:shape.length,wheels:[],x:0,y:0,z:0,dx:1,dz:0,ry:0,v:0,turn:0,rolled:0,
      braking:false,fresh:true,rise:0,riseV:0,climb:0,pitch:0,pitchV:0,roll:0,rollV:0,push:0,was:0,wasY:0};
    for(const front of [true,false]) for(const side of [-1,1])
      v.wheels.push({front,side,u:front?-shape.front:shape.back,r:shape.radius,x:0,y:0,z:0});
    fleet.add(v);
    return v;
  }
  function remove(v) { scene.remove(v.mesh);fleet.delete(v); }

  // Place the vehicle with its front and back axle on two points of its path.
  // (hx,hz) is the direction of the path under the front axle.
  function place(v,fx,fz,bx,bz,hx,hz,dt) {
    const s=v.shape,len=Math.hypot(fx-bx,fz-bz)||1,dx=(fx-bx)/len,dz=(fz-bz)/len,t=s.back/(s.front+s.back);
    const X=lerp(bx,fx,t),Z0=lerp(bz,fz,t);
    if(!v.fresh) v.rolled+=(X-v.x)*dx+(Z0-v.z)*dz;
    v.x=X;v.z=Z0;v.dx=dx;v.dz=dz;v.ry=Math.atan2(dx,dz);
    // Every tyre finds its own height. Local +z is the left-hand side.
    let mean=0,nose=0,left=0;
    for(const w of v.wheels) {
      const side=w.side*s.track;
      w.x=X-dx*w.u+dz*side;w.z=Z0-dz*w.u-dx*side;
      const y=w.ground=maltaPavements.floor(w.x,w.z,groundH(w.x,w.z));   // a kerb or a raised pavement counts too
      mean+=y/4;nose+=(w.front?y:-y)/2;left+=w.side*y/2;
    }
    const up=nose/(s.front+s.back), lean=left/(2*s.track);
    v.y=mean+up*(s.back-s.front)/2;
    // The path under the front wheels gives the steering angle.
    const angle=Math.atan2(hz*dx-hx*dz,hx*dx+hz*dz);
    v.turn+=(clamp(-angle,-.62,.62)-v.turn)*(v.fresh?1:ease(9,dt));
    sway(v,dt);
    v.up=up;v.lean=lean;v.yaw=Math.atan2(dz,-dx);
    v.mesh.position.set(v.x,v.y+v.rise,v.z);
    v.mesh.rotation.set(-Math.atan(lean)+v.roll,v.yaw,-Math.atan(up)+v.pitch,"YXZ");
    // The axles tilt with the road. What is left between the road and that
    // plane is taken up by the springs, so the tyre always touches.
    base.setFromEuler(euler.set(-Math.atan(lean),v.yaw,-Math.atan(up),"YXZ"));
    for(const w of v.wheels) {
      const side=w.side*(s.track+.012);
      at.set(w.u,w.r,side).applyQuaternion(base);
      const plane=v.y-up*w.u+lean*side;
      w.x=v.x+at.x;w.z=v.z+at.z;w.y=v.y+at.y+w.ground-plane;
    }
    v.fresh=false;
  }
  // A damped spring for the nose, the sides and the height of the body.
  // About 1.4 swings a second; it settles after one.
  function sway(v,dt) {
    if(v.fresh || dt<=0) { v.was=v.v;v.wasY=v.y;v.climb=0;return; }
    const soft=v.shape.bus?1.5:1, K=77/soft, D=6.6/Math.sqrt(soft);
    v.push+=((v.v-v.was)/dt-v.push)*ease(14,dt);v.was=v.v;
    const bend=v.v*v.v*Math.tan(v.turn)/(v.shape.front+v.shape.back);   // sideways acceleration, to the left
    const nose=clamp(v.push,-8,5)*-.0046*soft, side=clamp(bend,-5,5)*-.0085*soft;
    const steps=Math.max(1,Math.ceil(dt/.012)), h=dt/steps;
    // Where the slope changes, the wheels follow at once and the body later.
    const climb=(v.y-v.wasY)/dt;
    v.riseV=clamp(v.riseV-.6*(climb-v.climb),-.35,.35);v.climb=climb;v.wasY=v.y;
    for(let i=0;i<steps;i++) {
      v.pitchV+=(K*(nose-v.pitch)-D*v.pitchV)*h;v.pitch+=v.pitchV*h;
      v.rollV+=(K*(side-v.roll)-D*v.rollV)*h;v.roll+=v.rollV*h;
      v.riseV+=(-K*v.rise-D*v.riseV)*h;v.rise=clamp(v.rise+v.riseV*h,-.045,.045);
    }
  }

  // ---------- drawing ----------
  function write(mesh,x,y,z,q) { if(mesh.count<mesh.instanceMatrix.count) mesh.setMatrixAt(mesh.count++,matrix.compose(at.set(x,y,z),q,size)); }
  function draw() {
    for(const k in batches) batches[k].count=0;
    if(!fleet.size) { for(const k in batches) batches[k].visible=false;return; }
    const p=RIG.position, near=Math.min(46,RN*1.05);
    for(const v of fleet) {
      const d=Math.hypot(v.x-p.x,v.z-p.z), s=v.shape;
      v.mesh.visible=!v.hidden && d<RF*1.05;
      if(!v.mesh.visible) continue;
      v.mesh.geometry=v.open || d<near && !s.mid?s.near:d<near?s.mid:s.far;
      v.mesh.castShadow=d<30;
      base.setFromEuler(euler.set(-Math.atan(v.lean),v.yaw,-Math.atan(v.up),"YXZ"));
      const wheels=wheelBatch(s.wheel);
      for(const w of v.wheels) {
        // The far side uses the same wheel turned round, so it spins the other way.
        const turned=(v.rolled/w.r)%TAU;
        steer.setFromAxisAngle(Y,(w.front?v.turn:0)+(w.side<0?Math.PI:0));
        spin.setFromAxisAngle(Z,w.side<0?-turned:turned);
        write(wheels,w.x,w.y,w.z,steer.premultiply(base).multiply(spin));
      }
      if(d<90) {
        size.set(s.length+.5,1,s.half*2+.5);
        write(shadowBatch(),v.x,v.y+.018,v.z,base);
      }
      const night=U.uNight.value>.35;
      if((v.braking || night) && d<RF*.9) {
        const mesh=lampBatch();
        v.mesh.updateMatrix();spin.setFromRotationMatrix(v.mesh.matrix);
        for(const side of [-1,1]) for(const [u,y,z,a,b,c,front] of s.lamps) {
          if(front && !night) continue;
          at.set(u,y,side*z).applyMatrix4(v.mesh.matrix);size.set(a,b,c);
          mesh.setColorAt(Math.min(mesh.count,MOST*4-1),front?white:v.braking?red:dim);
          write(mesh,at.x,at.y,at.z,spin);
        }
      }
      if(night && d<90) {
        // The patch follows the road ahead, not the slope that the car stands on.
        const nose=s.length/2, x=v.x+v.dx*nose, z=v.z+v.dz*nose, X=x+v.dx*BEAM, Z0=z+v.dz*BEAM;
        const from=groundH(x,z), to=groundH(X,Z0);
        base.setFromEuler(euler.set(-Math.atan(v.lean),v.yaw,-Math.atan((to-from)/BEAM),"YXZ"));
        size.set(BEAM,1,s.half*2+2.6);
        write(beamBatch(),(x+X)/2,(from+to)/2+.03,(z+Z0)/2,base);
      }
      size.set(1,1,1);
    }
    for(const k in batches) {
      const mesh=batches[k];
      mesh.visible=mesh.count>0;
      mesh.instanceMatrix.needsUpdate=true;
      if(mesh.instanceColor) mesh.instanceColor.needsUpdate=true;
    }
  }
  ON.draw.push(draw);
  return {shape,create,remove,place};
})();
