// The bus lines of Malta and Gozo: which streets they take, where they stop and where they end. From transit.json.gz,
// which tools/build-malta-transit.py makes from OpenStreetMap. Fetched once the game runs.
"use strict";
const maltaLines=(()=>{
  const CELL=64, cells=new Map(), stopCells=new Map(), uses=[];   // uses: for each road [line, metres from its start]
  let data=null, request=null;
  const stops=[], lines=[], roads=[];
  const keyAt=(x,z)=>Math.floor(x/CELL)*100003+Math.floor(z/CELL);
  const put=(map,k,v)=>{ const list=map.get(k);if(!list) map.set(k,[v]);else if(list.at(-1)!==v) list.push(v); };
  function load() {
    return request ||= fetch("/world/malta/transit.json.gz?v=1").then(r=>{ if(!r.ok) throw new Error("bus lines "+r.status);return r.arrayBuffer(); })
      // a server may have unpacked it already
      .then(b=>new Uint8Array(b)[0]===31?new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).json():new Response(b).json())
      .then(read).catch(e=>{ request=null;throw e; });
  }
  function read(d) {
    for(const [i,[x,z,name,place,shelter]] of d.stops.entries()) {
      stops.push({i,x:x/10,z:z/10,name,place,shelter:!!shelter,calls:[]});
      put(stopCells,keyAt(x/10,z/10),stops[i]);
    }
    for(const flat of d.roads) {
      const pts=[];
      let x=0,z=0,s=0;
      for(let i=0;i<flat.length;i+=2) { const a=flat[i]/10,b=flat[i+1]/10;if(i) s+=Math.hypot(a,b);x+=a;z+=b;pts.push([x,z,s]); }
      const n=roads.push({pts,length:s})-1;
      uses.push([]);
      for(let i=1;i<pts.length;i++) {
        const [a,b]=pts[i-1],[c,e]=pts[i],m=Math.ceil(Math.hypot(c-a,e-b)/20)||1;
        for(let k=0;k<=m;k++) put(cells,keyAt(lerp(a,c,k/m),lerp(b,e,k/m)),n);
      }
    }
    for(const [number,from,to,place,parts,calls] of d.lines) {
      const line={id:lines.length,number,from,to,place,parts,raw:calls,path:null,length:0};
      for(const r of parts) { uses[r].push([line,line.length]);line.length+=roads[r].length; }
      for(let i=0;i<calls.length;i+=2) stops[calls[i]].calls.push([line,i/2]);
      lines.push(line);
    }
    data=true;
  }
  // The points of a whole line with the metres from its start, and its stops. Made when a bus needs it
  function unroll(line) {
    if(line.path) return line;
    const p=line.path=[];
    for(const r of line.parts) for(const [x,z] of roads[r].pts) {
      const l=p.at(-1), d=l?Math.hypot(x-l[0],z-l[1]):0;
      if(!l || d>.05) p.push([x,z,l?l[2]+d:0]);
    }
    line.length=p.at(-1)[2];
    let least=0;
    line.calls=[];
    for(let i=0;i<line.raw.length;i+=2) {
      const stop=stops[line.raw[i]], about=line.raw[i+1], at=nearest(line,stop.x,stop.z,Math.max(least,about-60),about+60) ?? about;
      line.calls.push({stop,at:least=Math.max(least,at)});
    }
    return line;
  }
  // The metre between a and b where the line comes closest to (x, z)
  function nearest(line,x,z,a,b) {
    const p=line.path;
    let best=1e9,at=null;
    for(let i=Math.max(1,index(p,a));i<p.length && p[i-1][2]<=b;i++) {
      const [u,v,s]=p[i-1],[c,d,e]=p[i],l=e-s||1,t=clamp(((x-u)*(c-u)+(z-v)*(d-v))/(l*l),0,1),off=Math.hypot(x-u-t*(c-u),z-v-t*(d-v));
      if(off<best && s+t*l>=a-1) { best=off;at=s+t*l; }
    }
    return at;
  }
  function index(p,s) {   // the first point beyond s
    let a=0,b=p.length-1;
    while(a<b) { const m=(a+b)>>1;if(p[m][2]<=s) a=m+1;else b=m; }
    return a;
  }
  // Where the line is after s metres. It runs straight on before its start and after its end
  function at(line,s,out={}) {
    const p=line.path,i=clamp(index(p,s),1,p.length-1),[a,b,e]=p[i-1],[c,d,f]=p[i],t=(s-e)/(f-e);
    out.x=a+(c-a)*t;out.z=b+(d-b)*t;
    return out;
  }
  // Lines that pass within r metres: [{line, at}]
  function near(x,z,r=120) {
    if(!data) return [];
    const found=new Map(), n=Math.ceil(r/CELL);
    for(let i=-n;i<=n;i++) for(let j=-n;j<=n;j++) for(const k of cells.get(keyAt(x+i*CELL,z+j*CELL))||[]) {
      if(found.has(k)) continue;
      found.set(k,null);
      const {pts}=roads[k];
      for(let q=1;q<pts.length;q++) {
        const [a,b,s]=pts[q-1],[c,d,e]=pts[q],l=e-s||1,t=clamp(((x-a)*(c-a)+(z-b)*(d-b))/(l*l),0,1),off=Math.hypot(x-a-t*(c-a),z-b-t*(d-b));
        if(off<r && !(found.get(k)?.off<off)) found.set(k,{off,at:s+t*l});
      }
    }
    const out=new Map();
    for(const [k,hit] of found) if(hit) for(const [line,start] of uses[k])
      if(!(out.get(line)?.off<hit.off)) out.set(line,{line,off:hit.off,at:start+hit.at});
    return [...out.values()];
  }
  function stopsNear(x,z,r) {
    const out=[], n=Math.ceil(r/CELL);
    for(let i=-n;i<=n;i++) for(let j=-n;j<=n;j++) for(const s of stopCells.get(keyAt(x+i*CELL,z+j*CELL))||[])
      if(Math.hypot(s.x-x,s.z-z)<r) out.push(s);
    return out.sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z));
  }
  const order=n=>parseInt(n.replace(/\D/g,""),10)+(/^\D/.test(n)?1000:0);
  // What leaves from a stop: one entry for each number and destination, by number
  function departures(stop) {
    const seen=new Map();
    for(const [line,i] of stop.calls) {
      if(i>=line.raw.length/2-1) continue;   // it ends here
      const k=line.number+">"+line.place+line.to, had=seen.get(k);
      if(!had || line.raw.length-2*i>had.line.raw.length-2*had.i) seen.set(k,{line,i});
    }
    return [...seen.values()].sort((a,b)=>order(a.line.number)-order(b.line.number) || a.line.number.localeCompare(b.line.number));
  }
  // The name on the front of the bus. The towns without their article, as people say them in English
  const plain=place=>place.replace(/ \(.*/,"").replace(/^(Ħal |Ħ'|(Ħad|Ħaż|Tas|Il|Is|Iż|Ir|In|It|Ix|Id|Iċ|L)-)/,"").replace(/^I(?=m[^aeiou])/,"").replace(/^./,c=>c.toUpperCase());
  const ENDS=[[/^Airport/,"Airport"],[/^Sptar/,"Mater Dei Hospital"],[/^Vapur/,"Mġarr Harbour"],[/^Ċirkewwa/,"Ċirkewwa Ferry"],[/Park & Ride/,"Pembroke P&R"]];
  const towards=line=>line.name ||= ENDS.find(([is])=>is.test(line.to))?.[1] || plain(line.place || line.to);
  return {load,near,at,unroll,stopsNear,departures,towards,plain,stops,lines,get ready() { return !!data; }};
})();
