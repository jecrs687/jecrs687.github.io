// One local scene for the statuary and water. The centre of the surveyed
// plaza is the origin so narrow highlights retain sub-centimetre precision.
"use strict";
const tritonWater=(()=>{
  const x0=42316.3,z0=22686.4;
  let group,metal,clock;
  function bronze(){
    const m=new Builder();
    for(let i=0;i<3;i++)vallettaSights.triton(m,true,i);
    // Lathe the entire underside through the axis. Circular beads on the
    // rolled edge and fluted shading pick up the sun at shallow angles.
    const n=128;
    const profile=[[0,6.514],[.34,6.541],[1.22,6.645],[2.37,6.86],
      [2.47,6.879],[2.496,6.91],[2.502,6.95],[2.48,6.993],[2.435,7.005],[2.395,6.97]];
    const base=m.n;
    m.room(n*profile.length,n*profile.length*6);
    for(let j=0;j<profile.length;j++) {
      const [r,h]=profile[j];
      for(let i=0;i<n;i++) {
        const a=TAU*i/n, v=base+j*n+i,k=base+j*n+(i+1)%n;
        const light=.85+.038*Math.sin(48*a)+.1*hash2(i,11);
        m.v(r*Math.cos(a),h,r*Math.sin(a),95*light,125*light,108*light);
        if(j) {m.t(v-n,v,k);if(j>1)m.t(v-n,k,k-n);}
      }
    }
    const geo=m.geometry();
    geo.computeVertexNormals();
    const color=new Float32Array(m.n*3);
    for(let i=0;i<m.n;i++)for(let j=0;j<3;j++)
      color[i*3+j]= .82*(m.col[i*4+j]/255)**2.2;
    geo.setAttribute("color",new THREE.BufferAttribute(color,3));
    geo.deleteAttribute("col");geo.deleteAttribute("lit");
    metal=new THREE.MeshStandardMaterial({vertexColors:true,metalness:.44,roughness:.56,side:THREE.DoubleSide});
    metal.onBeforeCompile=s=>{
      s.uniforms.grain=U.uGrain;
      s.uniforms.night=U.uNight;
      s.vertexShader='varying vec3 bronzePoint;\n'+s.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nbronzePoint=position;');
      s.fragmentShader='varying vec3 bronzePoint;uniform sampler2D grain;uniform float night;\n'+
        s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 q=bronzePoint.xz+.58*bronzePoint.y;
        vec3 pits=texture2D(grain,q*.49).rgb;
        float patina=texture2D(grain,q*.027).g;
        float seam=texture2D(grain,vec2(q.x,.17*q.y)*.13).b;
        float oxidation=smoothstep(.28,.71,.48*patina+.37*seam+.15*pits.g);
        diffuseColor.rgb*=mix(vec3(1.34,.79,.53),vec3(.79,1.32,1.29),oxidation)*(.74+.52*pits.b);
        `).replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=clamp(.33+.24*oxidation-.26*(pits.b-.5),.16,.72);`)
        .replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        // Diffuse light reflected off the water onto the sheltered dish.
        float bowl=smoothstep(6.48,6.58,bronzePoint.y);
        float grazing=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
        float beads=smoothstep(.62,.79,pits.b+.18*(pits.g-.5));
        totalEmissiveRadiance+=(1.-night)*vec3(.52,.74,.69)*
          ((.042+.18*grazing)*(.56+.95*oxidation)+beads*(.058+.23*grazing)*(1.-.68*bowl));
        totalEmissiveRadiance+=vec3(.089,.109,.076)*bowl*(1.-night)*(.83+.45*pits.g);
        totalEmissiveRadiance+=night*vec3(.19,.136,.064)*(.7+.35*oxidation);`);
    };
    const mesh=new THREE.Mesh(geo,metal);
    mesh.castShadow=mesh.receiveShadow=mesh.userData.still=true;
    return mesh;
  }

  // Time of flight T is chosen so gravity contributes 4*rise*t*(1-t)
  // for normalised time t. Aeration increases towards the impact point.
  function streams(){
    const positions=[],motion=[],data=[],idx=[],drops=[],flight=[],rates=[];
    const rand=mulberry32(251959);
    function jet(a,start,end,y,h,rise,radius,kind,count){
      const first=positions.length/3,n=kind===1?13:28;
      const T=Math.sqrt(8*rise/9.81),seed=rand(),sn=Math.sin(a),cs=Math.cos(a);
      for(let j=0;j<=n;j++){
        const t=j/n,d=lerp(start,end,t),v=lerp(y,h,t)+4*rise*t*(1-t);
        for(const side of [-1,1]){
          positions.push(d*sn,v,d*cs);
          motion.push((end-start)*sn,h-y+4*rise*(1-2*t),(end-start)*cs,side);
          data.push(t,T,seed,radius);
        }
        if(j) {const k=first+j*2;idx.push(k-2,k-1,k,k,k-1,k+1);}
      }
      for(let j=0;j<count;j++){
        const impact=j<count*(kind===0?.46:.27);
        const angle=a+(rand()-.5)*(kind===2?.21:impact?.081:.019),offset=rand()-.5;
        const r0=impact?end:start;
        const r1=impact?end+offset*.95:end+offset*(kind===2?.58:.21);
        const arc=impact?.046+rand()**2*(kind===0?.59:.29):rise*(.94+.11*rand());
        drops.push(r0*Math.sin(angle),impact?h:y,r0*Math.cos(angle));
        flight.push(r1*Math.sin(angle),h,r1*Math.cos(angle),arc);
        rates.push(rand(),Math.sqrt(9.81/(8*arc)),.011+rand()**3*(kind===2?.046:impact?.064:.03),offset);
      }
    }
    for(let i=0;i<32;i++){
      const a=i*TAU/32;
      jet(a,14.89,7.82,.714,3.205,1.41+.09*rand(),.035,0,LOW?54:141);
      jet(a,8.66,9.99,2.52,1.032,.39+.07*rand(),.027,1,LOW?11:28);
      // Inward nozzles meet above the central axis, with a lower outward fan.
      jet(a,1.57,-1.54+.17*rand(),7.03,7.03,3.84+.22*rand(),.016,2,LOW?39:92);
      jet(a,1.89,3.12+.25*rand(),7.03,5.59,2.7+.28*rand(),.011,2,LOW?17:39);
    }
    // Fine droplets scatter off the inner ledge. The broad, dim spray
    // breaks up the skyline of the wet slab even at shallow eye heights.
    for(let i=0;i<(LOW?896:2400);i++) {
      const a=(i%32+rand()*.8-.4)*TAU/32, sn=Math.sin(a),cs=Math.cos(a);
      const arc=.17+.74*rand()**2, r=7.74+.28*rand();
      drops.push(r*sn,3.21,r*cs);
      flight.push(sn*(r+1.22*rand()),3.21,cs*(r+1.22*rand()),arc);
      rates.push(rand(),Math.sqrt(9.81/(8*arc)),.199+.369*rand(),1+rand());
    }
    // Overlapping low-opacity spray at the upper jet crossover. Unlike
    // the narrow ballistic streams this layer is carried downwind.
    for(let i=0;i<(LOW?190:410);i++) {
      const a=rand()*TAU,sn=Math.sin(a),cs=Math.cos(a);
      const arc=3.64+.38*rand();
      drops.push(sn*1.5,7.03,cs*1.5);
      flight.push(-sn*1.41,7.03,-cs*1.41,arc);
      rates.push(rand(),Math.sqrt(9.81/(8*arc)),.325+.205*rand(),2+rand());
    }
    const attr=(v,n)=>new THREE.Float32BufferAttribute(v,n);
    const geo=new THREE.BufferGeometry();
    geo.setIndex(idx);geo.setAttribute("position",attr(positions,3));
    geo.setAttribute("motion",attr(motion,4));geo.setAttribute("flow",attr(data,4));
    const uniforms={time:clock,night:U.uNight,sun:U.uSun};
    const material=new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms,
      vertexShader:`
        uniform float time;
        attribute vec4 motion,flow;
        varying vec4 water;
        void main(){
          float t=flow.x;
          vec4 p=modelViewMatrix*vec4(position,1.);
          vec3 v=mat3(modelViewMatrix)*motion.xyz;
          if(position.y>7.){
            float drift=smoothstep(7.,11.,position.y);
            p.x+=drift*(.085*sin(time*.94)+.058*sin(time*2.1+flow.z*7.));
          }
          vec2 side=normalize(vec2(-v.y,v.x)+vec2(.00001,0.));
          float life=time/flow.y-t;
          float noise=sin(life*53.+flow.z*81.)+.39*cos(life*113.+flow.z*18.);
          float r=flow.w*(1.-.24*t+.23*noise);
          float w=max(r,.00095*-p.z);
          p.xy+=side*(w*motion.w+.032*noise*t*t+.009*noise*t);
          water=vec4(motion.w,t,life+flow.z,r/w*(1.+.36*(1.-smoothstep(3.,5.,position.y)))*(1.-.58*smoothstep(7.11,10.6,position.y)));
          gl_Position=projectionMatrix*p;
        }`,
      fragmentShader:`
        uniform float night;uniform vec3 sun;
        varying vec4 water;
        void main(){
          float f=water.z;
          float bright=.47+.32*sin(81.*f)+.21*sin(f*319.);
          float specular=.5+.5*sin(119.*f+2.8*sin(271.*f));
          float breakup=smoothstep(.012,.29,water.y);
          float drops=mix(.52+.48*bright,smoothstep(.24,.74,bright),breakup);
          drops*=.68+.32*smoothstep(-.75,.72,sin(356.*f)+.32*sin(f*149.));
          drops=mix(drops,.14+.3*bright+.39*specular,smoothstep(.28,.97,water.y));
          float edge=1.-smoothstep(.16,1.,abs(water.x));
          vec3 color=mix(vec3(.64,.77,.82),vec3(1.),bright);
          color=mix(color,vec3(.97,.81,.59),night);
          float sparkle=smoothstep(.54,.92,(viewMatrix*vec4(sun,0.)).z*-1.);
          gl_FragColor=vec4(color,min(.96,edge*drops*water.w*(.49+.19*bright+.37*sparkle)));
        }`
    });
    const mesh=new THREE.Mesh(geo,material);
    mesh.renderOrder=3;group.add(mesh);
    const particles=new THREE.BufferGeometry();
    particles.setAttribute("position",attr(drops,3));
    particles.setAttribute("flight",attr(flight,4));particles.setAttribute("rates",attr(rates,4));
    particles.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,5,0),18);
    const foam=new THREE.ShaderMaterial({
      uniforms,transparent:true,depthWrite:false,
      vertexShader:`
        uniform float time;
        attribute vec4 flight,rates;
        varying float opacity;
        void main(){
          float t=fract(time*rates.y+rates.x);
          float haze=step(.9,rates.w),crown=step(2.,rates.w);
          float scatter=rates.w-haze-crown;
          vec3 p=mix(position,flight.xyz,t);
          p.y+=4.*flight.w*t*(1.-t);
          p.xz+=vec2(.12,.038)*scatter*sin(t*3.14159);
          p.x+=smoothstep(8.,11.,p.y)*(.14*sin(time*.94)+scatter*.42+.75*crown*t*t);
          vec4 v=modelViewMatrix*vec4(p,1.);
          float width=1040.*rates.z/max(.5,-v.z);
          gl_PointSize=clamp(width,1.,5.4+haze*16.+crown*6.);
          opacity=smoothstep(.01,.2,t)*min(.76,width*.7)*(.48+.5*t)*mix(1.,mix(.195,.12,crown),haze);
          gl_Position=projectionMatrix*v;
        }`,
      fragmentShader:`
        varying float opacity;
        uniform float night;
        void main(){
          vec2 p=gl_PointCoord-.5;
          float a=exp(-12.*dot(p,p))*(1.-smoothstep(.14,.25,dot(p,p)));
          gl_FragColor=vec4(mix(vec3(.855,.91,.975),vec3(.99,.79,.56),night),a*opacity);
        }`
    });
    const mist=new THREE.Points(particles,foam);
    mist.renderOrder=4;group.add(mist);
  }
  // The outer basin shares the sea's slope map. The desktop reflection
  // pass clips at this waterline when close to the square.
  function pool(){
    const geo=new THREE.RingGeometry(10.44,15.218,192);
    geo.rotateX(-Math.PI/2);
    geo.translate(0,.622,0);
    const mat=new THREE.ShaderMaterial({
      uniforms:{waves:U.uWave,mirror:U.uMirror,mirrorVP:U.uMirrorVP,
        enabled:U.uPoolMirror,night:U.uNight,sun:U.uSun,time:clock},
      vertexShader:`
        varying vec3 local,world;
        void main(){
          local=position;
          world=(modelMatrix*vec4(position,1.)).xyz;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        uniform float time,enabled,night;
        uniform sampler2D waves,mirror;
        uniform mat4 mirrorVP;
        uniform vec3 sun;
        varying vec3 local,world;
        void main(){
          vec3 eye=normalize(cameraPosition-world);
          float r=length(local.xz);
          vec2 p=local.xz;
          vec2 a=texture2D(waves,p*.21+.024*time).rg-.5;
          vec2 b=texture2D(waves,p.yx*.44-.021*time+.017*a).gr-.5;
          vec2 offset=a*.6+b*.4;
          float shallow=smoothstep(10.43,11.81,r)*(1.-smoothstep(14.85,15.25,r));
          float k=mod(atan(p.y,p.x)+.098175,.19635)-.098175;
          float distanceToJet=length(vec2(k*r,r-14.89));
          offset+=.19*sin(distanceToJet*30.-8.*time)*exp(-distanceToJet*1.65)*normalize(p);
          vec3 n=normalize(vec3(offset.x*.41,1.,offset.y*.41));
          vec3 ray=reflect(-eye,n);
          float fresnel=.035+.57*pow(1.-max(dot(n,eye),0.),4.);
          vec3 reflection=mix(vec3(.31,.27,.19),vec3(.39,.62,.81),smoothstep(-.02,.24,ray.y));
          if(enabled>.5){
            vec4 q=mirrorVP*vec4(world,1.);
            vec2 uv=.5+.5*q.xy/q.w+offset*.061;
            if(min(uv.x,uv.y)>.0 && max(uv.x,uv.y)<1.) reflection=texture2D(mirror,uv).rgb;
          }
          float light=pow(max(dot(sun,ray),0.),310.);
          float caustic=pow(max(.0,1.-abs(a.x-b.y)*3.),5.)*smoothstep(.017,.19,eye.y);
          float edge=1.-smoothstep(14.45,15.19,r+.26*a.x);
          float bed=step(10.69,r+.072*b.x);
          float sparkle=smoothstep(.47,.56,abs(b.x)+.54*abs(a.y));
          vec3 floorTint=mix(vec3(.035,.19,.22),vec3(.308,.71,.804),.32+.68*shallow);
          float backlight=smoothstep(.15,.83,dot(ray.xz/max(.01,length(ray.xz)),sun.xz));
          float wetStone=smoothstep(.16,.55,eye.y);
          vec3 bedLight=floorTint*(1.14+.24*offset.y+.23*caustic)+.48*wetStone;
          vec3 rgb=mix(bedLight,reflection,fresnel)+backlight*.37*pow(1.-max(0.,eye.y),3.);
          rgb*=mix(vec3(.074,.4,.46),vec3(1.),.1+.9*edge*bed);
          rgb+=vec3(.26,.34,.36)*sparkle*caustic;
          rgb+=vec3(.08,.19,.24)*pow(max(0.,offset.x+.5),9.);
          rgb=mix(rgb,rgb*vec3(.23,.86,1.12)+vec3(.016,.073,.12),night);
          gl_FragColor=vec4(rgb+light*1.9*(1.-night),1.);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }`
    });
    group.add(new THREE.Mesh(geo,mat));
  }
  // Once built it is kept: building its shaders again on every visit took 20 ms.
  function clear(){ if(group)scene.remove(group); }
  function update(x,z){
    if((x-x0)**2+(z-z0)**2>174**2)return clear();
    if(group){scene.add(group);return;}
    clock={value:4.3};
    group=new THREE.Group();
    group.position.set(x0,groundH(x0,z0),z0);
    group.add(bronze());
    streams();
    pool();
    scene.add(group);
  }
  ON.draw.push((dt,t)=>{
    if(!group?.parent)return;
    if(!calm && !OPT.still)clock.value=t;
    metal.envMapIntensity=U.uDay.value*.51;
    const d=Math.hypot(cam.position.x-x0,cam.position.z-z0);
    group.children[1].visible=d<108;
    group.children[2].visible=d<(LOW?44:79);
  });
  return {clear,update};
})();
