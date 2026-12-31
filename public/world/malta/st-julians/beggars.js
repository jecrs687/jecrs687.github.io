// Schreiber Street. The origin is the centre of the front threshold. All
// interior offsets, including the collision boxes, are in the pub's frame.
"use strict";
function buildBeggars(x, z, ry) {
  const y = groundH(x, z), h = 3.16, roof = h + 3.34;
  const at = (u, v) => {
    const [dx, dz] = turn(u, v, ry);
    return [x + dx, z + dz];
  };
  const block = (u, v, w, d, top, bottom = -.3, camera = false) =>
    W3D.block(...at(u, v), w, d, ry, y + bottom, y + top, camera);
  const lamp = (u, v, height, range, colour, power) => {
    const [X, Z] = at(u, v);
    W3D.lamp(X, y + height, Z, range, colour, power);
  };
  const [cx, cz] = at(0, -4.5);
  const room = { x: cx, z: cz, w: 3.5, d: 4.5, c: Math.cos(ry), s: Math.sin(ry), y, top: y + h, name: "Beggars Inn Pub" };
  ROOMS.push(room);
  block(0, -4.5, 7, 9, roof, h, true);
  townLid(room, cx, cz, ry, 7, 9, y + roof);
  block(0, -8.89, 7, .22, h, -.3, true);
  const sides = [-1, 1];
  for (const s of sides) {
    block(s * 3.39, -4.5, .22, 9, h, -.3, true);
    block(s * 2.3, -.11, 2.4, .22, .88, -.3, true);
    block(s * 2.3, -.11, 2.4, .22, 2.22, .88);
    lamp(s * 1.54, .51, 2.12, 3.6, "#ffd399", .85);
  }
  block(0, -.11, 7, .22, h, 2.22, true);
  block(-4.39,.29,1.78,.6,3.7,-.3,true);
  block(5.87,.24,4.68,.53,3.19,-.3,true);
  block(-2, -3.35, .74, 4.14, 1.025);
  block(-3.13, -3.35, .34, 4.2, 1);
  block(2.885, -3.33, .8, 4.14, .51);
  const booths = [-1.54,1.54];
  block(0,-8.32,6.28,.76,1.08);
  for (const u of booths) {
    block(u,-7.31,1.99,.87,.8);
    for (const d of [-.52,.52]) W3D.round(...at(u+d,-6.45),.21,.51,y);
  }
  const tables = [-2.23, -4.34], stools = [-1.83, -2.88, -3.93, -4.98];
  for (const v of tables) block(1.985, v, .86, 1.13, .78);
  for (const v of stools) W3D.round(...at(-1.27, v), .207, .74, y);
  lamp(-2.57, -3.25, 1.94, 4.3, "#372cff", 1.82);
  lamp(2.33, -3.24, 2.14, 4.65, "#9132ff", 1.44);
  lamp(1.5,-7.3,2.21,4.8,"#b369ff",1.9);
  lamp(-1.65,-7.43,2.13,4.5,"#fe5aa5",1.45);

  // Black fascia and chained blade sign from the Schreiber Street frontage.
  const ivory = "#ece0bf", black = "#121216", oak = "#34242a", brass = "#bca175";
  const label = (w,h,draw) => paintSign(w,h,g=>{
    g.fillStyle="#090910"; g.fillRect(0,0,w,h); g.fillStyle="#fdfdfa"; g.textAlign="center";
    const type=(line,x,y,max,size)=>{
      g.font="900 "+size+"px 'Arial Narrow',Helvetica,sans-serif";
      g.fillText(line,x,y,max);
    };
    draw(g,type);
  },.84);
  const board=label(512,136,(g,t)=>{
    t("P A C E V I L L E",256,24,113,19);
    t("BEGGAR’S INN",256,100,431,91);
    t("E S T .  1 9 8 9",256,126,113,18);
  });
  const blade=label(234,136,(g,t)=>{
    g.strokeStyle="#f4f6fa"; g.lineWidth=2;
    for (const x of [0,234]) for(const y of [0,136]){
      g.save(); g.translate(x,y); g.scale(x?-1:1,y?-1:1);
      for(const d of [7,10,13]) {
        g.beginPath(); g.moveTo(d,32); g.lineTo(d,d); g.lineTo(39,d); g.stroke();
      }
      for(let k=0;k<12;k++) g.strokeRect(27+k*5,23,3,7);
      g.restore();
    }
    g.beginPath(); g.arc(117,68,48,0,TAU); g.stroke();
    g.fillStyle="#090910";g.fillRect(12,44,210,48);
    g.fillStyle="#fff"; g.fillRect(12,43,210,2); g.fillRect(12,91,210,2);
    t("P A C E V I L L E",117,38,63,9); t("E S T .  1 9 8 9",117,107,53,9);
    t("BEGGAR’S",77,83,124,38); t("INN",199,83,43,38);
    const gradient=g.createLinearGradient(0,52,0,90);
    gradient.addColorStop(0,"#7cc8e8"); gradient.addColorStop(1,"#ff72ca");
    g.fillStyle=gradient;
    for (const x of [154,164]) {
      g.beginPath(); g.moveTo(x-11,49); g.lineTo(x+10,49); g.lineTo(x+6,86);
      g.lineTo(x-5,86); g.closePath(); g.fill(); g.stroke();
    }
  });
  const offers=["100","VODKA","SHOTS","200","VODKA","SHOTS","400","SHOTS","MIXERS"];
  const panels=Array.from({length:3},(_,i)=>label(94,136,(g,t)=>{
    for(const y of [4,129]) g.fillRect(11,y,72,2);
    offers.slice(i*3,i*3+3).forEach((line,j)=>t(line,47,41+40*j,83,42));
  }));
  const streetName=sign("TRIQ SCHREIBER",{w:256,h:64,bg:"#234674",fg:"#fcfbf5",border:"#fff",font:"Arial, sans-serif"});
  const exit = sign("EXIT", { w: 128, h: 64, fg: "#fff9ed", bg: "#ce1e32", glow: 1 });
  const menu = paintSign(288, 72, g => {
    g.fillStyle = "#19192a";
    g.fillRect(0, 0, 288, 72);
    g.textAlign = "center";
    for (const [i, lines] of [["PITCHERS", "Lemonade", "Citrus punch"], ["PINTS", "Cider", "Lager"], ["SHOTS", "Tequila", "Sambuca"]].entries()) {
      g.fillStyle = "#9392e5";
      g.fillRect(96 * i, 4, 2, 64);
      lines.forEach((line, j) => {
        g.fillStyle = j ? "#d2d3ff" : "#fff6c9";
        g.font = j ? "13px sans-serif" : "bold 15px sans-serif";
        g.fillText(line, i * 96 + 48, 20 + j * 20);
      });
    }
  }, .6);
  // Painted reflections keep the lettering legible without a second render.
  const mirror = paintSign(320, 80, g => {
    g.scale(1, 80 / 112);
    const gradient = g.createLinearGradient(0, 0, 85, 112);
    for (const [t, col] of [[0, "#524fb0"], [.3, "#1b1d36"], [.57, "#44387b"], [1, "#15162c"]]) gradient.addColorStop(t, col);
    g.fillStyle = gradient;
    g.fillRect(0, 0, 320, 112);
    g.fillStyle = "#888aff";
    g.fillRect(0, 43, 320, 3);
    for (let i = 0; i < 29; i++) {
      const x = i * 11 + 3, h = 8 + (i * 7) % 13;
      g.fillStyle = ["#765bbb", "#485ebb", "#3f3764"][i % 3];
      g.fillRect(x, 86 - h, 6, h);
      g.fillRect(x + 2, 80 - h, 2, 7);
    }
    g.fillStyle = "#16162c";
    g.fillRect(0, 86, 320, 26);
    g.fillStyle = "#f7f7ff";
    g.textAlign = "center";
    g.font = "900 43px 'Arial Black', sans-serif";
    g.fillText("BEGGAR’S INN", 160, 36, 278);
    g.transform(1, 0, -.56, 1, 0, 0);
    g.fillStyle = "rgba(211,209,255,.13)";
    for (const x of [76, 98, 283]) g.fillRect(x, 0, x === 98 ? 7 : 18, 112);
  }, .7);

  function canopy(M, fine) {
    // Four overlapping courses. The outermost tiles terminate on the hips.
    const courses = fine ? 4 : 1, columns = fine ? 33 : 5, sections=fine?6:2;
    for (let j=0;j<courses;j++) for(let i=0;i<columns;i++) {
      M.room((sections+1)*2,sections*6);
      const rgb=rgbOf(["#b5c1cb","#bec8cf","#adbac8","#c8cfd5"][(i+j*3)%4]);
      for (let k=0;k<=sections;k++) {
        const arch=.5-.5*Math.cos(TAU*k/sections), u=2*(i+k/sections)/columns-1;
        const first=M.n;
        for (const edge of [0,1]) {
          const t=(j+edge)/courses, x=u*(2.73+.77*t);
          const v=.66+.29*arch+.05*edge;
          M.v(x,3.58-t*.88+.047*arch+edge*.034,t*1.05,...rgb.map(c=>c*v),32);
        }
        if(k) {
          M.t(first-2,first-1,first); M.t(first-1,first+1,first);
        }
      }
    }
    M.box(7,.16,1.1,black,0,2.52,.54,{trim:2});
    M.beam([-3.48,2.66,1.04],[3.48,2.66,1.04],.065,"#282831");
    for(const s of sides) {
      M.beam([s*2.71,3.63,.01],[s*3.48,2.71,1.07],.084,"#a4adb4");
      M.box(.18,2.77,.18,black,s*3.32,0,.08,{trim:2});
      if (!fine) continue;
      M.beam([s*3.28,1.93,.09],[s*3.28,2.59,.98],.086,black);
      M.beam([s*3.25,1.96,.09],[s*2.73,2.59,.09],.075,black);
      M.box(.45,1.92,.071,black,s*3.21,.26,.22);
      for (let k=0;k<3;k++) M.sign(panels[(k+(s<0?1:0))%3],.42,.61,s*3.21,1.535-k*.62,.26);
      M.cyl(.049,.049,3.66,9,black,3.39*s,0,.28);
      M.cyl(.083,.09,.064,9,"#4a4b54",3.39*s,3.63,.28);
      // Lantern cages, frosted windbreak edges and a polished window rail.
      M.box(1.75,.03,.03,"#bcc9cc",s*2.1,1.5,.04);
      for (const dx of [1.26,2.96]) M.box(.019,.56,.019,"#c5d5d9",s*dx,.94,.045);
      const x=s*1.69;
      M.cyl(.19,.055,.135,4,black,x,2.33,.76);
      M.cyl(.077,.106,.21,7,"#ffe3b1",x,2.12,.76,{glow:ALWAYS});
      M.cyl(.068,.12,.065,4,black,x,2.06,.76);
      for (const a of sides) for (const b of sides)
        M.beam([x+a*.068,2.1,.76+b*.068],[x+a*.102,2.34,.76+b*.102],.013,black);
      M.halo(x,2.21,.82,.78,"#ffc781",.43);
    }
    M.box(2.69,.72,.092,black,0,2.105,1.087);
    M.sign(board,2.66,.696,0,2.118,1.138);
    if (!fine) return;
    M.box(.06,.055,1.86,black,-3.36,3.57,1.11);
    M.beam([-3.36,3.19,.27],[-3.36,3.58,1.15],.028,black);
    for (const v of [.88,1.84]) {
      M.box(.019,.34,.019,black,-3.36,3.24,v);
      for (let i=0;i<6;i++) M.box(.036,.029,.03,"#59565d",-3.36,3.26+i*.05,v);
    }
    M.box(.084,.82,1.42,black,-3.36,2.43,1.36);
    for(const s of sides) M.sign(blade,1.38,.79,-3.36+s*.047,2.445,1.36,{ry:s*Math.PI/2});
  }

  function street(M) {
    // The townhouse gate sits to the left. The Valentina frontage is on the right.
    M.box(1.76,3.79,.3,"#e0d3be",-4.39,-.07,.32,{trim:3});
    M.pane(1.28,1.6,"#59525b",-4.39,.015,.481);
    for(let i=-5;i<=5;i++){
      const dx=i*.111, y=1.5+Math.sqrt(.37-dx*dx);
      M.cyl(.017,.017,y,5,black,-4.39+dx,0,.55);
      M.cyl(.039,0,.103,5,black,-4.39+dx,y,.55);
    }
    for (let k=0;k<18;k++) {
      const pt=a=>[-4.39+.62*Math.cos(a),1.5+.63*Math.sin(a),.55];
      M.beam(pt(k*Math.PI/18),pt((k+1)*Math.PI/18),.031,black);
    }
    M.box(1.25,.07,.035,black,-4.39,.26,.55);
    M.sign(streetName,1.31,.32,-4.39,2.46,.483);
    M.box(4.68,3.19,.31,"#4f4958",5.87,0,.22,{trim:3});
    M.pane(4.19,2.52,"#594938",5.89,.07,.383,{trim:5});
    M.sign(valentina,4,.97,5.89,1.6,.39);
    for(const u of [3.8,4.6,5.88,7.16,7.98]) M.box(.06,2.55,.057,black,u,.045,.417);
    M.box(4.18,.069,.073,black,5.88,1.56,.41);
    for(const u of [5.78,5.98]) M.box(.034,.59,.054,brass,u,.63,.49);
    M.pane(5.93,1.43,"#374457",6.51,3.28,.19,{trim:5});
    for(let i=0;i<6;i++) M.box(.04,1.5,.042,"#92959c",3.55+i*1.18,3.25,.235);
    for(let i=-7;i<=7;i++) {
      M.box(1.13,.13,1.6,"#aeaaa7",i*1.14,-.084,1,{trim:3});
      M.box(1.13,.16,.17,"#d3d1c6",i*1.14,-.087,1.85);
    }
    for(let i=0;i<19;i++) M.floor(.022,.31,black,2.33+i*.042,.077,1.62);
  }

  function shell(M, fine) {
    M.box(7, roof - h - .12, 9, "#d1bc9e", 0, h, -4.5, { trim: 3 });
    M.box(7.12, .12, 9.12, "#efe6cf", 0, roof - .12, -4.5, { trim: 3 });
    if (fine) {
      M.box(7.03, .092, 9.04, "#af9b7e", 0, roof - .24, -4.5, { trim: 3 });
      M.box(7.04, .105, .13, "#e9d6b4", 0, 3.31, .058, { trim: 3 });
    }
    M.box(7, h, .22, "#705743", 0, 0, -8.89, { trim: 3 });
    M.box(7, h - 2.22, .22, black, 0, 2.22, -.11, { trim: 2 });
    for (const s of sides) {
      M.box(.22, h, 8.56, "#978270", s * 3.39, 0, -4.5, { trim: 3 });
      M.box(2.4, .88, .22, "#49464b", s * 2.3, 0, -.11, { trim: 1 });
      M.box(2.16, .078, .34, black, s * 2.22, .88, -.11, { trim: 2 });
      M.box(.145, 2.57, .27, black, s * 1.155, 0, -.095, { trim: 2 });
      M.box(.135, 1.36, .21, black, s * 3.31, .91, -.117);
      M.box(1.53, 1.83, .14, "#fbf2e0", s * 1.71, 3.96, 0);
      M.pane(1.33, 1.61, "#6c8697", s * 1.71, 4.07, .083, { trim: 5 });
      M.box(1.71, .095, .34, "#eee0c2", s * 1.71, 3.91, .083);
      if (!fine) continue;
      M.box(.052, 1.64, .06, ivory, s * 1.71, 4.07, .1);
      M.box(1.36, .052, .06, ivory, s * 1.71, 5.23, .1);
      M.box(1.7, .1, .22, "#eadcbe", s * 1.71, 5.79, .036, { trim: 3 });
      M.box(.18, .17, .215, "#f0e0bd", s * 1.71, 5.706, .062, { tx: 1.32, trim: 3 });
      const drop = s < 0 ? .535 : .208;
      M.pane(1.322, drop, "#ae9a7f", s * 1.71, 5.677 - drop, .096);
      // Staggered blocks of pale limestone set into the low walls.
      for (let j = 0; j < 3; j++) for (let i = 0; i < 5 + j % 2; i++) {
        const start = Math.max(0, i - .5 * (j % 2)), end = Math.min(5, i + 1 - .5 * (j % 2));
        const width = .414 * (end - start), u = s * (1.29 + .207 * (start + end));
        M.box(width - .016, .272, .08 + .013 * ((j + i) % 3), ["#696973", "#68646a", "#56535c", "#757483"][(i + 3 * j) % 4], u, .014 + j * .286, 0, { tx: .94, trim: 3 });
      }
    }
    canopy(M, fine);
    if (fine) street(M);
    else M.box(6.52, 2.18, .08, "#282039", 0, 0, -1.5);
  }

  function bar(M) {
    const steel = "#a1a6b8", blue = "#5054ff";
    M.box(.33, 2.33, 4.17, black, -3.13, 0, -3.35);
    M.box(.62, .945, 4.04, "#412626", -2, 0, -3.35, { trim: 2 });
    M.box(.74, .08, 4.14, "#745856", -2, .945, -3.35, { trim: 3 });
    M.box(.026, .046, 4.06, blue, -1.672, .873, -3.35, { glow: ALWAYS });
    M.box(.04, .04, 3.98, brass, -1.54, .207, -3.35);
    for (let i = 0; i < 5; i++) {
      const v = -1.377 - i * .985;
      M.box(.063, .79, .07, oak, -1.674, .07, v);
      M.box(.173, .036, .036, brass, -1.616, .207, v);
    }
    for (const v of stools) {
      M.cyl(.173, .115, .042, 10, black, -1.27, .025, v);
      M.cyl(.036, .036, .63, 8, steel, -1.27, .065, v);
      M.cyl(.174, .19, .082, 12, "#65263d", -1.27, .658, v);
      M.cyl(.18, .18, .023, 12, brass, -1.27, .658, v);
    }
    M.box(.083, .66, 2.65, black, -2.748, 2.24, -3.33);
    M.sign(menu, 2.51, .592, -2.697, 2.274, -3.33, { ry: Math.PI / 2 });
    for (const side of sides) M.box(.035, .36, .035, black, -2.755, 2.83, -3.33 + side * 1.16);
    const liquids = ["#95602f", "#437357", "#a0b5ce", "#843636", "#402c24"];
    for (let row = 0; row < 3; row++) {
      const a = .95 + row * .44;
      M.box(.245, .049, 4.02, steel, -2.877, a, -3.35);
      M.box(.02, .026, 4, blue, -2.75, a, -3.35, { glow: ALWAYS });
      for (let i = 0; i < 21; i++) {
        const v = -1.495 - i * .185, b = .18 + .014 * ((i * 5 + row) % 6), colour = liquids[(i + 2 * row) % 5];
        M.cyl(.059, .051, b, 6, colour, -2.88, a + .05, v);
        M.cyl(.051, .021, .04, 6, colour, -2.88, a + b + .05, v);
        M.cyl(.021, .021, .064, 6, i % 3 ? colour : brass, -2.88, a + b + .09, v);
        M.pane(.085, .079, i % 4 ? "#d9c59e" : "#852929", -2.823, a + .101, v, { ry: Math.PI / 2 });
      }
    }
    for (const v of [-2.37, -2.62]) {
      M.cyl(.04, .04, .29, 8, brass, -2.078, 1.025, v);
      M.box(.196, .056, .065, brass, -2.122, 1.287, v);
      M.cyl(.024, .036, .15, 6, black, -2.12, 1.337, v);
      M.cyl(.014, .014, .067, 6, steel, -2.206, 1.234, v);
    }
    M.box(.36, .12, .4, black, -2.03, 1.025, -4.81);
    M.box(.12, .22, .35, black, -2.03, 1.14, -4.81);
    M.pane(.285, .138, "#9bcebf", -1.961, 1.18, -4.81, { ry: Math.PI / 2, glow: NIGHT });
    M.box(.35, .02, .55, "#b1a6af", -1.92, 1.025, -3.79);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) {
      const u = -2.027 + j * .105, v = -3.969 + i * .12;
      M.cyl(.035, .044, .083, 7, (i + j) % 2 ? "#efad47" : "#e87c56", u, 1.045, v);
      M.cyl(.044, .044, .012, 7, "#d0dcf8", u, 1.128, v);
    }
  }

  // Wall lighting and seating based on the venue's December 2026 posts.
  function neon(top,script,colour) {
    return paintSign(240,94,g=>{
      g.fillStyle="#442640"; g.fillRect(0,0,240,110);
      g.shadowColor=colour; g.shadowBlur=12; g.textAlign="center";
      g.font="bold 56px sans-serif"; g.lineWidth=2; g.strokeStyle="#ffefff";
      g.strokeText(top,106,53,198);
      g.font="italic bold 48px Georgia, serif"; g.fillStyle=colour;
      g.fillText(script,138,87,193);
      g.shadowBlur=3; g.fillStyle="#fff4ff"; g.fillText(script,138,87,193);
    },.93);
  }
  const vip=neon("VIP","lounge","#ba88ff"), vibes=neon("good","vibes","#ff5abc");
  const valentina=sign("Valentina",{w:218,h:56,font:"cursive",fg:"#fff4cf",bg:"#855d47",glow:.7});
  const angel=paintSign(226,212,g=>{
    g.fillStyle="#10201b"; g.fillRect(0,0,226,212);
    for(let i=0;i<1500;i++) {
      g.fillStyle=["#284736","#346330","#203126","#122b20"][i%4];
      g.beginPath(); g.ellipse(226*hash2(i,17),212*hash2(i,18),6,2.8,i,0,TAU);g.fill();
    }
    g.lineJoin="round";g.lineWidth=5;g.shadowBlur=13;
    function tube(path,colour) {
      g.shadowColor=g.strokeStyle=colour;
      g.stroke(path);g.stroke(path);g.lineWidth=2;g.strokeStyle="#fffeee";g.stroke(path);g.lineWidth=5;
    }
    const halo=new Path2D();halo.arc(113,72,49,2.91,TAU+.225);
    tube(halo,"#fff142");
    for (const side of sides) {
      g.save(); g.translate(113,0);g.scale(side,1);
      tube(new Path2D("M 20 103 Q 46 77 55 99 Q 72 128 99 124 Q 92 139 76 138 Q 74 151 54 144 Q 49 158 23 138"),"#9586ff");
      g.restore();
    }
    tube(new Path2D("M 100 76 H 126 V 99 H 146 V 117 H 126 V 170 H 100 V 117 H 80 V 99 H 100 Z"),"#fff383");
  },.87);
  function garland(M,length,height,depth) {
    for (let j=-8;j<=8;j++) {
      const u=j*length/17, drop=.10+.38*hash2(j,2);
      M.box(.009,drop,.009,"#593f34",u,height-drop,depth);
      for(let i=0;i<2;i++) {
        const a=height-drop+i*drop*.66;
        M.box(.025,.046,.025,"#ffbc69",u,a,depth,{glow:ALWAYS});
        M.halo(u,a,depth+.014,.172,"#ffaf4a",.8);
      }
    }
  }
  function lounge(M) {
    // Twin booths flank a clear central aisle all the way to the banquette.
    const vinyl="#251e2a", steel="#9c959b";
    M.box(6.24,.45,.73,vinyl,0,.03,-8.32);
    for (let j=-6;j<=6;j++) {
      M.box(.467,.69,.17,"#332334",j*.476,.45,-8.56,{tz:.72});
      M.box(.466,.103,.585,"#463344",j*.476,.41,-8.235);
    }
    for (const u of booths) {
      M.box(1.97,.078,.87,"#312b31",u,.71,-7.31,{trim:3});
      M.box(1.94,.019,.842,"#635058",u,.787,-7.31,{trim:3});
      for (const dx of [-.78,.78]) {
        M.box(.064,.69,.56,black,u+dx,.025,-7.31);
        M.box(.32,.033,.66,steel,u+dx,.025,-7.31);
      }
      for (const dx of [-.52,.52]) {
        M.box(.4,.064,.39,vinyl,u+dx,.453,-6.45);
        for (const side of sides) {
          M.box(.025,.44,.318,black,u+dx+.162*side,.028,-6.45);
          M.box(.35,.021,.02,steel,u+dx,.17,-6.45+.149*side);
        }
      }
      M.box(.726,.028,.43,"#bc6c39",u,.81,-7.31,{trim:2});
      for(let i=-3;i<=3;i++) for(let j=-1;j<=1;j++) {
        const xx=u+i*.093, zz=-7.31+j*.108;
        M.cyl(.031,.041,.081,7,["#ef4a62","#f78f22","#e7bb33"][j+1],xx,.84,zz);
        M.cyl(.041,.041,.009,7,"#ece2dd",xx,.919,zz);
      }
      M.beam([u-1.48,1.16,-8.65],[u+1.48,3.05,-8.65],.074,black);
    }
    M.sign(vip,1.27,.59,1.03,1.49,-8.525);
    M.sign(vibes,1.24,.57,-1.07,2.16,-8.525);
    M.halo(1.08,1.89,-8.41,1.71,"#a16aff",.49);
    M.halo(-1.05,2.36,-8.41,1.91,"#fc43ab",.52);
    garland(M,6.32,2.99,-8.47);
    for(const s of sides) {
      M.beam([3.16*s,1.05,-7.99],[3.16*s,3,-5.52],.075,black);
      M.beam([3.16*s,1.05,-.55],[3.16*s,3,-2.87],.075,black);
    }
    M.box(.12,2.95,1.64,black,-3.12,.03,-6.48);
    for(let i=-8;i<=8;i++) M.box(.053,2.84,.049,"#47354b",-3.036,.034,-6.48+i*.094);
    M.sign(angel,1.48,1.4,-2.976,1.14,-6.48,{ry:Math.PI/2});
    M.halo(-2.86,1.91,-6.48,1.46,"#afa6ff",.53);
    garland(M,6.28,2.51,.51);
  }

  function inside(M) {
    M.floor(6.62, 8.83, "#54454a", 0, .025, -4.39, { trim: 3 });
    for (let i = 1; i < 15; i++) M.floor(6.56, .015, "#322c30", 0, .031, -.586 * i);
    for (let i = -5; i <= 5; i++) M.floor(.014, 8.76, "#322c30", i * .59, .032, -4.395);
    M.box(6.59, .056, 8.65, "#211e2e", 0, h - .056, -4.5);
    for (const v of [-1.01, -5.81, -8.515]) M.box(6.57, .105, .14, black, 0, h - .16, v);
    for (const s of sides) {
      M.box(.055, 3.1, 8.59, "#8b7184", s * 3.257, 0, -4.5);
      M.box(.07, .91, 8.59, black, s * 3.216, 0, -4.5, { trim: 2 });
      M.box(.1, .088, 8.55, oak, s * 3.205, .91, -4.5, { trim: 2 });
      M.box(.083, .036, 8.54, s > 0 ? "#ae63ff" : "#5462ff", s * 3.19, 2.94, -4.5, { glow: ALWAYS });
      M.halo(s * 2.85, 2.57, -3.44, 2.46, "#605aff", .33);
    }
    M.box(6.6, 3.1, .063, "#a78899", 0, 0, -8.759);
    for (const u of [-3.08,0,3.08]) M.box(.114,3.08,.103,black,u,0,-8.682);
    M.box(6.4,.095,.134,black,0,1.13,-8.665);
    M.sign(exit, .49, .245, 0, 2.31, -.236, { ry: Math.PI });
    M.box(4.31, 1.8, .083, black, 3.17, 1.019, -3.335, { ry: -Math.PI / 2 });
    M.sign(mirror, 4.14, 1.55, 3.116, 1.154, -3.335, { ry: -Math.PI / 2 });
    for (const v of [-1.03, -5.64]) {
      M.box(.09, 2.96, .135, oak, 3.146, 0, v, { trim: 2 });
      M.box(.17, .324, .16, "#ffd094", 3.017, 1.947, v, { glow: ALWAYS });
      M.halo(2.91, 2.08, v, .6, "#f6ac73", .48);
    }
    for (const v of tables) {
      M.box(.75, .46, 2.061, "#241b28", 2.884, .028, v);
      M.box(.17, .601, 2.061, "#322038", 3.132, .48, v);
      M.box(.64, .099, 2.061, "#473447", 2.817, .44, v);
      M.cyl(.241, .241, .036, 12, black, 1.985, .031, v);
      M.cyl(.051, .051, .672, 8, brass, 1.985, .068, v);
      M.box(.86, .071, 1.13, "#40383c", 1.985, .709, v, { trim: 2 });
      for (const s of sides) {
        M.cyl(.093, .093, .007, 10, ivory, 1.985, .783, v + s * .292);
        M.cyl(.048, .066, .172, 9, "#cc832f", 1.985, .79, v + s * .292);
        M.cyl(.066, .065, .025, 9, "#ffebbf", 1.985, .962, v + s * .292);
      }
    }
    bar(M);
    lounge(M);
  }
  W3D.put(x, z, M => { shell(M, true); inside(M); }, M => shell(M, false), { y, ry });
}
// Triq Schreiber. The hotel frontage is modelled in the same local frame as
// the pub, facing the street. The side wing turns along the corner.
function schreiberStreet(x,z,ry) {
  function at(u,v) {
    const [dx,dz]=turn(u,v,ry);
    return [x+dx,z+dz];
  }
  const [hx,hz]=at(-23,-4.5), y=groundH(hx,hz);
  const iron="#292733", trim="#ad9575", stone="#c2ae89", charcoal="#42383b";
  const panel=sign("ALEXANDRA",{w:228,h:76,sub:"HOTEL",fg:"#fff8e8",bg:"#211f26",glow:.79,font:"Arial, sans-serif"});
  const entrance=sign("TRATTORIA",{w:202,h:60,bg:"#f2dba8",fg:"#302525",glow:.78,font:"Georgia, serif"});
  function wing(m,near,w) {
    const n=Math.round(w/3.2), bay=w/n;
    m.box(w,25.4,7,stone,0,-2,-4.4,{trim:3});
    m.box(w,.31,8,"#cfbca1",0,23.41,-3.9);
    m.box(w,.49,7.44,iron,0,5.23,-4.1);
    m.box(w,.15,7.77,trim,0,5.71,-4.1);
    m.box(w,5.67,.53,charcoal,0,-.45,-.61);
    for(let i=0;i<n;i++){
      const u=(i+.5)*bay-w/2;
      m.pane(bay-.28,4.89,"#302439",u,.17,-.312,{trim:5});
      m.box(.24,17.86,1,stone,u-bay*.5,5.71,-.45,{trim:3});
      m.box(bay-.23,.14,.62,trim,u,3.01,-.27);
      if(near) {
        for(const d of [-.74,0,.74]) m.box(.057,2.93,.065,iron,u+d,.09,-.28);
        m.pane(bay-.32,.31,"#ffc071",u,2.46,-.241,{glow:NIGHT});
        if (!(i%2)){
          m.box(.88,.59,.48,"#dbccad",u,5.87,-.31);
          for(let j=0;j<5;j++)m.pane(.7,.051,iron,u,5.95+j*.09,-.055);
        }
      }
      for(let j=0;j<5;j++){
        const a=5.89+j*3.47;
        m.pane(bay-.38,3.16,"#8e603c",u,a,-.862);
        m.pane(1.65,2.34,"#354358",u,a+.16,-.83,{trim:5});
        m.box(bay,.19,1.18,"#c9b389",u,a,-.4);
        m.box(bay,.067,.091,iron,u,a+1.08,.094);
        if(!near) continue;
        m.pane(1.66,.6,"#ffae54",u,a+2.52,-.81,{glow:NIGHT});
        for(let b=0;b<10;b++) m.box(.032,.84,.039,iron,u+bay*((b+.5)/10-.5),a+.21,.09);
        m.box(.065,2.35,.05,trim,u,a+.15,-.76);
        m.box(.22,.054,.27,"#ffce6d",u,a+3.25,-.42,{glow:ALWAYS});
        if((i+j)%3) m.halo(u,a+2.82,-.27,1.84,"#ff8831",.37);
      }
    }
  }
  // It runs on to Church Street, as the aerial photo shows.
  const [fx,fz]=at(-26,-.56);
  W3D.put(fx,fz,m=>wing(m,true,30),m=>wing(m,false,30),{y,ry});
  W3D.block(...at(-26,-4.74),30,7.8,ry,y-2,y+23.72);
  // A shallow angled bay with the hotel name and awning over the corner.
  const [ax,az]=at(-42.62,-2.21), turnAngle=ry-Math.PI/4;
  W3D.block(ax,az,4.55,1.15,turnAngle,y-2,y+23.6);
  const step=groundH(...at(-42.62,-1.2))-y;
  W3D.put(ax,az,m=>{
    m.box(4.72,25.6,5,stone,0,-2,-2.5,{trim:3});
    m.box(4.9,.21,5.18,trim,0,23.62,-2.5);
    m.pane(4.41,5.32-step,"#231f25",0,step,.01,{trim:5});
    m.sign(panel,4.34,1.41,0,4.26,.05);
    for(const s of [-1,1]){
      m.box(.24,3.32-step,.31,iron,1.75*s,step,.12);
      m.box(.12,2.61-step,.13,iron,.64*s,step,.12);
      m.cyl(.29,.39,.62,9,trim,s*1.84,step-.04,.73);
      m.blob(.51,.65,.53,"#365531",s*1.84,step+1.1,.73);
    }
    m.box(4.67,.3,1.07,"#edd8ad",0,2.85,.46);
    m.sign(entrance,2.81,.39,0,2.79,1.017);
    for(let i=0;i<5;i++){
      const a=6.32+i*3.47;
      m.pane(1.62,2.37,"#44505a",0,a,.023,{trim:5});
      m.box(2.19,.17,.91,"#c9b390",0,a,.35);
      for(let j=-6;j<=6;j++) m.box(.035,.84,.035,iron,j*.165,a+.17,.75);
      m.box(2.13,.07,.067,iron,0,a+1,.75);
    }
  },m=>m.box(4.72,25.6,5,stone,0,-2,-2.5),{y,ry:turnAngle});
  const [sx,sz]=at(-44.23,-7.06);
  W3D.put(sx,sz,m=>wing(m,true,6.6),m=>wing(m,false,6.6),{y,ry:ry-Math.PI/2});
  W3D.block(...at(-42.55,-7.06),3.44,6.6,ry,y-2,y+23.7);
  for (const u of [-14,-22,-30,-38,-42]){
    const [a,b]=at(u,.22);
    W3D.lamp(a,y+2.42,b,6,"#ffa856",1.55);
  }
  // The crossings at both ends. The map has the one at Church Street.
  for(const [X,Z] of [[40842.8,19650.7],at(31,4.5)]){
    W3D.put(X,Z,m=>{
      for(let j=-3;j<=3;j++) {
        const v=j*.6, [a,b]=turn(0,v,ry);
        m.floor(2.38,.33,"#eae4d8",0,groundH(X+a,Z+b)-m.y+.046,v);
      }
    },null,{ry});
  }
}
