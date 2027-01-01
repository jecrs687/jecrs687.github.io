// Emma as a passenger of a bus or a ship. He walks about, sits down and looks round in the coordinates of whatever
// carries him, and is put into the world from there. While aboard this is the DRIVE of engine/hooks.js.
// A carrier: { kind, mesh, walk(x, z, y): height of the floor or null, seats: [{x, y, z, a}], taken(seat), box: the room that
// the camera stays in, [x0, x1, y0, y1, z0, z1], or null, blocks(x, y, z), far: how far back the camera stands outside,
// pace, motor(), act(), actText(), moved(me), left() }. All places in the carrier's own axes; `a` is the way a seat faces.
"use strict";
const aboard=(()=>{
  const me={x:0,y:0,z:0,a:0}, eye={x:0,y:0,z:0}, at=new THREE.Vector3(), from=new THREE.Vector3(), look=new THREE.Vector3();
  let on=null, seat=null, sat=0, yaw=0, outside=false, sway=0;
  const yawOf=c=>c.mesh.rotation.y;
  const world=(p,out)=>out.set(p.x,p.y,p.z).applyMatrix4(on.mesh.matrix);
  function board(carrier,x,z,y=0) {
    if(DRIVE.now) DRIVE.leave();
    act(null);
    on=carrier;seat=null;sat=0;outside=false;
    on.mesh.updateMatrix();
    yaw=yawOf(on);
    Object.assign(me,{x,z,y:on.walk(x,z,y)??y,a:rotY-yaw});Object.assign(eye,me);
    speed=vy=0;flying=swimming=false;
    DRIVE.enter(ride);
    document.body.classList.add("aboard");
    place();
  }
  // Out through a door: to (x, y, z) in the world, looking along ry
  function leave(x,y,z,ry) {
    if(!on) return;
    DRIVE.leave();
    RIG.position.set(x,standAt(x,z,y),z);
    rotY=heading=ry;speed=vy=0;
    MV.vx=MV.vz=0;MV.safe=null;
  }
  DRIVE.leave=(before=>()=>{
    const was=DRIVE.now===ride && on;
    before();
    if(!was) return;
    on=null;seat=null;
    EMMA.root.visible=true;EMMA.root.position.set(0,0,0);
    document.body.classList.remove("aboard");
    was.left?.();
  })(DRIVE.leave);
  function place() {
    world(me,at);
    RIG.position.copy(at);
    rotY=yaw+me.a;
  }
  function sit(s) { seat=s;me.a=s.a ?? -Math.PI/2;view.az=yaw+me.a+Math.PI;view.el=.24; }
  function stand() {
    // into the aisle beside the seat
    const s=seat;seat=null;
    for(let r=0;r<2.4;r+=.1) for(const [dx,dz] of [[0,-Math.sign(s.z)||1],[-1,0],[0,Math.sign(s.z)||-1],[1,0]]) {
      const x=s.x+dx*r,z=s.z+dz*r,y=on.walk(x,z,s.y-.43);
      if(y!==null && Math.abs(y-s.y+.43)<.5) return Object.assign(me,{x,y,z});
    }
  }
  const freeSeat=()=>{
    let best=null,least=3.2;
    for(const s of on.seats) {
      const d=Math.hypot(s.x-me.x,s.z-me.z,(s.y-.43-me.y)*2);
      if(d<least && !on.taken?.(s)) { best=s;least=d; }
    }
    return best;
  };
  const ride={
    name:"Passenger", get kind() { return on?.kind; }, camH:1.1, passenger:true,
    move(dt,{x,y,push,go,run}) {
      on.mesh.updateMatrix();
      const now=yawOf(on), turned=turnTo(yaw,now);
      yaw=now;view.az+=turned;
      let v=0;
      if(go) {
        if(seat) stand();
        const f=facing(),c=Math.cos(f),s=Math.sin(f);
        heading=Math.atan2(x*c+y*s,-x*s+y*c);
        const a=heading-yaw, want=push*(run?1.9:1)*(on.pace||1.9);
        speed+=(want-speed)*ease(9,dt);
        me.a+=turnTo(me.a,a)*ease(12,dt);
        const d=speed*dt, X=me.x+Math.sin(a)*d, Z=me.z+Math.cos(a)*d;
        // slides along whatever is in the way
        for(const [u,w] of [[X,Z],[X,me.z],[me.x,Z]]) {
          const h=on.walk(u,w,me.y);
          if(h===null || Math.abs(h-me.y)>.46) continue;
          v=Math.hypot(u-me.x,w-me.z)/Math.max(dt,1e-4);me.x=u;me.z=w;me.to=h;break;
        }
      }
      speed=go?Math.min(speed,v+.4):Math.max(0,speed-9*dt);
      if(seat) { const k=ease(7,dt);me.x+=(seat.x-me.x)*k;me.z+=(seat.z-me.z)*k;me.y+=(seat.y-.43-me.y)*k;speed=0; }
      else { const h=on.walk(me.x,me.z,me.y);if(h!==null) me.y+=(h-me.y)*ease(14,dt); }
      sat+=((seat?1:0)-sat)*ease(7,dt);
      flying=swimming=false;vy=0;air=0;
      place();
      settleBody(dt);
      on.motor?.();
      on.moved?.(me);   // may let him off
    },
    pose(P,t) {
      const k=sat;
      EMMA.root.position.set(0,.036*k,0);
      EMMA.root.rotation.set(0,rotY,0);
      if(k<.01) return;
      rideLegs(P,k,-1.46,1.42,.06);
      rideMix(P,k,-.62,.06,-.72,.3,.5);
      P.headY=(P.headY||0)*(1-k*.3);
    },
    jump() { if(!on) return;if(seat) stand();else { const s=freeSeat();if(s) sit(s);else say2("There is no free seat here."); } },
    jumpWord:()=>seat?"Stand":"Sit",
    act:()=>on?.act(), actWord:()=>on?.actText()||"",
    look() { outside=!outside;view.now=outside?4:1; },
    camera,
  };
  // Inside, the camera stays in the cabin; with no room behind Emma it looks through his eyes. Outside it follows the whole vehicle
  function camera(dt,snap) {
    const c=on, m=c.mesh, still=calm || OPT.still;
    const k=snap?1:ease(10,dt);
    for(const q of ["x","y","z"]) eye[q]+=(me[q]-eye[q])*k;
    const el=clamp(view.el,-.7,1.1), ce=Math.cos(el), dx=Math.sin(view.az)*ce, dy=Math.sin(el), dz=Math.cos(view.az)*ce;
    let d;
    if(outside) {
      from.set(c.middle||0,c.top||2,0).applyMatrix4(m.matrix);
      Object.assign(view,{x:from.x,y:from.y,z:from.z});
      const e=clamp(el,.05,1.1), cf=Math.cos(e);
      d=Math.max(3,Math.min(sight(view.az,e,c.far,0),c.far));
      view.now=snap?d:view.now+clamp((d-view.now)*ease(5,dt),-30*dt,16*dt);
      cam.position.set(from.x+Math.sin(view.az)*cf*view.now,Math.max(from.y+Math.sin(e)*view.now,groundH(from.x+Math.sin(view.az)*cf*view.now,from.z+Math.cos(view.az)*cf*view.now)+.4,.4),from.z+Math.cos(view.az)*cf*view.now);
      cam.lookAt(from);
    } else {
      const h=lerp(1.2,1.32,sat), want=c.box?lerp(2.5,1.9,sat):Math.min(view.d,5);
      // the arm in the vehicle's own axes
      const s=Math.sin(yaw),q=Math.cos(yaw),lx=dx*q-dz*s,lz=dx*s+dz*q, ex=eye.x,ey=eye.y+h,ez=eye.z;
      d=want;
      if(c.box) {
        const [x0,x1,y0,y1,z0,z1]=c.box, edge=(p,v,a,b)=>v>1e-4?(b-p)/v:v<-1e-4?(a-p)/v:99;
        d=Math.max(0,Math.min(d,edge(ex,lx,x0,x1),edge(ey,dy,y0,y1),edge(ez,lz,z0,z1)));
      }
      if(c.blocks) for(let u=.3;u<d;u+=.2) if(c.blocks(ex+lx*u,ey+dy*u,ez+lz*u)) { d=Math.max(0,u-.3);break; }
      if(d<.62) d=0;
      view.now=snap || d===0?d:view.now+(d-view.now)*ease(d<view.now?14:4,dt);
      look.set(ex,ey,ez).applyMatrix4(m.matrix);
      Object.assign(view,{x:look.x,y:look.y-h,z:look.z});
      const n=view.now;
      cam.position.set(look.x+dx*n,look.y+dy*n,look.z+dz*n);
      if(n<.05) { cam.position.x-=Math.sin(view.az)*.06;cam.position.z-=Math.cos(view.az)*.06; }   // the eyes, not the back of the head
      cam.lookAt(cam.position.x-dx,cam.position.y-dy+.03,cam.position.z-dz);
      if(!still && c.box) { sway+=((c.shake?.()||0)-sway)*ease(6,dt);cam.rotateZ(sway); }
    }
    EMMA.root.visible=outside || view.now>.45;
    const f=outside?46:(cam.aspect<.7?68:cam.aspect>1.9?50:56);
    if(Math.abs(f-cam.fov)>.02) { cam.fov=f;cam.updateProjectionMatrix(); }
    if(cam.view?.enabled) cam.clearViewOffset();
    cam.updateMatrixWorld();
    closeHole();
  }
  PAD.add({id:"act",text:()=>ride.actWord()||"Stop",key:"KeyE",when:()=>!!on && !!ride.actWord(),down:()=>ride.act(),
    icon:"M12 2a7 7 0 0 0-7 7v5l-2 3v1h18v-1l-2-3V9a7 7 0 0 0-7-7zm-2.5 17.500a2.500 2.500 0 0 0 5 0z"});
  PAD.add({id:"view",text:()=>outside?"Inside":"Outside",key:"KeyV",when:()=>!!on,down:()=>ride.look(),
    icon:"M12 5C6.500 5 2.500 9.500 1 12c1.500 2.500 5.500 7 11 7s9.500-4.500 11-7c-1.500-2.500-5.500-7-11-7zm0 11a4 4 0 1 1 0-8 4 4 0 0 1 0 8z"});
  ON.draw.push(()=>{ if(on) shade.visible=false; });
  return {board,leave,sit,get on() { return on; },get seat() { return seat; },me};
})();
