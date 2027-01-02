// Spinola Bay: the fishing quay, the boatyard under the terrace, the vaulted
// boathouses and the houses round the water. Plan coordinates are metres from
// (40700,20000). The quays and streets come from OpenStreetMap (December 2026),
// the outlines and heights of the houses and the ground from the official
// aerial photograph and laser survey of 2018, colours and façades from open
// photographs. Sources: docs/ST-JULIANS-BAYS.md.
"use strict";
const spinola = (() => {
  const X = 40700,
    Z = 20000,
    both = [-1, 1];
  const Q = 0.95,
    T = 2.05,
    CUBA = 6.2; // quay, restaurant terrace, café terrace
  const lime = "#d9bf8f",
    ochre = "#cfae76",
    pale = "#e9dcc0",
    iron = "#23272a",
    brick = "#b9a69b",
    concrete = "#c3b8a4",
    white = "#efebe2",
    glass = "#2c3b44",
    dark = "#15191c";

  // ---------- plan ----------
  // Edges that drop to the water, from the west side round to the boathouses.
  const shoreE = [[-13, 91.6], [-14, 89], [-21, 83], [-25, 77], [-25.3, 69.2]],
    loveWall = [[-31, 71], [-31, 76], [-33, 80.6], [-15.2, 93]];
  // Foot of the railing along the south side. The sea reaches this wall.
  const south = [[-15.2, 93], [-1, 92], [11, 86.6], [25, 81], [47, 81], [71, 94], [113, 122], [155, 159]],
    southSea = [...south, [155, 132], [113, 96], [71, 70], [25, 70], [0, 80], [-13, 91.6]];
  const shoreA = [[-25.3, 69.2], [-21.9, 60.6], [-18.7, 53.5], [-4.5, 40.3], [-1.2, 41.6], [5.3, 35.6], [0.1, 26.9]];
  const shoreB = [[4, 24.8], [7.8, 29.4], [10.7, 19]],
    shoreC = [
      [17.4, 19.9], [15.1, 26.8], [37.2, 25.3], [37.7, 16.4], [49.7, 15.6], [80.8, 16.5], [84.6, 17.3], [86.4, 19.8],
      [87.8, 23.3], [90, 22.8], [92.6, 14.6],
    ];
  const shoreD = [
    [100.6, 16.6], [97.6, 28.6], [99, 28.9], [101.4, 24.8], [106.2, 22.1], [112.2, 21.2], [120, 22.8], [128.5, 26.5],
    [136.2, 31.5], [139.4, 35.5], [143.4, 40.9], [150.5, 46.8], [156.4, 47.5], [196.7, 62.2],
  ];
  // Slipways: head left, head right, foot right, foot left.
  const slips = [
    [[-3.6, 20.6], [0.6, 18.2], [7.2, 30.3], [3.2, 33]], [[13.2, 6.9 + 3], [20.2, 11.4], [15.6, 25.2], [8.8, 25.6]],
    [[93.7, 11.2], [101.4, 12.4], [99, 27], [89.6, 25.4]],
  ];
  // Slip 2 leaves the yard between the arcade and the boats of San Giuliano.
  slips[1] = [[12.6, 12.8], [19.2, 13.8], [16.2, 23.4], [9.9, 22]];
  const wallWest = [[-31, 71], [-17, 32]],
    wallTop = [[-17, 32], [-12.5, 28.6]],
    wallEast = [[-12.5, 28.6], [-6.5, 4.7]];
  const yard = [
    [-29, 71], [-25.3, 69.2], [-21.9, 60.6], [-18.7, 53.5], [-4.5, 40.3], [-1.2, 41.6], [5.3, 35.6], [0.1, 26.9], [-3.6, 20.6],
    [0.6, 18.2], [4, 24.8], [7.8, 29.4], [10.7, 19], [12.6, 12.8], [19.2, 13.8], [17.4, 19.9], [15.1, 26.8], [37.2, 25.3],
    [37.7, 16.4], [38.4, 16.3], [38.4, 9.8], [18.2, 8.6], [17.6, 6.2], [11.5, 8], [-6.5, 4.7], [-12.5, 28.6], [-17, 32],
    [-31, 71],
  ];
  const love = [
    [-29, 71], [-25.3, 69.2], [-25, 77], [-21, 83], [-14, 89], [-13, 91.6], [-15.2, 93], [-33, 80.6], [-31, 76], [-31, 71],
  ];
  const north = [
    [38.4, 16.3], [49.7, 15.6], [80.8, 16.5], [84.6, 17.3], [86.4, 19.8], [87.8, 23.3], [90, 22.8], [92.6, 14.6], [93.7, 11.2],
    [101.4, 12.4], [100.6, 16.6], [97.6, 28.6], [99, 28.9], [101.4, 24.8], [106.2, 22.1], [112.2, 21.2], [120, 22.8],
    [122.5, 23.9], [125, 9], [121.3, 10.9], [88, 7.6], [88, 10.6], [72, 10], [38.4, 9.8],
  ];
  const east = [
    [122.5, 23.9], [128.5, 26.5], [136.2, 31.5], [139.4, 35.5], [143.4, 40.9], [150.5, 46.8], [156.4, 47.5], [196.7, 62.2],
    [199.4, 56.8], [159.6, 40.7], [160.2, 33.2], [168, 26.2], [153, 19.2], [146.8, 20], [139.6, 15.8], [137, 17], [125, 9],
  ];
  const terrace = [[18.2, 8.6], [38.4, 9.8], [72, 10], [88, 10.6], [88, 5], [57, 2], [46, -2], [36, -2.4], [17.8, 0.6]];
  const terraceLow = [[17.8, 0.6], [18.2, 8.6], [38.4, 9.8], [72, 10], [88, 10.6], [88, 5]];
  const cuba = [[-6.5, 4.7], [11.5, 8], [17.6, 6.2], [17.8, 0.6], [18.6, -3], [4, -6.2], [-5.3, -7.4]],
    cubaLow = [[-6.5, 4.7], [11.5, 8], [17.6, 6.2], [17.8, 0.6]];
  // The terrace on the roofs of the eastern boathouses. Its long side faces the quay.
  const boathouses = [
    [159.6, 40.6], [199.6, 56.8], [203, 50], [206.8, 42.7], [185, 32.7], [181, 32], [171, 29], [168, 26], [160, 33.5],
  ];
  const boatFront = [...boathouses.slice(-2), ...boathouses.slice(0, 2)];
  const seam = [[11.5, 8], [17.6, 6.2], [17.8, 0.6], [18.6, -1.4]]; // café wall against the terrace beside it
  const away = (line, x, z) => {
    let best = 1e9;
    for (let i = 1; i < line.length; i++) best = Math.min(best, segDist(x, z, line[i - 1], line[i]));
    return best;
  };
  const shores = [shoreA, shoreB, shoreC, shoreD, shoreE],
    sea = (x, z) => Math.min(...shores.map(s => away(s, x, z)));
  const nearSlip = (x, z) => slips.some(s => inPoly(s, x, z) || away([...s, s[0]], x, z) < 1);
  // Ground of the survey of 2018: a node every 6 m from (-190,-120), each letter
  // 0.35 m. Below the quays and the sea the land beside them carries on.
  const relief = [
    "prvwzywvvvrpoljihhheeed[OPPPJMSTRQQNNQQQQQQONMHLNPQQQPNMHD@;3,)))&&&&&&&",
    "sy{|}wvvvvspomjhhhfeedb]PQOSPTTTRQONNPPQPPNMLJHMNQQQQQOMJGC=5/+))(&&&&&&",
    "}||||yvvvvtopokhhheeed`^RSWYWVVTSQNNNKMMKLLKKIINNPQQQQQQNKF@:61,))(&&&&&",
    "}||||zvvvvspppkhhheddb_\\\\\\YYWVUTRONLLKKKKKKJHHJOQQQQQSSTRNID?:61,))(&&&&",
    "}}}}|{wvvuspomjghgdba__]\\ZXVUUTSQOLKKKKKKJIHGFILPQQQQQQSTQLHD?:61-))))))",
    "}}}|{yvvvusomkjghgcb___\\ZXUTTTTQQOKKKKJHHHHHFFIMPSTSTSSQSTQMID?:75-))***",
    "|||{{ytuvtqljjihhgb```\\ZXVTTTTSQQMIHHHHHHGHHDEIMPSSUTSQRTTTQMIDA><4-5656",
    "||||{wsvvspmljihhd___\\YXVTTTROQPMJHHHHHHFEEEBCFJMMGNMKNPSTTTRNJGD@99=<;;",
    "|||{ywvvuppmmkjgfe`_a\\YXUTTSPKLKJHGEFHHGEEEDBBCFHEADFHKNQSTTTROKFA<?BA@A",
    "}|{yxvvvqppnnmjedba`]ZZYUSSQLKKIHHFEECCCDDEBBBBCC@>@CFILNQSTTTROLKGDFFEF",
    "}}{xvvvsppppppjeb`__YWZWSQNMKKKHHHCBCBBBBBD@@ABBA?=?@DFHJLPSTTTSQPOJJKKK",
    "}}ywvvuppppppmhc___^YVVQONLKKKIHECBBBABAAAB@@@BB@>=?@@ACEHKOSTTTSRQPOOPP",
    "}}yxvvspppppojja`\\[[YVSQNNLKKJGDB@@@@@@@@@>=>?@A@@?@@@@>@CGKQTTRRSRRQQRR",
    "}}xwvvuppppphghh`YYUUTQQNNLKHFEB@@@@@@@?>======>>==@@@?==@CIKNRSRQQQQQPN",
    "}uuvvvvrpppmjigbba[TTRQQNNKJHFDA?@@@@@?======;;<<<=>?===?@@GIKMMINQQQQOO",
    "vsuvvuqpnnmkgcbba`]USQQQNKHGHF?===>===<===<:;:::::;<====?BBDCCFJJIRQPOML",
    "vsssspppnmlifec`][XTSQQPNGDBDE><=<::98679976789:::::;<==?ABBBBCEHIORNKHI",
    "ssssqppomkhgeda_[WVTSQPMKGB@@@;::87554444422345679:::::==?@@BBBCEGJJMKKL",
    "ssssspnmkjhecb_\\YVUSQQNHGEC@@?::853211220/../0024678:::;===?@ABBBCC@EGII",
    "qrssromllfedb`\\YYVTQQPKHFCA??<77631..000-*)+,,,-134578::<====>?@BBA??=AB",
    "pqssnmmmjeeba]\\YXUSQPKFFEE@<977753.)+-,.*'&'((().01345768;=====>?@?=<::=",
    "onsrmmljged`^\\[YVTQQOJDBAB=:65553('(*,,,)'&&&&&&&'),/342368:<=======;:<=",
    "nmpqmkjieea__\\ZXURPOLF@>??<74441)&&&&(++)&&&&&&&&&&'),.112479:;<==<<::<=",
    "mlmpmkhfebb_^\\[VTQNNKD=;<;95341*)&&&&&&((&&&&&&&&&&&&('(.114679:::::::<=",
    "ljkmmjhfdba^\\[ZURPNNIE=::952111('(&&&&&&&&&&&&&&&&&&&&&&&+0245789:::::::",
    "jjilkigecb_\\YXSQQNNJGD?<8621111&&&&&&&&&&&&&&&&&&&&&&&&&&&&-12577778::::",
    "jjhijhedb`]ZURQQNNMHEA>521/.//*&&&&&&&&&&&&&&&&&&&&&&&&&&&&(144456677887",
    "jigfifecb^ZUQNNNNNHD@?6//.....&&&&&&&&&&&&&&&&&&&&&&&&&&&&&(244444445232",
    "jigeecbb`\\WSPNNNNL??=8/-,,,-..&&&&&&&&&&&&&&&&&&&&&&&&&&&&&*4444441220.-",
    "jjjdbbbb^YTPNNNNNIA:4-,,,,,,,,(&&&&&&&&&&&&&&&&&&&&&&&&&&&&(441+2/,..,)(",
    "jjjcbbb`[VQNNNNNMG?2+*++*)++)**&&&&&&&&&&&&&&&&&&&&&&&&&&&&'42*&&&&)+(&&",
    "jjjga`_^YTONNNLKGD=0)))))))('((&&&&&&&&&&&&&&&&&&&&&&&&&&&&'3.&&&&&&''&&",
    "bejj___\\VQNNNLKIEA=/)))))))))'&&&&&&&&&&&&&&&&&&&&&&&&&&&&&&1'&&&&&&&&&&",
    "_]ab___^WQNNMKKGD@=1+)))))))))&&&&&&&&&&&&&&&&&&&&&&&&&&&&&&'&&&&&&&&&&&",
    "YZ\\\\____WOLKKKJCA?;,+)))))))))&&&&''&&&&&'&&&&&&&&&&&&&&&&&&&&&&&&&&&&&&",
    "_[\\\\]__]SKKKKKHB@=7,)))())))))'('('&&&&&&&('&&&&&&&&&&&&&&&&&&&&&&&&&&&&",
    "a_\\\\\\]]YPKKHIJE@@=/,)))&())))))))&&&&&&&&&&'('&&&&&&&&&&&&&&&&&&&&&&&&&&",
    "__\\\\\\[[VNKHHHGE@@9,,))(&&()))))))()('&&&&&&&()(&&&&&&&&&&&&&&&&&&&&&&&&&",
    "__\\\\ZYXRNIHHH@?:;6-+))(&&&()))))*1331.*''))(()))'&&&&&&&&&&&&&&&&&&&&&&&",
    "__\\\\YVVSNIHHD0-0341,))('&&&')*+-.147883,)))))))))(&&&&&&&&&&&&&&&&&&&&&&",
    "_\\Z\\[WUSOHHHC1.,,..+))))'&&&)+,../159;;4*))))))))))'&&&&&&&&&&&&&&&&&&&&",
    "aZZ\\[XVTTNEEE@9-,,+)))))'&&()+....-18>??:6.)))))))))'&&&&&&&&&&&&&&&&&&&",
    "^YYZWTTTTIEEEE?2-.+)))'&&&()*041/.,/8@DC@A:0)))))))))(&&&&&&&&&&&&&&&&&&",
    "YYYVSOPSREEDB@<41/*)))&&&))),37971/39BGFBBB=0)*,))))))(&&&&&&&&&&&&&&&&&",
    "YYWTQNJKHEDB?=9530))))(())),38<?>=??BGJHCDDD;+,,*))))))*'&&&&&&&&&&&&&&&",
    "YYVROLHEDEB@=:860*))))))*118AEGFGHIHKKKKIHGEE8,.2)))))))+(&&&&&&&&&&&&&&",
    "YWTPMJFCBB@>;:93-)))+)++268@LPMIKMMNNLKJKKJHGD;A<,)))))))+)&&&&&&&&&&&&&",
    "XVRNJGDBBA?=;95/+))),,057:?DPQPNPNNNNNH<EKKHHGEEC1&(**++))+(&&&&&&&&&&&&",
    "VTPKHEBBB@==;72,))),,.59:>AOQQQQQOPQPN=7CIIJIHFEE@+*,,,,++,,)&&&&&&&'&&&",
    "TQNIECBB@?=<94/+)))../6;=?KQQQQRRRTUUT;7BEHKLLJGFC@0,,--,,,,,(&&&&&(&&&&",
    "TRNHEECA@==:83.))),/037<?ESQQSTUTVWXYX:8@GJMPPNKHFCB:/.-,,,,,+(&&&(&&&&&",
    "SSPJFEC@?;::81+)))1113;?AQSQQTVVWYYYYP98=HMPRQOKKHECB<2-,,,,,,+'&(&&&&&&",
    "PQNJFEA@;:973+))),2129>FMTSQSUXYY\\\\ZYN:8?IQTVVLKKJFEBB>1-/0/,,,+)&&&&&&&",
    "LLJGED@=::40,*)))24<MPRRSTTTUXZZ\\\\][ZZTGNPTVVVOKKKHEDBA>8753.,,,,('&&&&&",
    "IHHEE@?::5/,,,+*-58OTTTTTTTUWZ\\\\\\^b^^]\\VQSTWVVSOMKIEECB@?=94/,,,,.(&&&&&",
    "FFFEA?;:80,,+*,,57AQTTTTUVVWZ\\]^__b`__^SSWVYYXTQPMJFEECB@@;4/,,,,,.'&&&&",
    "FHFB@=::4-,,,+,/79CLSTTTWYZ\\^___`abbbbaQ\\_]\\[YWQQNNNKFCBB@?5.,,-,,,.'&&&",
    "HHC@?::6-,,,,,,6:;AGNSVWY[\\`bb`abceeedc^`__\\ZWUSQPPQQMECBA@>....,,,.,&&&",
    "HE@@>:80,,,,,,5:;?DHMRW[\\\\^abbbbdfgfeeedb`__[XVUSRQQOMIEBBA@</....-..,'&",
    "EB@>:61,,,,,,/<==CGLQV[_\\^_bccdeefghhghfbb__\\YYVUTTSPLKGEDBA@:/.......+(",
    "BB?941/,..-,.7==AFKPUZ^__`bdeefeeeeegghhfda`^\\ZXWVSRQKKFEEED@?6........,",
    "B@;711/--../7=?@DIOTY^_`abdffghhghhffffgfeeec`]ZYWTTROMIHGFFC@?2........",
    "@;72....,-.0:?@GLPUW[_abbefhhhhhijkleeeeeeeeec`\\[YWTSQQQOHJGCB@=1.......",
    "<83.....,,.0<@FNPTWY\\`bbdfhihhhhjjjheeeeeeeeeda^\\YYYXTQPLKKGCBA@:21000..",
    "620-,,-...08BCMORTWY]_bbehjjjjjjjjjfeeeeeeeeecb_\\YYYWVVPLKKHCBA@?:8311/.",
    "10/.,,,./14@BFRUVWYZ]_bcehjjjjjjjjjigfeeeeeeebb`]ZYYWVUQNMKHFCB@@@;41111",
  ];
  function survey(x, z) {
    const u = clamp((x + 190) / 6, 0, 70.99),
      v = clamp((z + 120) / 6, 0, 64.99),
      i = Math.floor(u),
      j = Math.floor(v),
      at = (a, b) => (relief[b].charCodeAt(a) - 35) * 0.35;
    return lerp(lerp(at(i, j), at(i + 1, j), u - i), lerp(at(i, j + 1), at(i + 1, j + 1), u - i), v - j);
  }
  // Height of the coast road and its footway: level at the bus stop, then a
  // steady climb to the café.
  const road = (x, z) => 3.42 + 0.093 * Math.max(0, (x + 39.8) * 0.389 - (z - 62) * 0.921 - 33);
  // The lane behind the café, on the same level as its terrace, runs under the
  // roof of San Giuliano to the steps of Triq San Ġużepp.
  const lanePath = [[-7, -7.2], [17, -7.6], [34.5, -7]],
    laneY = x => lerp(6.5, 4.4, smooth(8, 34, x));
  // Foot and head of the wall that carries Triq il-Kbira above the coast road.
  const bank = [[-5, 111.4], [3, 106.9], [16.6, 105.4]];
  // The terrain grid has a node every two metres. Below each vertical wall it
  // steps down behind the face, where the flat paving of the quay hides it.
  // Exact height of the quays, the terraces and the water beside them. Null
  // elsewhere: there the general rules for the coast apply.
  function bed(x, z, d) {
    x -= X;
    z -= Z;
    if (z > 76 && z < 160 && x > -16 && x < 154 && (inPoly(southSea, x, z) || away(south, x, z) < 1) && !inPoly(love, x, z))
      return -3.6;
    if (x < -42 || x > 212 || z < -14 || z > 96) return null;
    if (inPoly(terrace, x, z)) return away(terraceLow, x, z) > 2.4 ? T - 0.1 : Q - 0.15;
    if (inPoly(cuba, x, z)) return away(cubaLow, x, z) > 2.4 ? CUBA - 0.12 : Q - 0.15;
    if (inPoly(boathouses, x, z)) return away(boatFront, x, z) > 2.4 ? 5.6 : Q - 0.15;
    const s = sea(x, z);
    if (nearSlip(x, z)) return -2.2;
    if (inPoly(yard, x, z) || inPoly(love, x, z) || inPoly(north, x, z) || inPoly(east, x, z)) return s > 1 ? Q - 0.15 : -3.6;
    if (
      Math.min(
        away(wallTop, x, z),
        away(wallEast, x, z),
        away(wallWest, x, z) + 0.4,
        away(loveWall, x, z) + 0.7,
        away(seam, x, z),
      ) < 1.8
    )
      return Q - 0.15;
    if (
      s < 11 &&
      x < 197.5 &&
      d < 5 &&
      z < 92 &&
      !inPoly([[-25.3, 69.2], [-31, 71], [-33, 80.6], [-15.2, 93], [-13, 91.6], [2, 96], [2, 120], [-60, 120], [-60, 60]], x, z)
    )
      return -3.6;
    return null;
  }
  // The coast road on the south side keeps its level right up to that wall, however near the map puts the shore.
  function dry(x, z) {
    x -= X;
    z -= Z;
    return z > 76 && z < 172 && x > -16 && x < 162 && away(south, x, z) < 12 && !inPoly(southSea, x, z) && !inPoly(love, x, z);
  }
  function level(x, z, h) {
    x -= X;
    z -= Z;
    if (x < -190 || x > 236 || z < -120 || z > 270) return h;
    // Portomaso has its own ground north-east of the bay.
    const inner = Math.min(x + 190, 236 - x, z + 120, 270 - z),
      own = Math.max(smooth(-14, 4, z), 1 - smooth(70, 96, x));
    h = lerp(h, survey(x, z), smooth(0, 34, inner) * own);
    // The coast road beside the wall above the yard.
    if (x < 0 && z > -14 && z < 84) {
      const d = Math.min(away(wallWest, x, z), away(wallTop, x, z), away(wallEast, x, z));
      h = lerp(h, road(x, z) - 0.06, (1 - smooth(15, 27, d)) * (1 - smooth(66, 82, z)));
    }
    if (x > -14 && x < 46 && z > -16 && z < 2) h = lerp(h, laneY(x), 1 - smooth(2.6, 6, away(lanePath, x, z)));
    // The steps come down from the lane to the terrace.
    if (x > 34.6 && x < 42 && z > -9.4 && z < 3) h = lerp(5, T - 0.1, clamp((z + 9.4) / 9.6, 0, 1));
    // Behind the northern and eastern quay the land steps up within the houses.
    if (x > 56 && z > -16 && z < 60)
      h = lerp(
        Q - 0.15,
        h,
        smooth(198, 202, x) + (1 - smooth(198, 202, x)) * smooth(2.4, 8, away([[57, 2], [88, 5], [88, 8], [121, 11], [125, 9], [137, 17], [139.6, 15.8], [146.8, 20], [153, 19.2], [168, 26.2], [160.2, 33.2], [159.6, 40.6], [199.6, 56.8]], x, z)),
      );
    // Level ground at the eastern end of the terrace on the boathouses.
    if (x > 199 && x < 216 && z > 36 && z < 60) h = lerp(5.9, h, smooth(4, 9, away([[202, 53], [206.8, 42.7]], x, z)));
    // Triq il-Kbira stands on a wall above the coast road.
    if (x > -12 && x < 24 && z > 97 && z < 116) {
      const d = away(bank, x, z),
        k = x < 3 ? (x + 5) / 8 : (x - 3) / 13.6,
        line = x < 3 ? lerp(111.4, 106.9, k) : lerp(106.9, 105.4, k),
        side = smooth(-12, -5, x) * (1 - smooth(16.6, 20, x));
      h = lerp(h, z < line + 2.4 ? 2.2 : Math.max(h, survey(x, z + 4)), side * (1 - smooth(5, 11, d)));
    }
    return h;
  }

  // ---------- buildings: [name, outline, top above the sea, wall colour, fronts] ----------
  // A front is [index of the first corner, style, options]. Every other wall
  // gets plain windows. Walls that face the water come first in each outline.
  const houses = [
    // The café block at the top of the bay, and the flats behind it.
    [
      "cafe",
      [[-1.7, -11.2], [19.2, -9.6], [21, -27], [20, -32], [10.8, -35.8]],
      18.2,
      "#d9c79f",
      { 0: ["cafe", { name: true }], 1: ["blank"], 4: ["cafe"] },
    ],
    [
      "corner",
      [[10.8, -35.8], [20, -32], [26.3, -32.9], [27, -38], [24, -46], [18, -47.5]],
      21.6,
      "#e6ddcb",
      { 5: ["flats", { y: 13.4, bays: 3, rail: "iron", shop: "#3b3f42" }], 4: ["house", { shutters: "#6d4a37", shop: true }] },
    ],
    ["gap", [[19.4, -9.6], [25.9, -10], [26.3, -32.9], [20, -32], [21, -27]], 13.6, white, { 0: ["flats", { y: 9.6, bays: 2, wide: 1 }] }],
    [
      "salmon",
      [[25.9, -10], [37, -9.4], [37.4, -14.5], [26, -13.6]],
      18.4,
      white,
      { 0: ["flats", { y: 6.2, bays: 2, rail: "iron", wide: 1, awn: "#2f55a0", base: "#c4705a" }], 1: ["blank"] },
    ],
    [
      "bianca",
      [[26, -13.6], [37.4, -14.5], [38, -30], [33, -34], [27, -33.5], [26.3, -27]],
      26.6,
      "#e4e1da",
      { 0: ["flats", { y: 18.6, bays: 2, rail: "iron", wide: 1 }], 1: ["flats", { y: 12, bays: 4, rail: "iron" }] },
    ],
    // East of the steps: Girasole, the tan block with blue slabs, the blue-grey block.
    [
      "girasole",
      [[41.8, -5.6], [51.6, -5], [51.6, -9.6], [42.9, -9.8]],
      12.8,
      "#efe9dc",
      { 0: ["house", { shutters: "#dfe6e6", y: 8.2 }], 3: ["house", { shutters: "#6c8a80", shop: true }] },
    ],
    [
      "ponte",
      [[42.9, -9.8], [51.6, -9.6], [52.2, -12], [53.6, -29], [45, -29.5]],
      27.6,
      "#dcc08a",
      { 0: ["flats", { y: 13, bays: 1, rail: "iron", slab: "#4d6a86", wide: 1 }], 4: ["flats", { y: 10.2, bays: 4, rail: "iron", slab: "#4d6a86", gaps: 1 }] },
    ],
    [
      "rosa",
      [[51.6, -5.6], [53.4, -5], [60.6, -5.4], [67.6, -32], [55.5, -36], [53.6, -29], [52.2, -12]],
      31.2,
      "#b9c4cc",
      { 0: ["blank"], 1: ["flats", { y: 9.8, bays: 1, rail: "glass", wide: 1, full: true }], 6: ["blank"] },
    ],
    // The narrow flats above the restaurants.
    ["n1", [[60.6, -5.4], [66.8, -3.6], [74.6, -31], [68.4, -33.4]], 25.2, "#e6ddc6", { 0: ["flats", { y: 10, bays: 1, awn: "#5f8f3a" }] }],
    ["n2", [[66.8, -3.6], [73, -1.8], [79.6, -29.4], [74.6, -31]], 24.6, "#e9dfc4", { 0: ["flats", { y: 10.4, bays: 1, awn: "#5f8f3a" }] }],
    [
      "n3",
      [[73, -1.8], [80, 1], [85.6, -26], [79.6, -29.4]],
      27.8,
      "#f1eee7",
      { 0: ["flats", { y: 9.2, bays: 2, rail: "glass", arch: true, full: true }] },
    ],
    ["n4", [[80, 1], [88.3, 2.4], [97, -24.6], [85.6, -26]], 28.2, "#e2cda2", { 0: ["flats", { y: 10.4, bays: 2, arch: true, full: true }] }],
    ["n5", [[89.6, -1.6], [96.8, -1], [105.4, -21.5], [97, -24.6]], 27.4, "#dcc394", { 0: ["flats", { y: 10.6, bays: 2 }], 1: ["flats", { y: 11, bays: 4, gaps: 1 }] }],
    // Low fronts on the terrace.
    ["f1", [[58.8, 2.4], [65, 3], [66.8, -3.6], [60.6, -5.4]], 9.4, "#efe9dc", { 0: ["shop", { arches: 2, awning: "#c9a676", name: "MANAKIS", sign: "#1f6fae" }] }],
    ["f2", [[65, 3], [72, 3.4], [73, -1.8], [66.8, -3.6]], 10.2, "#e9e2d2", { 0: ["shop", { arches: 2, awning: "#b9b6ae", name: "GULULU", sign: "#c23a2e" }] }],
    ["f3", [[72, 3.4], [78.8, 4.2], [80, 1], [73, -1.8]], 10.4, "#ece7df", { 0: ["tall", { arches: 2 }] }],
    ["f4", [[78.8, 4.2], [87.2, 5.2], [88.3, 2.4], [80, 1]], 9.4, lime, { 0: ["old", { doors: 2 }] }],
    ["f5", [[87.2, 3.6], [95.4, 4.2], [96.8, -1], [89.6, -1.6], [88.3, 2.4]], 10.6, "#e6c98c", { 0: ["old", { doors: 2, plain: true }] }],
    // The old stone houses beside the eastern slip.
    ["o1", [[95.4, 4.2], [103, 6.8], [105, -0.6], [96.8, -1]], 8.8, "#cdb283", { 0: ["old", { doors: 3 }] }],
    ["o2", [[103, 6.8], [111.4, 10], [113, 1], [105, -0.6]], 9.8, "#c9ad7c", { 0: ["old", { doors: 3 }] }],
    ["o3", [[111.4, 10], [118.4, 11.4], [120, 3.6], [113, 1]], 8.6, white, { 0: ["house", { shutters: "#7a4a33" }] }],
    ["o4", [[118.4, 11.4], [125, 12.7], [128.4, 4.6], [120, 3.6]], 10.2, ochre, { 0: ["old", { doors: 2 }] }],
    ["o5", [[125, 12.7], [136, 17.3], [139, 8.4], [128.4, 4.6]], 7.6, "#d3b886", { 0: ["old", { doors: 3 }] }],
    ["r1", [[102.4, -6], [113.6, -2.6], [118.6, -17], [107, -21.4]], 16.6, "#cdb283", { 0: ["house", { shutters: "#6b5a3c", y: 8.6 }] }],
    ["r2", [[113.6, -2.6], [128.4, 3], [132, -8.2], [118.6, -17]], 17.8, "#e2cf9f", { 0: ["flats", { y: 9.4, bays: 3 }] }],
    ["r3", [[139, 6.5], [153.4, 13], [157.6, 1], [143, -5.5]], 17.4, "#cfb380", { 0: ["house", { shutters: "#54704f", y: 7.4, gallery: "#54704f" }] }],
    [
      "crema",
      [[128.4, 4.6], [139, 6.5], [143, -5.5], [132, -8.2]],
      26.4,
      "#ead9b0",
      { 0: ["flats", { y: 9, bays: 2 }], 3: ["blank"] },
    ],
    ["castle", [[139.6, 15.4], [146.8, 19.6], [150.6, 12.4], [143, 9]], 9.4, "#c9ad7c", { 0: ["castle"], 3: ["castle"] }],
    // The three tall blocks, and the lower houses in the gaps between them.
    [
      "t1",
      [[153, 19], [158.6, 21.6], [168, 26], [174, 6.5], [161, 2]],
      31.6,
      "#e6e6e3",
      { 0: ["framed"], 1: ["flats", { y: 6.6, bays: 2, rail: "glass", full: true, slab: "#f1efea" }], 4: ["blank"] },
    ],
    ["g1", [[168, 26], [171, 29], [178, 9], [174, 6.5]], 20.4, "#d9b79a", { 0: ["flats", { y: 8, bays: 1 }] }],
    ["t2", [[171, 29], [176, 30.6], [183.2, 11], [178, 9]], 28.6, "#e3cfae", { 0: ["flats", { y: 7, bays: 1, full: true }] }],
    ["t3", [[176, 30.6], [181, 32], [188, 13], [183.2, 11]], 30.4, "#d9b98a", { 0: ["flats", { y: 7, bays: 1, arch: true, full: true }] }],
    ["g2", [[181, 32], [185, 32.7], [191.4, 14.5], [188, 13]], 25.4, "#dfa890", { 0: ["flats", { y: 7, bays: 1 }] }],
    ["t4", [[185, 32.7], [195.6, 37.6], [203, 19], [191.4, 14.5]], 29.2, "#d8c09a", { 0: ["flats", { y: 7, bays: 3, arch: true }] }],
    [
      "t5",
      [[195.6, 37.6], [206.8, 42.7], [215, 23.6], [203, 19]],
      31.4,
      "#eeebe4",
      { 0: ["flats", { y: 7, bays: 2, rail: "glass", full: true, slab: "#f4f2ec" }], 1: ["flats", { y: 7, bays: 3, rail: "glass" }] },
    ],
    // The coast road, opposite the quay.
    ["w1", [[-31.3, 22.9], [-22.4, 2.7], [-33.8, -2.2], [-42.6, 18]], 20.4, "#d8be8d", { 0: ["loggia"] }],
    [
      "w2",
      [[-35.2, 31.8], [-31.3, 22.9], [-42.6, 18], [-46.6, 26.9]],
      17,
      lime,
      { 0: ["house", { shutters: "#4f6b52", gallery: "#4f6b52", shop: true }] },
    ],
    ["w3", [[-39.7, 42.3], [-35.2, 31.8], [-46.6, 26.9], [-51, 36.9]], 17.6, "#e2cda2", { 0: ["flats", { y: 7.6, bays: 2, shop: true }] }],
    // Bianco's, the tower behind Hotel Juliani (its front stands in sights/harbour.js), McDonald's and the block south of it.
    ["bianco", [[-44.3, 51], [-40.4, 42], [-50.4, 37.6], [-54.4, 46.6]], 14.6, "#e0caa0", { 0: ["house", { shutters: "#7b3540", y: 7.6, iron: true }] }],
    ["juliani", [[-62.4, 57.6], [-57, 45.2], [-80.4, 35.2], [-85.7, 47.6]], 34.4, "#ece6da", { 0: ["flats", { y: 28.4, bays: 3, rail: "glass" }] }],
    ["mcd", [[-52.9, 71.2], [-49.7, 63.5], [-62.6, 58], [-65.8, 65.7]], 20.6, "#e6c893", { 0: ["flats", { y: 7.6, bays: 2, rail: "iron", awn: "#d8772f" }] }],
    ["slab", [[-56.8, 76.2], [-54.5, 70.5], [-65.6, 65.8], [-68, 71.6]], 21, "#efece4", { 0: ["flats", { y: 6.6, bays: 1, rail: "iron" }] }],
    ["w4", [[-49.8, 27.3], [-42.6, 18], [-38.7, 9.1], [-64.2, -2], [-71.6, 14.8], [-60, 20.4]], 25, "#dcc79c", {}],
    ["w5", [[-51.6, 16], [-46.8, 6.4], [-64, -1.4], [-68.8, 9.6]], 36.4, "#e9e4d8", { 0: ["flats", { y: 26, bays: 2, rail: "glass" }] }],
    // South side: the round-cornered block over the café, then the older row.
    [
      "teal",
      [[50.6, 97.4], [36, 96.4], [33.6, 105], [32.4, 117.5], [48, 121.4], [50.4, 108.4]],
      30,
      "#cfc9bd",
      { 0: ["curve"], 1: ["curve", { bays: 2 }], 2: ["strip"] },
    ],
    [
      "angle",
      [[32.5, 104], [20, 100.8], [17, 103], [16.8, 107.5], [31.8, 113]],
      18.6,
      "#cdb283",
      {
        0: ["house", { shutters: "#c9bd8f", iron: true }],
        1: ["house", { shutters: "#c9bd8f", iron: true, base: "#e0552b" }],
        2: ["house", { shutters: "#c9bd8f", iron: true, base: "#e0552b", shop: true }],
      },
    ],
    ["thin", [[56.4, 102], [51.2, 99.4], [50.6, 108.4], [50.2, 117.4], [53.4, 108.8]], 20.4, "#d2b684", { 0: ["strip"] }],
    [
      "bays",
      [[70.2, 111], [57.6, 105.2], [53.4, 108.8], [50.2, 117.4], [66, 121]],
      26.4,
      "#e0d6c2",
      { 0: ["bays"], 1: ["bays", { bays: 1 }] },
    ],
    [
      "bank",
      [[78.4, 113.8], [70.2, 111], [66, 121], [73.6, 126]],
      11.4,
      "#eadfc6",
      { 0: ["house", { shutters: "#e9e2d2", iron: true }] },
    ],
    ["k1", [[-4.5, 121.8], [-12.7, 126.7], [-1.2, 135.5], [3, 133.2]], 17.8, "#e5e1d8", { 0: ["flats", { y: 9.8, bays: 2 }] }],
    [
      "k2",
      [[2.8, 117.4], [-4.5, 121.8], [3, 133.2], [3.3, 129.6], [12.6, 124.5], [8, 117.1]],
      19,
      "#cfb380",
      { 0: ["house", { shutters: "#efeadd", gallery: "#efeadd", sign: "SADDLES", signCol: "#2a1c16" }], 5: ["house", { shutters: "#efeadd", gallery: "#efeadd" }] },
    ],
    [
      "k3",
      [[17.5, 118.6], [10.7, 116.9], [8, 117.1], [12.6, 124.5], [16.6, 122.4]],
      16.8,
      "#d9803f",
      {
        0: ["house", { shutters: "#7b3f22", frame: "#f0dcc0", sign: "BNF", signCol: "#5b2a83" }],
        1: ["house", { shutters: "#7b3f22", frame: "#f0dcc0" }],
      },
    ],
    [
      "k4",
      [[26.8, 122.2], [23.2, 120], [17.5, 118.6], [16.6, 122.4], [13.1, 128.2], [25.8, 132.9]],
      21.4,
      "#d3b984",
      { 1: ["house", { shutters: "#35607a", gallery: "#35607a" }], 0: ["house", { shutters: "#c9bd8f", iron: true }] },
    ],
    [
      "k5",
      [[24.1, 134.9], [25.8, 132.9], [32.5, 133.5], [38, 143.4], [33, 148.6], [21.9, 154], [15.9, 147.4]],
      32.6,
      "#ece6da",
      { 1: ["flats", { y: 13, bays: 2, rail: "glass" }], 2: ["flats", { y: 13, bays: 3, rail: "glass" }], 0: ["blank"] },
    ],
    // The new offices beside the roundabout.
    [
      "office",
      [[-19, 128.4], [-37, 138], [-33, 153], [-13, 157], [-5, 145], [-9, 131]],
      24.4,
      "#d9d0bf",
      {
        0: ["flats", { y: 6.6, bays: 5, rail: "glass", full: true, shop: "#2c3033" }],
        5: ["flats", { y: 6.6, bays: 3, rail: "glass", full: true, shop: "#2c3033" }],
        1: ["flats", { y: 6.6, bays: 4, rail: "glass", full: true }],
      },
    ],
    ["chapel", [[-17.8, -6.1], [-17.8, -13.5], [-29.3, -13.6], [-29.3, -6.1]], 17.6, "#d6bb87", { 0: ["temple"] }],
  ];
  // Raised ground, in the same list as the houses: flat, walkable, solid sides.
  const decks = [
    ["yard", yard, Q], ["love", love, Q], ["north", north, Q], ["east", east, Q], ["terrace", terrace, T], ["cuba", cuba, CUBA],
    ["giuliano", [[18.4, 0.6], [32.2, 2], [32.8, -4.6], [18.9, -5.4]], T + 5.2],
    ["raffael", [[41.6, 3.2], [56.6, 4], [57, -4.6], [51.6, -5], [41.8, -5.6]], T + 5.9],
    ["boats", boathouses, 5.95],
  ];

  // The atlas joins whole blocks into one outline each. They are replaced.
  const gone = [
    [-0.5, -45.2], [20, -3.9], [-1.2, -3.4], [43.9, -30], [57.9, -26], [125.8, -5.2], [-86.8, -2.8], [-29.3, -13.6],
    [29.2, 98.6], [-12.7, 116.9], [-12, 52.6],
  ];
  // Smaller outlines of the atlas under the new corner house and the offices.
  const cleared = ["angle", "office"].map(n => houses.find(h => h[0] === n)[1]);
  function prepare(f) {
    // The mapped footpath of the lane is a straight line. It keeps to the paving behind San Giuliano.
    if (f.type === 100 && f.walk && f.pts.length === 3) {
      const [p, , q] = f.pts;
      if (Math.hypot(p[0] - X + 9, p[1] - Z + 9) < 1.5 && Math.hypot(q[0] - X - 37, q[1] - Z + 2) < 1.5) f.pts.splice(1, 2, ...[[-4, -7.8], ...lanePath.slice(1), q.map((v, i) => v - [X, Z][i])].map(([x, z]) => [X + x, Z + z]));
    }
    if (f.type >= 100 || f.spi || f.x0 < X - 90 || f.x0 > X + 130 || f.z0 < Z - 46 || f.z0 > Z + 160) return true;
    const x = (f.x0 + f.x1) / 2 - X,
      z = (f.z0 + f.z1) / 2 - Z;
    if (cleared.some(p => inPoly(p, x, z))) return false;
    return !gone.some(([x, z]) => Math.abs(f.x0 - X - x) < 0.11 && Math.abs(f.z0 - Z - z) < 0.11);
  }
  function lots(row) {
    [...houses, ...decks].forEach(([spi, p, top], i) => {
      const pts = p.map(([x, z]) => [X + x, Z + z]),
        xs = pts.map(p => p[0]),
        zs = pts.map(p => p[1]);
      row.push({
        id: 4400 + i,
        spi,
        plan: i,
        parapet: i < houses.length ? 1 : 0,
        pts,
        type: 8,
        top,
        val: Math.max(1, top - 4),
        x0: Math.min(...xs),
        x1: Math.max(...xs),
        z0: Math.min(...zs),
        z1: Math.max(...zs),
      });
    });
    // The rest of the long outline on the road above.
    for (const [p, val] of [
      [[[-73.9, 15.1], [-60, 21], [-68.5, 43], [-78.9, 51.3], [-86.8, 47.9]], 12.6],
      [[[207.4, 43], [214, 47.2], [221.6, 27.6], [215.6, 24]], 8.6],
    ]) {
      const pts = p.map(([x, z]) => [X + x, Z + z]),
        xs = pts.map(p => p[0]),
        zs = pts.map(p => p[1]);
      row.push({
        id: 4470 + row.length,
        pts,
        type: 0,
        val,
        x0: Math.min(...xs),
        x1: Math.max(...xs),
        z0: Math.min(...zs),
        z1: Math.max(...zs),
      });
    }
  }

  // ---------- drawing ----------
  const quad = (m, a, b, c, d, col, tag = 8) => {
    const k = m.n,
      rgb = rgbOf(col);
    m.room(4, 6);
    for (const p of [a, b, c, d]) m.v(...p, ...rgb, tag);
    m.t(k, k + 1, k + 2);
    m.t(k, k + 2, k + 3);
  };
  // Set the frame of the wall from a to b: x along it, z out of the house.
  function wall(m, a, b, turned, y = 0) {
    if (turned) [a, b] = [b, a];
    const w = Math.hypot(b[0] - a[0], b[1] - a[1]),
      u = (b[0] - a[0]) / w,
      v = (b[1] - a[1]) / w;
    m.at(X + (a[0] + b[0]) / 2, y, Z + (a[1] + b[1]) / 2, Math.atan2(-v, u));
    return w;
  }
  const area = p =>
    p.reduce((a, [x, z], i) => {
      const [c, d] = p[(i + 1) % p.length];
      return a + x * d - z * c;
    }, 0);
  const flat = (m, p, y, col, tag) => slab(m, X, Z, p, y, col, tag);
  // A level surface: an outline of points measured from (x, z).
  function slab(m, x, z, p, y, col, tag = 24) {
    m.at(x, y, z, 0);
    const k = m.n,
      rgb = rgbOf(col),
      faces = THREE.ShapeUtils.triangulateShape(
        p.map(([x, z]) => new THREE.Vector2(x, z)),
        [],
      );
    m.room(p.length, faces.length * 3);
    for (const [x, z] of p) m.v(x, 0, z, ...rgb, tag);
    for (const [a, b, c] of faces) {
      const [q, r, s] = [p[a], p[b], p[c]],
        over = (r[0] - q[0]) * (s[1] - q[1]) - (r[1] - q[1]) * (s[0] - q[0]) > 0;
      m.t(k + a, k + (over ? c : b), k + (over ? b : c));
    }
  }
  // Letters in strokes on a five by five grid, so no sign sheet is needed.
  const font = {
    A: "002440 1131",
    B: "000434433242413000 0232",
    C: "4130100103143443",
    D: "00043443413000",
    E: "40000444 0232",
    F: "000444 0232",
    G: "4334140301103041422122",
    H: "0004 4044 0242",
    I: "2024",
    J: "4441301001",
    K: "0004 0244 0240",
    L: "040040",
    M: "0004224440",
    N: "00044044",
    O: "011030414334140301",
    P: "0004344332 0232",
    R: "000434433202 2240",
    S: "01103041321203143443",
    T: "0444 2024",
    U: "040110304144",
    V: "042044",
    Y: "0422 4422 2220",
    Z: "04440040",
    "&": "401314242301102042",
    "*": "102430034310",
    Q: "011030414334140301 3140",
    W: "0410244044",
    X: "0044 0440",
    "'": "2423",
    ".": "2021",
    "-": "1232",
    É: "40000444 0232 2435",
    2: "033443420040",
    3: "0434421242413000",
    c: "3313021030",
  };
  function letters(m, text, x, y, z, size, col, glow = 0) {
    const step = size * 1.12;
    [...text].forEach((c, i) => {
      for (const line of (font[c] || "").split(" "))
        for (let k = 2; k < line.length; k += 2) {
          const p = j => [x + (i - (text.length - 1) / 2) * step + (line[j] - 2) * size * 0.2, y + line[j + 1] * size * 0.25, z];
          m.beam(p(k - 2), p(k), size * 0.075, col, { glow });
        }
    });
  }
  // An iron railing along local x, standing on y.
  function rail(m, near, x0, x1, y, z, h = 1, col = iron) {
    for (const k of near ? [0.08, h] : [h]) m.box(x1 - x0, 0.045, 0.05, col, (x0 + x1) / 2, y + k, z);
    const n = Math.max(1, Math.round((x1 - x0) / (near ? 0.17 : 1.3)));
    for (let i = 0; i <= n; i++) m.box(0.022, h, 0.022, col, lerp(x0, x1, i / n), y, z);
  }
  function arched(m, near, x, y, r, h, { fill = glass, bars = true, ring = pale } = {}) {
    // A glazed or open arch set in front of a dark recess.
    const n = near ? 12 : 6,
      sp = y + h - r;
    m.box(2 * r, sp - y, 0.05, fill, x, y, 0.03, { glow: 2 });
    const k = m.n,
      rgb = rgbOf(fill);
    m.room(n + 2, n * 3);
    m.v(x, sp, 0.056, ...rgb, 2);
    for (let i = 0; i <= n; i++) m.v(x + r * Math.cos((i * Math.PI) / n), sp + r * Math.sin((i * Math.PI) / n), 0.056, ...rgb, 2);
    for (let i = 0; i < n; i++) m.t(k, k + 1 + i, k + 2 + i);
    harbourSights.parts.archBand(m, x, sp, r, r + 0.2, 0.02, 0.1, n, ring);
    for (const s of both) m.box(0.2, sp - y, 0.12, ring, x + s * (r + 0.1), y, 0.06, { trim: 3 });
    if (near && bars) {
      m.box(0.06, h - r * 0.1, 0.07, dark, x, y, 0.07);
      m.box(2 * r, 0.07, 0.07, dark, x, sp - 0.04, 0.07);
    }
  }
  const styles = {
    // Plain wall: small windows, a pipe, now and then an air conditioner.
    plain(m, near, w, y0, y1, f) {
      if (w < 3.2) return;
      const n = Math.max(1, Math.floor(w / 4.2)),
        rows = Math.floor((y1 - y0 - 1.6) / 3.1);
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < n; i++) {
          const q = hash2(f.id * 7 + i, j + 3);
          if (q < 0.42) continue;
          const x = ((i + 0.5) * w) / n - w / 2,
            y = y0 + 1 + j * 3.1;
          m.pane(0.95, 1.35, q > 0.93 ? "#b99a5e" : glass, x, y, 0.04, { glow: 2 });
          m.box(1.15, 0.09, 0.16, pale, x, y - 0.09, 0.08, { trim: 3 });
          if (near && q > 0.8) m.box(0.82, 0.56, 0.32, "#dcdcd6", x + 1.15, y + 0.2, 0.16);
        }
      if (near) m.cyl(0.05, 0.05, y1 - y0 - 0.5, 6, "#b8ac96", w / 2 - 0.5, y0, 0.09);
    },
    // Modern flats: a slab and a balcony for each floor.
    flats(
      m,
      near,
      w,
      y0,
      y1,
      f,
      { y = y0, bays = 2, rail: kind = "iron", slab = null, wide = 0, arch = false, base = null, shop = null, full = false, awn = null, gaps = 0 },
    ) {
      if (base) m.box(w + 0.06, y - y0 - 0.2, 0.12, base, 0, y0, 0.05, { trim: 3 });
      if (shop) {
        const sw = w - 0.8;
        m.box(sw, 2.7, 0.1, glass, 0, y - 3.1, 0.06, { glow: 2 });
        for (let i = 0; i <= 4; i++) m.box(0.1, 2.7, 0.16, dark, (i / 4 - 0.5) * sw, y - 3.1, 0.08);
        m.box(w, 0.62, 0.22, typeof shop === "string" ? shop : "#3c4a45", 0, y - 0.72, 0.12, { trim: 3 });
      }
      const floors = Math.max(1, Math.floor((y1 - y - 0.4) / 3.05)),
        bw = w / bays,
        edge = slab || pale;
      for (let j = 0; j < floors; j++)
        for (let i = 0; i < bays; i++) {
          const x = (i + 0.5) * bw - w / 2,
            v = y + j * 3.05,
            on = hash2(f.id + i, j * 5 + 1),
            d = wide ? 1.25 : 1.05,
            W = full ? bw - 0.3 : bw * 0.84;
          if (gaps && (i + (f.id & 1)) % 2) {
            m.pane(0.9, 1.3, glass, x, v + 0.9, 0.04, { glow: 2 });
            m.box(1.1, 0.09, 0.16, pale, x, v + 0.8, 0.08, { trim: 3 });
            if (near && on > 0.6) m.box(0.82, 0.56, 0.32, "#dcdcd6", x + 1.2, v + 0.3, 0.16);
            continue;
          }
          if (arch) arched(m, near, x, v + 0.1, Math.min(1.25, W * 0.38), 2.5, { ring: shadeOf(f.wall), bars: near });
          else {
            m.box(W * 0.82, 2.3, 0.06, on > 0.86 ? "#a78d5c" : glass, x, v + 0.12, 0.03, { glow: 2 });
            for (let k = 0; k <= (near ? 4 : 2); k++)
              m.box(0.055, 2.3, 0.09, "#d9d9d4", x + (k / (near ? 4 : 2) - 0.5) * W * 0.82, v + 0.12, 0.05);
            if (near && on < 0.3) m.box(W * 0.36, 2.26, 0.03, "#dcd2bd", x - W * 0.2, v + 0.13, 0.09, { trim: 3 });
          }
          m.box(W, 0.17, d, edge, x, v - 0.08, d / 2, { trim: 3 });
          if (kind === "glass") {
            m.pane(W - 0.04, 0.9, "#9db4b8", x, v + 0.12, d - 0.02, { glow: 2 });
            m.box(W, 0.05, 0.06, "#c9cdcc", x, v + 1.02, d - 0.02);
          } else if (kind === "solid") m.box(W, 0.95, 0.12, "#f4f2ec", x, v + 0.05, d - 0.06, { trim: 3 });
          else rail(m, near, x - W / 2, x + W / 2, v + 0.08, d - 0.04, 0.98);
          if (near && kind !== "solid")
            for (const s of both) m.box(0.03, 0.05, d, kind === "glass" ? "#c9cdcc" : iron, x + (s * W) / 2, v + 1.02, d / 2);
          if (near && on > 0.55 && on < 0.72)
            for (let k = 0; k < 3; k++)
              m.blob(0.22, 0.24, 0.2, k % 2 ? "#5b7a3f" : "#77924f", x + (k - 1) * 0.5, v + 0.5, d - 0.25, { glow: 6 });
          if (near && on > (awn ? 0.45 : 0.74) && on < 0.86) {
            const cloth = awn || ["#c8542f", "#e4d9bd", "#3f7468"][i % 3];
            m.box(W * 0.9, 0.06, 1.3, cloth, x, v + 2.55, 0.62, { trim: 3 });
            m.box(W * 0.9, 0.2, 0.04, cloth, x, v + 2.38, 1.26);
          }
        }
      m.box(w + 0.1, 0.2, 0.4, edge, 0, y1 - 0.95, 0.16, { trim: 3 });
    },
    // Limestone town house: shuttered windows, stone frames, closed balconies.
    house(m, near, w, y0, y1, f, { shutters = "#4f6b52", gallery = null, frame = pale, base = null, shop = false, y = y0, iron: rails = false, sign = null, signCol = "#2a2a2a" }) {
      if (base) m.box(w + 0.05, 3.3, 0.1, base, 0, y0, 0.04, { trim: 3 });
      if (sign) {
        // Below closed balconies the board is lower and stands clear of their corbels.
        const [out, low, size] = gallery ? [0.5, 2.86, 0.36] : [0, 3.02, 0.46];
        m.box(sign.length * size * 1.35 + 0.6, size + 0.26, 0.1 + out, "#f1ede4", 0, y0 + low, 0.2 + out / 2, { trim: 3 });
        letters(m, sign, 0, y0 + low + 0.14, 0.28 + out, size, signCol);
      }
      const n = Math.max(2, Math.round(w / 2.9)),
        rows = Math.max(1, Math.floor((y1 - y - 1) / 3.5)),
        bw = w / n;
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < n; i++) {
          const x = (i + 0.5) * bw - w / 2,
            v = y + j * 3.5;
          if (!j && y === y0) {
            const door = i === Math.floor(n / 2);
            if (shop && !door) {
              m.box(bw * 0.8, 2.6, 0.08, glass, x, v + 0.05, 0.05, { glow: 2 });
              m.box(bw * 0.9, 0.5, 0.16, shutters, x, v + 2.7, 0.1);
              continue;
            }
            m.box(1.15, 2.5, 0.12, door ? shutters : glass, x, v + 0.05, 0.03, { glow: door ? 0 : 2 });
            for (const s of both) m.box(0.18, 2.7, 0.18, frame, x + s * 0.68, v, 0.07, { trim: 3 });
            m.box(1.6, 0.22, 0.24, frame, x, v + 2.6, 0.09, { trim: 3 });
            continue;
          }
          if (gallery && (i + j) % 2 === (f.id & 1) && j < 3) {
            // Closed wooden balcony on stone corbels.
            m.box(1.9, 0.2, 0.86, frame, x, v + 0.02, 0.42, { trim: 3 });
            m.box(1.72, 2.42, 0.72, gallery, x, v + 0.2, 0.37, { trim: 2 });
            m.box(1.9, 0.14, 0.9, gallery, x, v + 2.62, 0.42);
            for (let k = 0; k < 3; k++) m.pane(0.44, 0.98, glass, x + (k - 1) * 0.54, v + 1.22, 0.74, { glow: 2 });
            for (const s of both) {
              m.pane(0.5, 0.98, glass, x + s * 0.87, v + 1.22, 0.37, { ry: (s * Math.PI) / 2, glow: 2 });
              if (near) m.box(0.2, 0.42, 0.6, frame, x + s * 0.6, v - 0.4, 0.3, { trim: 3 });
            }
            continue;
          }
          m.box(1.02, 1.9, 0.06, glass, x, v + 0.62, 0.02, { glow: 2 });
          for (const s of both) {
            m.box(0.5, 1.9, 0.07, shutters, x + s * 0.77, v + 0.62, 0.06);
            if (near)
              for (let k = 0; k < 7; k++) m.box(0.4, 0.03, 0.03, shadeOf(shutters), x + s * 0.77, v + 0.78 + k * 0.24, 0.1);
          }
          m.box(1.5, 0.12, 0.24, frame, x, v + 0.48, 0.1, { trim: 3 });
          m.box(1.4, 0.2, 0.18, frame, x, v + 2.56, 0.08, { trim: 3 });
          if (rails ? j && j < 4 && i < n - 1 : near && hash2(i, j + f.id) > 0.6) {
            m.box(1.8, 0.12, 0.62, frame, x, v + 0.36, 0.3, { trim: 3 });
            rail(m, near, x - 0.9, x + 0.9, v + 0.46, 0.58, 0.9);
          }
        }
      m.box(w + 0.16, 0.28, 0.42, frame, 0, y1 - 1.1, 0.14, { trim: 3 });
      m.box(w + 0.06, 0.16, 0.26, frame, 0, y - 0.05 + 3.42 * (rows > 1 ? 1 : 0), 0.08, { trim: 3 });
    },
    // Rough fishermen's houses: small arches and green boat doors.
    old(m, near, w, y0, y1, f, { doors = 2, plain = false }) {
      const bw = w / doors;
      for (let i = 0; i < doors; i++) {
        const x = (i + 0.5) * bw - w / 2;
        arched(m, near, x, y0 + 0.05, 1.05, 2.9, { fill: i % 2 ? "#3e5b45" : "#4b3a2d", bars: near });
        if (near) for (let k = 1; k < 6; k++) m.box(0.02, 1.8, 0.02, dark, x - 1.05 + k * 0.35, y0 + 0.05, 0.08);
      }
      const rows = Math.floor((y1 - y0 - 4.4) / 3.1);
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < doors + 1; i++) {
          const x = ((i + 0.5) * w) / (doors + 1) - w / 2,
            v = y0 + 3.9 + j * 3.1;
          if ((i + j + f.id) % 3 === 0) arched(m, near, x, v, 0.62, 2.1, {});
          else {
            m.box(0.95, 1.4, 0.06, glass, x, v + 0.5, 0.02, { glow: 2 });
            for (const s of both)
              m.box(0.44, 1.4, 0.07, ["#76563c", "#527052", "#8a3a31"][(f.id + j) % 3], x + s * 0.7, v + 0.5, 0.06);
            m.box(1.3, 0.1, 0.2, pale, x, v + 0.38, 0.09, { trim: 3 });
          }
        }
      if (rows) {
        m.box(3.4, 0.14, 0.95, pale, -w * 0.2, y0 + 3.72, 0.46, { trim: 3 });
        rail(m, near, -w * 0.2 - 1.7, -w * 0.2 + 1.7, y0 + 3.84, 0.9, 0.95);
      }
      if (plain) rail(m, near, -w / 2, w / 2, y1, -0.1, 0.9);
      m.box(w + 0.1, 0.22, 0.3, pale, 0, y1 - 0.95, 0.1, { trim: 3 });
    },
    // Restaurant with wide arches below and windows above.
    shop(m, near, w, y0, y1, f, { arches = 2, awning, trim = white, name = "", sign = "#2a2a2a" }) {
      const bw = w / arches,
        r = Math.min(1.35, bw * 0.38);
      for (let i = 0; i < arches; i++) arched(m, near, (i + 0.5) * bw - w / 2, y0 + 0.05, r, 3, { ring: trim });
      m.box(w, 0.85, 0.14, trim, 0, y0 + 3.22, 0.07, { trim: 3 });
      letters(m, name, 0, y0 + 3.4, 0.2, 0.46, sign);
      quad(
        m,
        [-w / 2 + 0.3, y0 + 3.1, 0.1],
        [-w / 2 + 0.3, y0 + 2.6, 2.1],
        [w / 2 - 0.3, y0 + 2.6, 2.1],
        [w / 2 - 0.3, y0 + 3.1, 0.1],
        awning,
        24,
      );
      quad(
        m,
        [w / 2 - 0.3, y0 + 3.06, 0.1],
        [w / 2 - 0.3, y0 + 2.56, 2.1],
        [-w / 2 + 0.3, y0 + 2.56, 2.1],
        [-w / 2 + 0.3, y0 + 3.06, 0.1],
        awning,
        24,
      );
      m.box(w - 0.6, 0.24, 0.04, awning, 0, y0 + 2.36, 2.1);
      for (let i = 0; i < arches + 1; i++) {
        const x = ((i + 0.5) * w) / (arches + 1) - w / 2;
        m.box(1.1, 1.7, 0.06, glass, x, y0 + 4.6, 0.03, { glow: 2 });
        for (const s of both) m.box(0.1, 1.8, 0.12, trim, x + s * 0.58, y0 + 4.55, 0.06);
        m.box(1.4, 0.12, 0.2, trim, x, y0 + 4.45, 0.09);
      }
      rail(m, near, -w / 2, w / 2, y1 - 0.95, -0.1, 0.9);
    },
    // The front with two arches two storeys high: pink until 2021, white and for sale in December 2026.
    tall(m, near, w, y0, y1, f, { arches = 2 }) {
      const bw = w / arches,
        rim = "#d9b1a6";
      for (let i = 0; i < arches; i++) {
        const x = (i + 0.5) * bw - w / 2;
        arched(m, near, x, y0 + 0.05, 1.2, 6, { ring: rim, fill: "#1f2a30" });
        m.box(2.4, 0.5, 0.1, "#efe3da", x, y0 + 2.9, 0.09, { trim: 3 });
        m.box(1.9, 0.9, 0.06, "#f3efe4", x, y0 + 4.05, 0.16);
        letters(m, "FOR", x, y0 + 4.52, 0.21, 0.3, "#c23a2e");
        letters(m, "SALE", x, y0 + 4.12, 0.21, 0.3, "#c23a2e");
      }
      m.box(w, 0.34, 0.34, white, 0, y0 + 6.45, 0.14, { trim: 3 });
      rail(m, near, -w / 2, w / 2, y1 - 0.95, -0.1, 0.9, "#d9dcdc");
      // Pergola on the roof terrace.
      for (const s of both) m.box(0.12, 2.3, 0.12, white, s * (w / 2 - 0.3), y1, -0.6);
      m.box(w, 0.14, 2.6, white, 0, y1 + 2.3, -1.6, { trim: 3 });
    },
    // The café block: stone corners, a dark front with three wide openings
    // over a bowed balcony, and a glazed floor behind a glass rail.
    cafe(m, near, w, y0, y1, f, { name = false }) {
      const brown = "#4b433d",
        a = 3.5,
        H = y1 - y0,
        top = H - 3.7,
        W = w - 1.9,
        n = near ? 14 : 7;
      for (const s of both)
        for (let k = 0; k * 0.56 < top - 0.3; k++)
          m.box(k % 2 ? 0.62 : 0.95, 0.52, 0.2, "#dcc89c", s * (w / 2 - (k % 2 ? 0.31 : 0.475)), y0 + k * 0.56, 0.08, { trim: 1 });
      // Ground floor: long windows below the umbrellas.
      m.box(W, 2.7, 0.08, glass, 0, y0 + 0.1, 0.05, { glow: 2 });
      for (let i = 0; i <= n; i++) m.box(0.09, 2.7, 0.16, "#2f2b28", (i / n - 0.5) * W, y0 + 0.1, 0.07);
      m.box(W, top - a, 0.14, brown, 0, y0 + a, 0.06, { trim: 3 });
      const parts = Math.max(3, Math.round(w / 7)),
        bw = W / parts;
      for (let i = 0; i < parts; i++) {
        const x = (i + 0.5) * bw - W / 2;
        m.box(bw - 0.7, 2, 0.05, "#120f0d", x, y0 + a + 0.15, 0.13);
        for (const q of [-0.3, 0.32]) m.pane(bw * 0.2, 1.8, "#43525a", x + q * bw, y0 + a + 0.2, 0.18, { glow: 2 });
        quad(m, [x - bw * 0.46, y0 + a + 2.45, 0.2], [x - bw * 0.46, y0 + a + 2.1, 1], [x + bw * 0.46, y0 + a + 2.1, 1], [x + bw * 0.46, y0 + a + 2.45, 0.2], "#e9e5da", 24);
        m.box(bw * 0.92, 0.14, 0.05, "#f3f0e8", x, y0 + a + 1.98, 1);
      }
      if (name) {
        letters(m, "FIRE & FITCH", -w * 0.2, y0 + top - 1.05, 0.24, 0.62, "#e8e2d5");
        letters(m, "STEAKS", w * 0.17, y0 + top - 0.96, 0.24, 0.3, "#e8e2d5");
      }
      // The bowed iron balcony with its flower boxes.
      const bow = t => [(t - 0.5) * W, 0.35 + 0.75 * Math.sin(Math.PI * t)];
      for (let i = 0; i < n; i++) {
        const [x0, z0] = bow(i / n),
          [x1, z1] = bow((i + 1) / n),
          y = y0 + a - 0.1;
        quad(m, [x0, y, 0], [x0, y, z0], [x1, y, z1], [x1, y, 0], "#cbb78e", 24);
        quad(m, [x0, y - 0.2, z0], [x1, y - 0.2, z1], [x1, y, z1], [x0, y, z0], "#cbb78e", 24);
        quad(m, [x0, y - 0.2, 0], [x1, y - 0.2, 0], [x1, y - 0.2, z1], [x0, y - 0.2, z0], "#b6a37c", 24);
        for (const h of [0.12, 0.95]) m.beam([x0, y + h, z0], [x1, y + h, z1], 0.04, iron);
        for (let k = 0; k < (near ? 6 : 2); k++) {
          const t = k / (near ? 6 : 2);
          m.beam([lerp(x0, x1, t), y, lerp(z0, z1, t)], [lerp(x0, x1, t), y + 0.95, lerp(z0, z1, t) + 0.08], 0.018, iron);
        }
        if (near && i % 2) {
          m.box(0.8, 0.2, 0.2, "#3a3430", (x0 + x1) / 2, y + 0.9, (z0 + z1) / 2 + 0.1);
          for (const q of [-0.22, 0, 0.22])
            m.blob(0.16, 0.14, 0.14, q ? "#5f7d3f" : "#c98a3a", (x0 + x1) / 2 + q, y + 1.18, (z0 + z1) / 2 + 0.1, { glow: 6 });
        }
      }
      m.box(w + 0.3, 0.26, 0.6, "#e0cfa8", 0, y0 + top, 0.22, { trim: 3 });
      // Glazed top floor behind a turquoise glass rail with white pots.
      m.box(W, 2.6, 0.1, "#6f8f9c", 0, y0 + top + 0.3, 0.04, { glow: 2 });
      for (let i = 0; i <= n; i++) m.box(0.08, 2.6, 0.14, "#e4e3dd", (i / n - 0.5) * W, y0 + top + 0.3, 0.07);
      m.pane(w - 0.3, 0.95, "#6fb3bb", 0, y0 + top + 0.3, 0.46, { glow: 2 });
      m.box(w - 0.3, 0.05, 0.05, "#d9e4e4", 0, y0 + top + 1.25, 0.46);
      if (near) for (let i = 0; i < 11; i++) {
        const x = (i / 10 - 0.5) * (w - 1.4);
        m.box(0.24, 0.26, 0.24, "#f4f2ec", x, y0 + top + 0.26, 0.36);
        m.blob(0.13, 0.12, 0.13, "#8a6a42", x, y0 + top + 0.62, 0.36, { glow: 6 });
      }
      m.box(w + 0.2, 0.3, 1.1, "#e4e1d8", 0, y1 - 0.5, 0.3, { trim: 3 });
      if (!name) return;
      // The slatted screen with the name of the restaurant on the roof.
      for (let k = 0; k < 6; k++) m.box(w * 0.62, 0.12, 0.05, "#c9c7c0", w * 0.06, y1 + 0.2 + k * 0.24, 0.1);
      letters(m, "OSTERIA", -w * 0.06, y1 + 0.78, 0.2, 0.62, "#f1efe8");
      letters(m, "DONNA CARMELA", w * 0.07, y1 + 0.24, 0.2, 0.36, "#f1efe8");
      quad(m, [-w / 2 - 0.6, y1 - 0.1, 0.9], [-w * 0.24, y1 + 0.1, 0.7], [-w * 0.3, y1 + 0.5, -3], [-w / 2, y1 + 0.6, -3], "#c2a878", 24);
      quad(m, [-w / 2, y1 + 0.58, -3], [-w * 0.3, y1 + 0.48, -3], [-w * 0.24, y1 + 0.08, 0.7], [-w / 2 - 0.6, y1 - 0.12, 0.9], "#c2a878", 24);
    },
    // A wall without windows, as the sides of the tall blocks are.
    blank(m, near, w, y0, y1, f) {
      if (near) m.cyl(0.05, 0.05, y1 - y0 - 0.5, 6, shadeOf(f.wall), w / 2 - 0.5, y0, 0.09);
    },
    // One narrow bay of the older block: arched doors with small iron balconies.
    strip(m, near, w, y0, y1, f) {
      const rows = Math.floor((y1 - y0 - 1) / 3.2);
      for (let j = 0; j < rows; j++) {
        const x = -w * 0.28,
          v = y0 + 0.2 + j * 3.2;
        if (j % 2) arched(m, near, x, v, 0.55, 2.5, {});
        else m.box(1.1, 2.3, 0.06, glass, x, v, 0.03, { glow: 2 });
        if (!j) continue;
        m.box(1.9, 0.14, 0.7, pale, x, v - 0.14, 0.35, { trim: 3 });
        rail(m, near, x - 0.95, x + 0.95, v, 0.66, 0.95);
      }
    },
    // Glazed bays in a tower, above the dark blue front of the pub.
    bays(m, near, w, y0, y1, f, { bays = 2 }) {
      const bw = w / bays,
        floors = Math.floor((y1 - y0 - 8.6) / 3.05);
      for (let i = 0; i < bays; i++) {
        const x = (i + 0.5) * bw - w / 2,
          W = bw * 0.58;
        m.box(W, floors * 3.05, 0.85, "#e9e2d2", x, y0 + 8.2, 0.4, { trim: 3 });
        for (let j = 0; j < floors; j++) {
          const v = y0 + 8.9 + j * 3.05;
          m.pane(W * 0.9, 1.75, glass, x, v, 0.84, { glow: 2 });
          for (const s of both) m.pane(0.7, 1.75, glass, x + s * (W / 2 + 0.01), v, 0.42, { ry: (s * Math.PI) / 2, glow: 2 });
          if (near) for (let k = 1; k < 4; k++) m.box(0.06, 1.75, 0.06, white, x + (k / 4 - 0.5) * W * 0.9, v, 0.86);
          m.box(0.9, 1.5, 0.06, glass, x + bw * 0.4, v + 0.2, 0.03, { glow: 2 });
        }
      }
      m.box(w + 0.1, 0.24, 0.34, pale, 0, y1 - 0.95, 0.12, { trim: 3 });
    },
    // The tall white block: bays in a dark steel frame beside a blind wall.
    framed(m, near, w, y0, y1) {
      const grey = "#3f464d",
        W = Math.min(w - 0.8, 4.2),
        lo = y0 + 11.6,
        n = Math.floor((y1 - lo - 2.4) / 3.1);
      m.box(W + 0.5, n * 3.1 + 0.5, 0.5, grey, 0, lo - 0.2, 0.2, { trim: 3 });
      for (let j = 0; j < n; j++) {
        m.box(W, 2.5, 0.06, "#22292e", 0, lo + 0.25 + j * 3.1, 0.46, { glow: 2 });
        m.pane(W * 0.55, 1, "#8fb6bb", W * 0.2, lo + 0.25 + j * 3.1, 0.56, { glow: 2 });
        if (near) for (const q of [-0.25, 0.08]) m.box(0.07, 2.5, 0.1, grey, q * W, lo + 0.25 + j * 3.1, 0.5);
      }
      for (const v of [3.6, 6.8]) m.pane(1.5, 1.4, glass, 0, y0 + v, 0.04, { glow: 2 });
    },
    // The stone house with a turret: battlements and pointed twin windows.
    castle(m, near, w, y0, y1, f) {
      const n = Math.floor(w / 1.1);
      for (let i = 0; i < n; i++) m.box(0.6, 0.65, 0.34, f.wall, ((i + 0.5) / n - 0.5) * w, y1, -0.12, { trim: 1 });
      const twin = (x, y) => {
        for (const s of both) arched(m, near, x + s * 0.36, y, 0.27, 1.7, { bars: false });
      };
      for (let x = -w / 2 + 2; x < w / 2 - 1; x += 3) twin(x, y0 + 4.6);
      arched(m, near, -w * 0.15, y0 + 0.05, 0.75, 2.6, { fill: "#4b3a2d", bars: near });
      m.box(1.6, 1.1, 0.12, "#26313a", w * 0.24, y0 + 1.2, 0.05, { glow: 2 });
      if (w < 7.6) return;
      // The turret on the corner.
      const x = w / 2 - 1.6;
      m.box(3.2, 5.4, 3.2, f.wall, x, y1 - 0.4, -1.55, { trim: 1 });
      for (const a of both) for (const b of both) m.box(0.8, 0.7, 0.8, f.wall, x + a * 1.2, y1 + 5, -1.55 + b * 1.2, { trim: 1 });
      twin(x, y1 + 0.9);
      twin(x, y1 + 3);
    },
    // Limestone palace front with three open arches on the top floor.
    loggia(m, near, w, y0, y1, f) {
      const n = 6,
        bw = w / n;
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5) * bw - w / 2;
        m.box(2.3, 2.7, 0.1, i % 3 === 1 ? "#6a4632" : glass, x, y0 + 0.05, 0.05, { glow: 2 });
        m.box(2.7, 0.55, 0.4, i % 2 ? "#7a2f2b" : "#e6dcc4", x, y0 + 2.85, 0.2);
        if (i < 3) {
          arched(m, near, x, y0 + 8.9, 1.05, 3.2, { fill: "#1b2126", bars: false });
          rail(m, near, x - 1.05, x + 1.05, y0 + 8.95, 0.14, 0.9);
        } else {
          m.box(1.05, 2, 0.06, glass, x, y0 + 9.2, 0.02, { glow: 2 });
          for (const s of both) m.box(0.5, 2, 0.07, "#eee6d2", x + s * 0.78, y0 + 9.2, 0.06);
        }
        if (i % 2) {
          m.box(1.9, 0.2, 0.9, pale, x, y0 + 4.4, 0.42, { trim: 3 });
          m.box(1.72, 2.5, 0.74, "#d8dcd4", x, y0 + 4.6, 0.38, { trim: 2 });
          for (let k = 0; k < 3; k++) m.pane(0.44, 1, glass, x + (k - 1) * 0.54, y0 + 5.7, 0.76, { glow: 2 });
        } else {
          m.box(1.1, 2.2, 0.06, glass, x, y0 + 4.7, 0.02, { glow: 2 });
          for (const s of both) m.box(0.5, 2.2, 0.07, "#6d7f66", x + s * 0.8, y0 + 4.7, 0.06);
          m.box(1.5, 0.2, 0.2, pale, x, y0 + 7, 0.09, { trim: 3 });
        }
        m.box(1, 1.5, 0.06, glass, x, y0 + 13.3, 0.02, { glow: 2 });
        m.box(1.3, 0.12, 0.2, pale, x, y0 + 13.1, 0.09, { trim: 3 });
      }
      for (const y of [3.7, 8.2, 12.6]) m.box(w + 0.2, 0.26, 0.42, pale, 0, y0 + y, 0.14, { trim: 3 });
    },
    // White block with rounded balconies edged in sea green.
    curve(m, near, w, y0, y1, f, { bays = 3 }) {
      const green = "#84b3a4",
        bw = w / bays,
        floors = Math.floor((y1 - y0 - 4.4) / 3.05);
      m.box(w - 0.5, 3.1, 0.1, "#20282c", 0, y0 + 0.1, 0.06, { glow: 2 });
      for (let i = 0; i <= 6; i++) m.box(0.14, 3.1, 0.2, "#26292b", (i / 6 - 0.5) * (w - 0.5), y0 + 0.1, 0.09);
      m.box(w, 0.75, 0.3, "#26292b", 0, y0 + 3.25, 0.15);
      if (w > 10) letters(m, "TOVA TERRACE", w * 0.1, y0 + 3.4, 0.33, 0.44, white);
      for (let j = 0; j < floors; j++)
        for (let i = 0; i < bays; i++) {
          const x = (i + 0.5) * bw - w / 2,
            v = y0 + 4.4 + j * 3.05,
            W = bw * (i % 2 ? 0.96 : 0.8),
            n = near ? 8 : 4,
            D = 1.5;
          m.box(W * 0.86, 2.35, 0.06, hash2(i * 7 + 3, j * 5 + f.id) > 0.8 ? "#8f9a9a" : "#4d6a76", x, v + 0.12, 0.03, { glow: 2 });
          for (let k = 0; k <= 4; k++) m.box(0.06, 2.35, 0.1, green, x + (k / 4 - 0.5) * W * 0.86, v + 0.12, 0.05);
          const p = (t, y, q = 0) => [x + (t - 0.5) * W, y, q || 0.15 + D * Math.sin(Math.PI * t) ** 0.55];
          for (let k = 0; k < n; k++) {
            const a = k / n,
              b = (k + 1) / n;
            quad(m, p(a, v - 0.2), p(b, v - 0.2), p(b, v + 0.16), p(a, v + 0.16), green, 24);
            quad(m, p(a, v + 0.1, 0.01), p(a, v + 0.1), p(b, v + 0.1), p(b, v + 0.1, 0.01), "#d9d6cc", 24);
            quad(m, p(a, v - 0.18), p(a, v - 0.18, 0.01), p(b, v - 0.18, 0.01), p(b, v - 0.18), "#d3d0c6", 24);
            m.beam(p(a, v + 1.08), p(b, v + 1.08), 0.05, green);
            if (near)
              for (let e = 0; e < 3; e++) m.beam(p(a + e / n / 3, v + 0.12), p(a + e / n / 3, v + 1.06), 0.018, "#5b6466");
          }
        }
      m.box(w + 0.2, 0.34, 0.5, green, 0, y1 - 1.2, 0.2, { trim: 3 });
    },
    // Chapel front: four pilasters, a broad entablature and a pediment.
    temple(m, near, w, y0, y1) {
      const top = y0 + 6.3;
      for (const x of [-3.2, -1.75, 1.75, 3.2]) {
        m.box(0.62, 5.2, 0.24, pale, x, y0 + 0.4, 0.1, { trim: 3 });
        m.box(0.8, 0.4, 0.34, "#cdb283", x, y0, 0.12, { trim: 3 });
        m.box(0.8, 0.26, 0.36, pale, x, y0 + 5.5, 0.14, { trim: 3 });
      }
      m.box(w + 0.3, 0.62, 0.4, "#dcc597", 0, top - 0.55, 0.16, { trim: 3 });
      m.box(w + 0.6, 0.2, 0.62, pale, 0, top + 0.06, 0.22, { trim: 3 });
      quad(m, [-w / 2, top + 0.26, 0.12], [w / 2, top + 0.26, 0.12], [0, top + 1.75, 0.12], [0, top + 1.75, 0.12], "#d9c08d", 8);
      for (const s of both) m.beam([s * (w / 2 + 0.2), top + 0.26, 0.24], [0, top + 1.9, 0.24], 0.26, pale);
      arched(m, near, 0, y0 + 0.3, 1.05, 3.7, { fill: "#4c3426", bars: near });
      m.box(2.7, 0.2, 0.4, pale, 0, y0 + 4.3, 0.18, { trim: 3 });
      for (let j = 0; j < 3; j++)
        m.box(5 - 0.7 * j, 0.17, 1.7 - 0.5 * j, "#c9b288", 0, y0 - 0.2 + 0.17 * j, 0.8 - 0.2 * j, { trim: 3 });
      m.box(0.1, 1.1, 0.1, iron, 0, top + 1.9, 0.1);
      m.box(0.6, 0.1, 0.1, iron, 0, top + 2.5, 0.1);
    },
  };
  // Painted or rendered walls; the others are bare stone.
  const plaster = new Set([
    white, "#e6ddcb", "#e4e1da", "#efe9dc", "#b9c4cc", "#e6ddc6", "#e9dfc4", "#f1eee7", "#e9e2d2", "#ece7df", "#ead9b0", "#e6e6e3", "#d9b79a",
    "#dfa890", "#eeebe4", "#e9e4d8", "#cfc9bd", "#e0d6c2", "#eadfc6", "#e5e1d8", "#d9803f", "#ece6da", "#d9d0bf", "#e3cfae", "#e6c98c",
  ]);
  const tone = new Map();
  function shadeOf(col) {
    if (!tone.has(col))
      tone.set(
        col,
        "#" +
          rgbOf(col)
            .map(v =>
              Math.round(v * 0.86) .toString(16) .padStart(2, "0"),
            )
            .join(""),
      );
    return tone.get(col);
  }

  function draw(f, m, near, base, top) {
    const before = [m.x + m.ox, m.y, m.z + m.oz, m.ry];
    if (f.plan >= houses.length) drawDeck(f, m, near);
    else {
      const [name, p, , col, fronts] = houses[f.plan],
        turned = area(p) > 0,
        floor = top - f.parapet;
      f.wall = col;
      const tag = plaster.has(col) ? 24 : 8;
      p.forEach((a, i) => {
        const b = p[(i + 1) % p.length],
          w = wall(m, a, b, turned);
        quad(m, [-w / 2, base - 2.5, 0], [w / 2, base - 2.5, 0], [w / 2, top, 0], [-w / 2, top, 0], col, tag);
        quad(m, [w / 2, floor, -0.22], [-w / 2, floor, -0.22], [-w / 2, top, -0.22], [w / 2, top, -0.22], shadeOf(col), tag);
        m.box(w, 0.1, 0.34, pale, 0, top, -0.1, { trim: 3 });
        // Fronts start where the paving in front of them lies.
        const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
          nx = ((b[1] - a[1]) * (turned ? 1 : -1)) / w,
          nz = ((a[0] - b[0]) * (turned ? 1 : -1)) / w;
        const y0 = Math.max(base, ground(mid[0] + nx * 1.4, mid[1] + nz * 1.4));
        const [style, opt = {}] = fronts[i] || ["plain"];
        styles[style](m, near, w, y0, top, f, opt);
      });
      flat(m, p, floor, "#b9ae9a", 12);
      // Roofs: water tank, stair head, aerial, condensers.
      const c = p.reduce((s, [x, z]) => [s[0] + x / p.length, s[1] + z / p.length], [0, 0]);
      if (name !== "chapel") {
        m.at(X + c[0], floor, Z + c[1], hash2(f.id, 3) * 3);
        m.box(3, 2.5, 2.6, shadeOf(col), 1.4, 0, 0.4, { trim: 3 });
        m.cyl(0.62, 0.62, 1.2, near ? 12 : 7, "#d9d6cd", -1.6, 0.5, -0.6);
        m.box(1.5, 0.5, 1.5, "#a9a294", -1.6, 0, -0.6);
        // Kitchen flues of the restaurants below.
        if (name === "ponte") for (let i = 0; i < 3; i++) m.cyl(0.32, 0.32, 3.4 + 0.5 * (i % 2), 8, "#b9bdbf", 2 + i * 0.9, 0, 6 - i * 0.7);
        if (near) {
          for (let i = 0; i < 3; i++) m.box(0.9, 0.7, 0.4, "#d4d4cf", -0.6 + i * 1.05, 0, 2.1);
          m.box(0.05, 3.2, 0.05, "#8b8f90", 2.4, 2.5, 0.4);
          for (let i = 0; i < 4; i++) m.box(0.9 - 0.12 * i, 0.03, 0.03, "#8b8f90", 2.4, 4.6 + i * 0.25, 0.4);
        }
      } else {
        m.at(X - 24.4, floor - 0.1, Z - 9.8, Math.PI / 2);
        m.roof(7.2, 1.5, 11, "#cbb084", 0, 0, 0, { ridge: 1, trim: 1 });
      }
    }
    m.at(...before);
    return true;
  }
  // Height of the ground or of the paving on top of it.
  function ground(x, z) {
    let h = groundH(X + x, Z + z);
    for (const [, p, top] of decks) if (top < 6 && top > h && inPoly(p, x, z)) h = top;
    return h;
  }

  function drawDeck(f, m, near) {
    const [name, p, top] = decks[f.plan - houses.length],
      turned = area(p) > 0;
    const low = top === Q,
      paving = {
        yard: brick,
        love: brick,
        north: "#a9a398",
        east: "#a7a197",
        terrace: "#c5b79d",
        cuba: "#cdbf9f",
        giuliano: "#b9ae9a",
        raffael: "#b9ae9a",
        boats: "#c9bfa9",
      }[name];
    flat(m, p, top, paving, name === "yard" || name === "love" ? 28 : 24);
    p.forEach((a, i) => {
      const b = p[(i + 1) % p.length],
        w = wall(m, a, b, turned);
      if (w < 0.05) return;
      // Vaulted fronts have their own wall with real openings.
      if (!i && ["cuba", "giuliano", "raffael", "boats"].includes(name)) return;
      quad(
        m,
        [-w / 2, low ? -3.4 : -0.2, 0],
        [w / 2, low ? -3.4 : -0.2, 0],
        [w / 2, top, 0],
        [-w / 2, top, 0],
        low ? "#b7a98f" : "#d2ba8c",
        8,
      );
      const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (low && sea(...mid) < 0.4) {
        // Coping of worn concrete, a weed line at the water, iron rings.
        m.box(w + 0.3, 0.26, 1.3, concrete, 0, top - 0.248, -0.56, { trim: 3 }); // level with the quay: people walk on it
        quad(m, [-w / 2, -1.1, 0.03], [w / 2, -1.1, 0.03], [w / 2, -0.16, 0.03], [-w / 2, -0.16, 0.03], "#5f6247", 24);
        if (near) for (let k = 0; k < w / 4; k++) m.box(0.14, 0.14, 0.04, iron, -w / 2 + 2 + k * 4, top - 0.36, 0.12);
      } else if (!low && top < 4) m.box(w + 0.1, 0.16, 0.5, pale, 0, top - 0.13, -0.18, { trim: 3 });
    });
    if (name === "yard" && near) {
      // The concrete tongues between the bricks.
      flat(m, [[-1.8, 39.6], [4.6, 34.4], [1.4, 29], [-3.4, 33.6]], top + 0.012, concrete);
      flat(m, [[16.4, 24.6], [36, 23.2], [36.4, 20.4], [17.4, 20.6]], top + 0.012, "#bdb19c");
      m.at(X, top, Z, 0);
      for (let i = 0; i < 70; i++) {
        const x = -13 + 48 * hash2(i, 3),
          z = 10 + 26 * hash2(i, 8);
        if (inPoly(yard, x, z) && !nearSlip(x, z))
          m.floor(0.3 + 1.1 * hash2(i, 1), 0.2 + 0.7 * hash2(i, 2), i % 3 ? "#9c6c5e" : "#8f7a6c", x, 0.016, z, {
            ry: i,
            trim: 3,
          });
      }
    }
    if (name === "cuba") arcade(m, near);
    if (name === "giuliano") giuliano(m, near, top);
    if (name === "raffael") raffael(m, near, top);
    if (name === "boats") boathouseWall(m, near, top);
  }
  // Four vaults below the café terrace, with boats and nets inside.
  function arcade(m, near) {
    const { archWall, archBand } = harbourSights.parts,
      seg = near ? 14 : 7,
      H = CUBA - Q;
    const w = wall(m, cuba[0], cuba[1], area(cuba) > 0, Q),
      bw = (w - 1.6) / 4;
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * bw,
        r = 1.52;
      archWall(m, x - bw / 2, x + bw / 2, -0.1, H - 0.1, -1.2, 0.32, x, r, 1.6, seg, i % 2 ? "#d6bb88" : "#cfb27d", "#b2935f");
      archBand(m, x, 1.6, r, r + 0.36, 0.32, 0.09, seg, "#dcc597");
      m.box(2 * r, 1.6 + r, 0.04, i === 3 ? "#5a4c39" : "#171512", x, 0, -1.1);
      // An iron gate in front of each vault.
      if (near)
        for (let k = -4; k <= 4; k++) {
          const q = (k / 5) * r;
          m.box(0.03, 1.6 + Math.sqrt(r * r - q * q), 0.03, "#2b2622", x + q, 0, 0.1);
        }
      m.box(0.42, H - 0.2, 0.16, "#dfc898", x + bw / 2, 0, 0.36, { trim: 1 });
      if (near) {
        m.box(1.5, 0.5, 0.7, ["#6b4a34", "#31506a", "#8a7a58", "#47614f"][i], x - 0.3, 0, -0.7);
        m.blob(0.4, 0.3, 0.35, "#4d6a4a", x + 0.7, 0.25, -0.6);
      }
    }
    for (const s of both) m.box(0.8, H, 0.34, "#d4b985", s * (w / 2 - 0.4), 0, 0.16, { trim: 1 });
    m.box(w + 0.3, 0.24, 0.6, pale, 0, H - 0.14, 0.2, { trim: 3 });
    // Stone piers with an iron rail between them, name boards, amber lamps on the wall.
    for (let i = 0; i <= 5; i++) {
      const x = (i / 5 - 0.5) * (w - 0.5);
      m.box(0.5, 1.2, 0.5, "#dcc597", x, H, 0.05, { trim: 3 });
      m.box(0.64, 0.16, 0.64, pale, x, H + 1.2, 0.05, { trim: 3 });
      if (i < 5) rail(m, near, x + 0.25, x + (w - 0.5) / 5 - 0.25, H, 0.1, 1.05);
    }
    for (let i = 0; i <= 4; i++) {
      const x = clamp((i - 2) * bw, -w / 2 + 0.5, w / 2 - 0.5);
      m.cyl(0.13, 0.27, 0.52, 4, "#d99a3c", x, 3.35, 0.72, { glow: NIGHT });
      m.cyl(0.34, 0.06, 0.26, 4, "#e0d3b0", x, 3.87, 0.72);
      m.beam([x, 3.2, 0.36], [x, 3.3, 0.72], 0.05, iron);
      if (near) for (const q of both) m.beam([x + q * 0.09, 3.35, 0.81], [x + q * 0.19, 3.87, 0.91], 0.022, iron);
    }
    for (const [x, long, words] of [[-5.4, 4.2, [["CUBA", 0, 0.62]]], [3.6, 5, [["BISTRO", -1.35, 0.32], ["PIZZERIA", 1.3, 0.28]]]]) {
      m.box(long, 0.95, 0.08, "#f3f0e8", x, H + 0.08, 0.36, { trim: 3 });
      for (const [t, q, size] of words) letters(m, t, x + q, H + 0.56 - size / 2, 0.42, size, "#22262a");
      for (const q of long < 4.5 ? [-1.65, 1.65] : [-0.12]) letters(m, "*", x + q, H + 0.36, 0.42, 0.4, "#c8322b");
    }
    // Five large umbrellas in olive green over the tables, and the red bar.
    m.at(X + 5, CUBA, Z + 0.6, -0.18);
    for (const [x, z, h] of [[-7, 2.4, 3], [-0.6, 2.6, 3.15], [5.8, 2.4, 3], [-4, -3.6, 3.5], [2.6, -3.6, 3.6]]) sail(m, near, x, z, 3.3, "#c6c28d", h);
    m.box(4.6, 1.1, 1.3, "#8e1f1c", -7.4, 0, -2.9, { trim: 3 });
    m.box(4.8, 0.5, 1.6, "#a32622", -7.4, 2.35, -2.9, { trim: 3 });
    for (const q of both) m.box(0.16, 1.5, 0.16, "#8e1f1c", -7.4 + q * 2.25, 1.1, -2.3);
    if (near) {
      for (let i = 0; i < 6; i++) m.box(0.09, 0.3, 0.09, ["#3f6b45", "#c98a3a", "#e8e2d2"][i % 3], -9 + i * 0.62, 1.1, -2.7);
      for (let i = 0; i < 15; i++) table(m, -8.6 + (i % 5) * 3.6, [3.4, 0.4, -2.2][Math.floor(i / 5)] + 0.3 * Math.sin(i * 2), i, i % 4 ? "#3a3532" : "#a8b83a");
      // A string of bulbs from umbrella to umbrella.
      for (let i = 0; i < 26; i++) m.blob(0.05, 0.06, 0.05, "#f6e2a8", -10 + i * 0.75, 2.55 - 0.22 * Math.abs(Math.sin(i * 0.52)), 5.3, { rough: 0, glow: NIGHT });
    }
  }
  // A square umbrella on a post: r is about half its width, h the height of its edge above the floor.
  function sail(m, near, x, z, r, col = "#e6dcb4", h = 2.5) {
    const rise = 0.36 + r * 0.13;
    m.cyl(0.05, 0.05, h + rise, 6, "#d8d2c0", x, 0, z);
    const k = m.n,
      rgb = rgbOf(col),
      n = 4,
      R = r * 1.36;
    m.room(12, 24);
    for (const s of both) {
      m.v(x, h + rise, z, ...rgb, 24);
      for (let i = 0; i <= n; i++) {
        const a = ((i + 0.5) * Math.PI) / 2;
        m.v(x + R * Math.cos(a), h, z + R * Math.sin(a), ...rgb, 24);
      }
    }
    for (let i = 0; i < n; i++) {
      m.t(k, k + 2 + i, k + 1 + i);
      m.t(k + n + 2, k + n + 3 + i, k + n + 4 + i);
    }
    if (near)
      for (let i = 0; i < n; i++) {
        const a = ((i + 0.5) * Math.PI) / 2;
        m.beam([x, h + rise * 0.3, z], [x + R * 0.98 * Math.cos(a), h + 0.01, z + R * 0.98 * Math.sin(a)], 0.025, "#cfc7ae");
      }
  }
  // An umbrella folded round its post.
  function folded(m, x, z, h, col) {
    m.cyl(0.04, 0.04, h, 5, "#c9c2b0", x, 0, z);
    m.cyl(0.21, 0.05, h * 0.62, 7, col, x, h * 0.36, z);
  }
  function table(m, x, z, i, wood = "#7b5a3c") {
    m.box(0.8, 0.05, 0.8, i % 3 ? "#e9e2d2" : wood, x, 0.72, z);
    m.cyl(0.04, 0.04, 0.72, 5, iron, x, 0, z);
    m.box(0.44, 0.04, 0.44, iron, x, 0, z);
    for (const s of both) {
      const u = x + s * 0.72;
      m.box(0.42, 0.05, 0.42, wood, u, 0.44, z);
      m.box(0.04, 0.46, 0.42, wood, u + s * 0.2, 0.46, z);
      for (const a of both) for (const b of both) m.box(0.035, 0.44, 0.035, wood, u + a * 0.17, 0, z + b * 0.17);
    }
  }
  // San Giuliano: tall open arches in stone, and above them an open terrace
  // under a wide flat roof that also covers the lane behind.
  function giuliano(m, near, top) {
    const { archWall, archBand } = harbourSights.parts,
      p = decks[f_("giuliano")][1],
      w = wall(m, p[0], p[1], area(p) > 0, T),
      H = top - T,
      seg = near ? 16 : 8,
      bw = w / 3;
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * bw,
        r = 1.18;
      archWall(m, x - bw / 2, x + bw / 2, -0.1, H - 0.05, -1, 0.3, x, r, 2.7, seg, "#d9bf8f", "#a98a5a");
      archBand(m, x, 2.7, r, r + 0.3, 0.3, 0.06, seg, "#e4d1a6");
      m.box(2 * r, 2.7 + r, 0.04, i ? "#1b1714" : "#7d3a2e", x, 0, -0.95);
      if (near) rail(m, near, x - r, x + r, 0, 0.2, 0.95);
    }
    m.box(w + 0.3, 0.3, 0.6, pale, 0, H - 0.3, 0.2, { trim: 3 });
    letters(m, "SAN GIULIANO", -w * 0.22, H - 0.92, 0.34, 0.34, "#6d6a64");
    rail(m, near, -w / 2, w / 2, H, 0.24, 1);
    const back = -5.4,
      deep = 9.2;
    // Dining room at the back, white tables in front of it.
    m.box(w * 0.5, 2.7, 0.12, "#6b3a2e", w * 0.2, H, back + 0.3);
    for (let i = 0; i <= 4; i++) for (const z of [0, back]) m.box(0.13, 3.05, 0.13, "#1f1c1a", (i / 4 - 0.5) * (w - 0.4), H, z);
    if (near) {
      for (let i = 0; i < 10; i++) table(m, -w / 2 + 1.5 + (i % 5) * 2.7, 0, i, "#4a3a2e");
      for (let i = 0; i < 18; i++) {
        const x = (i / 17 - 0.5) * (w - 0.8);
        m.box(0.6, 0.16, 0.18, "#4a3a2e", x, H + 0.86, 0.3);
        for (const q of [-0.18, 0, 0.18]) m.blob(0.13, 0.11, 0.11, q ? "#5f7d3f" : ["#c4553a", "#d9a13a"][i % 2], x + q, H + 1.08, 0.3, { glow: 6 });
      }
    }
    m.box(w + 1, 0.2, deep, "#8a6b4c", 0, H + 3.05, 0.7 - deep / 2, { trim: 2 });
    m.box(w + 1.2, 0.18, deep + 0.2, "#c3a677", 0, H + 3.25, 0.7 - deep / 2, { trim: 3 });
  }
  // Raffael: a rough vault and two glazed ones with the name on them, a
  // terrace of folded umbrellas on the roof.
  function raffael(m, near, top) {
    const { archWall, archBand } = harbourSights.parts,
      p = decks[f_("raffael")][1],
      w = wall(m, p[0], p[1], area(p) > 0, T),
      H = top - T,
      seg = near ? 16 : 8,
      bw = w / 3;
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * bw,
        r = i ? 1.15 : 1.6;
      archWall(m, x - bw / 2, x + bw / 2, -0.1, H - 0.05, -0.5, 0.3, x, r, i ? 2.7 : 2.1, seg, "#dcc393", "#a98a5a");
      archBand(m, x, i ? 2.7 : 2.1, r, r + 0.32, 0.3, 0.06, seg, "#e6d4aa");
      m.box(2 * r, (i ? 2.7 : 2.1) + r, 0.05, i ? "#26323a" : "#14110e", x, 0, -0.42, { glow: i ? 2 : 0 });
      if (!i) continue;
      for (const q of [-0.4, 0.4]) m.box(0.07, 3.4, 0.09, dark, x + q, 0, -0.36);
      m.box(2 * r, 0.09, 0.1, dark, x, 2.55, -0.36);
      letters(m, "RAFFAEL", x, 2.85, -0.33, 0.24, white);
    }
    m.box(w + 0.3, 0.3, 0.6, pale, 0, H - 0.3, 0.2, { trim: 3 });
    rail(m, near, -w / 2, w / 2, H, 0.2, 1);
    m.at(m.x + m.ox, top, m.z + m.oz, m.ry);
    for (let i = 0; i < 8; i++) folded(m, -6.2 + (i % 4) * 4.1, i > 3 ? -4.6 : -1.7, 3.6, "#cdb48b");
    if (near) for (let i = 0; i < 12; i++) table(m, -6 + (i % 6) * 2.4, i > 5 ? -5.4 : -2.8, i, "#3f3a36");
    m.box(4, 1.1, 0.9, "#9fd0bd", -4.6, 0, -6.6, { trim: 3 });
    if (near)
      for (let i = 0; i < 22; i++)
        m.blob(0.32, 0.26, 0.24, i % 3 ? "#5a7c43" : "#80995a", (i / 21 - 0.5) * (w - 0.4), 0.25, -0.05, { glow: 6 });
  }
  // The long stone wall of the eastern boathouses: nine tall arches, each with
  // a white fanlight of small panes over planked doors with long black hinges.
  // Bare stained stone at the western end, where the wall turns to the slips.
  function boathouseWall(m, near, top) {
    const p = decks[f_("boats")][1],
      w = wall(m, p[0], p[1], area(p) > 0, Q),
      H = top - Q,
      { archWall, archBand } = harbourSights.parts,
      bw = 4.25,
      r = 1.3,
      sp = 2.95,
      end = w / 2 - 0.7,
      from = end - 9 * bw,
      stone = "#d9c391",
      cream = "#e6dbb8",
      hinge = "#3c4244",
      n = near ? 12 : 6;
    for (let i = 0; i < 9; i++) {
      const x = from + (i + 0.5) * bw,
        venue = { 1: ["MÉZ", "#1d2f3a", "#e8c987"], 3: ["BEER DOG", "#d9a53a", "#231c14"], 8: ["OYOY", "#f3f0e8", "#2d6f86"] }[i],
        open = i === 4 || i === 5;
      archWall(m, x - bw / 2, x + bw / 2, -0.3, H, -0.45, 0, x, r, sp, n, i % 3 ? stone : "#d3bb87", "#b59562");
      archBand(m, x, sp, r + 0.18, r + 0.42, 0, 0.08, n, "#e3d0a2");
      m.box(2 * r, 0.34, 0.46, "#b7a27c", x, -0.3, -0.22, { trim: 3 });
      m.box(bw - 2 * r, 0.2, 0.14, "#e3d0a2", x - bw / 2, sp - 0.12, 0.05, { trim: 3 });
      m.box(2 * r, r + 0.05, 0.04, "#49545a", x, sp, -0.42, { glow: 0 });
      m.box(2 * r, 0.14, 0.16, cream, x, sp - 0.12, -0.34);
      const bars = near ? 6 : 3;
      for (let k = 1; k < bars; k++) {
        const u = ((k / bars) * 2 - 1) * r;
        m.box(0.06, Math.sqrt(r * r - u * u), 0.06, "#f1ecda", x + u, sp, -0.37);
      }
      for (const y of [0.4, 0.8]) m.box(2 * Math.sqrt(r * r - y * y), 0.06, 0.06, "#f1ecda", x, sp + y, -0.37);
      if (venue) {
        // A restaurant in the vault: glass doors, its name below the fanlight, tables on the quay.
        const [title, board, ink] = venue;
        m.box(2 * r, sp - 0.12, 0.05, glass, x, 0, -0.4, { glow: 2 });
        for (let k = 0; k <= 4; k++) m.box(0.07, sp - 0.12, 0.1, "#2c2a28", x + (k / 2 - 1) * (r - 0.03), 0, -0.36);
        m.box(2 * r + 0.5, 0.52, 0.14, board, x, sp - 0.3, 0.09, { trim: 3 });
        letters(m, title, x, sp - 0.21, 0.18, 0.33, ink, NIGHT);
        for (const q of both) m.blob(0.26, 0.5, 0.26, "#567a3c", x + q * (r + 0.35), 0.62, 0.4, { rough: 0.3 });
        if (near) for (const q of both) table(m, x + q * 1.15, 1.9, i + q, "#4d5a5e");
        continue;
      }
      if (open) {
        // Two stores at work: the doors stand folded back against the wall.
        m.box(2 * r, sp - 0.12, 0.04, "#1d1b19", x, 0, -0.43);
        for (const q of both) m.box(0.72, sp - 0.2, 0.07, "#dcc07c", x + q * (r + 0.4), 0.03, 0.06, { trim: 3 });
        continue;
      }
      m.box(2 * r, sp - 0.12, 0.08, i % 4 === 3 ? "#dfe0da" : cream, x, 0, -0.38, { trim: 3 });
      if (!near) continue;
      for (let k = 1; k < 10; k++) m.box(k === 5 ? 0.035 : 0.016, sp - 0.16, 0.01, "#a5956a", x - r + (k * r) / 5, 0.02, -0.333);
      for (const y of [0.4, 1.4, 2.4]) for (const q of both) m.box(0.95, 0.07, 0.03, hinge, x + q * (r - 0.5), y, -0.325);
    }
    quad(m, [-w / 2, -0.3, 0], [from, -0.3, 0], [from, H, 0], [-w / 2, H, 0], stone, 8);
    quad(m, [end, -0.3, 0], [w / 2, -0.3, 0], [w / 2, H, 0], [end, H, 0], stone, 8);
    m.box(w + 0.2, 0.26, 0.42, "#cdb784", 0, H - 0.3, 0.1, { trim: 3 });
    rail(m, near, -w / 2, w / 2, H, 0.05, 1.05, "#eceeec");
    // Light canopies at both ends of the terrace, umbrellas between them.
    m.at(m.x + m.ox, top, m.z + m.oz, m.ry);
    for (const [x, long] of [[-16.6, 9.6], [16.4, 8.4]]) {
      m.box(long, 0.14, 8.4, "#f1efe8", x, 2.8, -4.9, { trim: 3 });
      for (const q of both) for (const z of [-1, -8.8]) m.box(0.1, 2.8, 0.1, "#e4e3dd", x + q * (long / 2 - 0.2), 0, z);
      if (near) for (let i = 0; i < 6; i++) table(m, x - 2.8 + (i % 3) * 2.8, i > 2 ? -6.4 : -3, i, "#6a5746");
    }
    for (const x of [-8, -2.6, 2.8, 8]) sail(m, near, x, -2.6, 1.5, "#e9ddb9");
    if (near) for (let i = 0; i < 6; i++) table(m, -8 + i * 3.2, -5.6, i, "#5d6c74");
  }
  const f_ = name => decks.findIndex(d => d[0] === name);

  // ---------- boats ----------
  const paints = [
    ["#2b4f8c", "#2b4f8c", "#d8b23a", "#2f6fb0"], ["#f0eee8", "#f0eee8", "#2f6f9e", "#f0eee8"],
    ["#2b8f98", "#e9e6dc", "#e9e6dc", "#2b8f98"], ["#23476f", "#23476f", "#b83a32", "#e9e6dc"],
    ["#e8e5dd", "#e8e5dd", "#e8e5dd", "#c8452f"], ["#3f8f5f", "#d8b23a", "#c8452f", "#3f8f5f"],
  ];
  // kind: 0 rowing boat, 1 covered with canvas, 2 white motor boat, 3 small cruiser, 4 fishing vessel.
  const depth = [0.62, 0.85, 0.95, 1.25, 1.9],
    size = [3.9, 5.6, 5.9, 7.4, 11.4];
  function boat(m, near, kind, i) {
    const L = size[kind],
      B = [1.5, 1.95, 2.2, 2.6, 3.7][kind],
      H = depth[kind],
      paint = paints[kind > 1 ? 1 : i % 6];
    const A = harbourSights.parts.hull(m, near, L, B, H, paint, !kind);
    if (kind === 0) {
      for (const z of [-0.27, 0, 0.24]) m.box(B * 0.86, 0.05, 0.24, "#a9794c", 0, H * 0.72, z * L);
      if (near) for (const s of both) m.beam([s * 0.3, H + 0.06, -L * 0.3], [s * 0.2, H + 0.1, L * 0.3], 0.035, "#b98f5e");
    }
    if (kind === 1) {
      // Canvas over a ridge pole.
      const col = ["#d8d6cf", "#ece9e0", "#c9b88f", "#3a6ea5", "#dcd9d0"][i % 5],
        n = near ? 7 : 4;
      for (let k = 0; k < n; k++)
        for (const s of both) {
          const p = t => {
            const z = (t - 0.44) * L * 0.94,
              b = (B / 2) * 1.05 * Math.min(1, 0.8 + t) * Math.pow(Math.max(0, 1 - t ** 3.2), 0.62),
              r = H * (0.9 + 0.25 * t * t);
            return [[s * b, r, z], [0, r + 0.62 * Math.sin(Math.PI * Math.min(1, 0.18 + t * 0.9)), z]];
          };
          const [a, c] = p(k / n),
            [b, d] = p((k + 1) / n);
          quad(m, b, d, c, a, col, 24);
          quad(m, a, c, d, b, col, 24);
        }
    }
    if (kind === 4) {
      // Wheelhouse forward of the middle, a mast, a gantry over the working deck.
      const y = H * 0.95;
      m.box(B * 0.62, 2.1, L * 0.24, "#f4f2ec", 0, y, L * 0.12, { trim: 3, tz: 0.94 });
      m.box(B * 0.72, 0.12, L * 0.3, "#f4f2ec", 0, y + 2.1, L * 0.12, { trim: 3 });
      m.pane(B * 0.52, 0.7, "#26343c", 0, y + 1.15, L * 0.245, { glow: 2 });
      for (const s of both) m.pane(L * 0.18, 0.6, "#26343c", s * B * 0.315, y + 1.2, L * 0.12, { ry: (s * Math.PI) / 2, glow: 2 });
      m.cyl(0.07, 0.04, 3.4, 6, "#e4e3dd", 0, y + 2.2, L * 0.06);
      m.box(1.1, 0.07, 0.07, "#e4e3dd", 0, y + 4.2, L * 0.06);
      for (const s of both) m.beam([s * B * 0.42, y, -L * 0.36], [s * B * 0.42, y + 2, -L * 0.36], 0.07, "#e4e3dd");
      m.beam([-B * 0.42, y + 2, -L * 0.36], [B * 0.42, y + 2, -L * 0.36], 0.07, "#e4e3dd");
      m.box(1.2, 0.7, 1, "#c8762f", 0.4, y, -L * 0.2, { trim: 3 });
      if (near) for (let i = 0; i < 4; i++) m.blob(0.3, 0.24, 0.3, i % 2 ? "#3f7f6a" : "#d8873a", -0.8 + (i % 2) * 0.5, y + 0.12, -L * 0.3 + i * 0.5);
    } else if (kind > 1) {
      m.box(B * 0.72, 0.4, L * 0.3, "#f4f2ec", 0, H * 0.9, L * 0.1, { trim: 3, tz: 0.8 });
      m.box(B * 0.66, 0.38, 0.05, "#33444d", 0, H * 0.9 + 0.42, L * 0.2, { glow: 2, tx: 0.86 });
      m.box(B * 0.74, 0.3, L * 0.26, "#3b4a57", 0, H * 0.88, -L * 0.2);
      if (kind === 3) {
        m.box(B * 0.7, 1.05, L * 0.22, "#f4f2ec", 0, H * 0.9 + 0.3, -0.05, { tz: 0.8, trim: 3 });
        for (const s of both)
          m.pane(L * 0.17, 0.42, "#26343c", s * B * 0.35, H * 0.9 + 0.8, -0.05, { ry: (s * Math.PI) / 2, glow: 2 });
        m.pane(B * 0.56, 0.42, "#26343c", 0, H * 0.9 + 0.8, L * 0.1, { glow: 2 });
        m.box(B * 0.86, 0.08, L * 0.3, "#f4f2ec", 0, H * 0.9 + 1.34, -0.05, { trim: 3 });
      }
      if (near)
        for (const s of both)
          for (let k = Math.ceil(A.length * 0.5); k < A.length - 2; k++)
            m.beam(
              [s * A[k][4][0] * 0.9, A[k][4][1] + 0.42, A[k][4][2]],
              [s * A[k + 1][4][0] * 0.9, A[k + 1][4][1] + 0.42, A[k + 1][4][2]],
              0.018,
              "#c9ced0",
            );
    }
    if (kind && kind < 4 && i % 4) {
      m.box(0.36, 0.62, 0.4, "#23282c", 0, H * 0.8, -L * 0.46, { trim: 3 });
      m.box(0.12, 0.9, 0.16, "#3a4044", 0, -0.1, -L * 0.47);
    }
    if (near) {
      // Tie rubber fenders over the gunwale, following the hull profile.
      if(kind>0) for(const s of both) for(const fraction of [.32,.61]) {
        const rim=A[Math.floor(fraction*A.length)][4], x=s*(rim[0]+.094);
        m.beam([s*rim[0],rim[1],rim[2]],[x,rim[1]-.13,rim[2]],.011,"#c7bda5");
        m.blob(.09,.19,.09,i%3?"#e4e0d1":"#255886",x,rim[1]-.24,rim[2]);
      }
      m.beam([0, H * 1.1, L * 0.6], [0.15, -0.1, L * 0.78], 0.012, "#cfc7b2");
    }
  }
  function moor(x, z, ry, kind, i) {
    place(
      X + x,
      Z + z,
      m => boat(m, true, kind, i),
      m => boat(m, false, kind, i),
      // The boards lie at 0.4 of the depth of the hull, so the inside stays dry.
      { y: SEA_Y - 0.3 * depth[kind], ry, afloat: "z" },
    );
  }

  // ---------- quay furniture ----------
  // One drawing for both distances: it gets `near` as its second argument. With
  // `null` for the far one a thing is drawn from nearby only.
  function place(x, z, near, far, options) {
    W3D.put(x, z, near, far === undefined ? m => near(m, false) : far, options);
  }
  const lantern = (m, near) => {
    m.cyl(0.16, 0.1, 0.5, near ? 9 : 5, iron);
    m.cyl(0.06, 0.045, 3, near ? 8 : 5, iron, 0, 0.5);
    m.cyl(0.09, 0.09, 0.1, 7, iron, 0, 2.3);
    m.box(0.62, 0.04, 0.04, iron, 0, 3.05);
    m.cyl(0.1, 0.19, 0.46, 6, "#f6e3b4", 0, 3.55, 0, { glow: NIGHT });
    m.cyl(0.25, 0.05, 0.24, 6, iron, 0, 4.01);
    m.blob(0.05, 0.09, 0.05, iron, 0, 4.28, 0, { rough: 0 });
    if (near)
      for (let i = 0; i < 6; i++) {
        const a = (i * TAU) / 6;
        m.beam([0.1 * Math.cos(a), 3.55, 0.1 * Math.sin(a)], [0.2 * Math.cos(a), 4.02, 0.2 * Math.sin(a)], 0.013, iron);
      }
  };
  function bench(x, z, ry, col = "#6b4a36", y = Q) {
    place(
      X + x,
      Z + z,
      m => {
        for (const s of both) {
          m.box(0.06, 0.44, 0.5, iron, s * 0.75);
          m.beam([s * 0.75, 0.42, -0.2], [s * 0.75, 0.92, -0.32], 0.03, iron);
        }
        for (let i = 0; i < 4; i++) {
          m.box(1.8, 0.04, 0.1, col, 0, 0.43, -0.17 + i * 0.13);
          if (i < 3) m.box(1.8, 0.1, 0.035, col, 0, 0.54 + i * 0.13, -0.24 - 0.03 * i);
        }
      },
      null,
      { y, ry },
    );
    W3D.block(X + x, Z + z, 1.8, 0.55, ry, y - 0.2, y + 0.8, false);
    W3D.seats(X + x, Z + z, y + 0.47, ry, [[-0.42, -0.05, 0], [0.42, -0.05, 0]]);
  }
  function planter(x, z, i, y = Q) {
    place(
      X + x,
      Z + z,
      (m, near = true) => {
        m.box(0.74, 0.78, 0.74, white, 0, 0, 0, { trim: 3, tx: 1.06, tz: 1.06 });
        for (let k = 0; k < (near ? 7 : 2); k++)
          m.blob(
            0.24,
            0.22 + 0.08 * hash2(i, k),
            0.24,
            k % 2 ? "#6f8455" : "#5b7244",
            0.21 * Math.cos(k * 2.3),
            0.98 + 0.22 * hash2(k, i),
            0.21 * Math.sin(k * 2.3),
            { glow: 6 },
          );
        if (near && Math.round(i) % 3 === 1)
          for (let k = 0; k < 5; k++)
            m.blossom(0.24 * Math.cos(k * 1.7), 1.36 + 0.1 * (k % 3), 0.24 * Math.sin(k * 1.7), 0.22, "#c8452f");
      },
      m => {
        m.box(0.76, 0.78, 0.76, white, 0, 0, 0, { trim: 3 });
        m.blob(0.34, 0.42, 0.34, "#607c44", 0, 1, 0, { glow: 6 });
      },
      { y, ry: i },
    );
    W3D.block(X + x, Z + z, 0.76, 0.76, i, y - 0.2, y + 0.9, false);
  }
  function ashore(x, z, ry, kind, i) {
    // A mix of chocked timber cradles and wheeled slip trailers.
    const lift = 0.62, trailer = kind < 3 && i % 3 === 1;
    const base = (m, near) => {
      if (trailer) {
        for (const s of both) {
          m.beam([s*.55,.39,-1.82],[s*.55,.39,1.26],.05,"#6c7778");
          m.beam([s*.55,.39,1.26],[0,.34,2.62],.05,"#6c7778");
          m.blob(.145,.32,.32,"#282c30",s*.77,.32,-.32);
          if (near) {
            m.blob(.06,.175,.175,"#92918b",s*.89,.32,-.32);
            m.blob(.035,.075,.075,"#514c44",s*.937,.32,-.32);
            m.box(.29,.065,.72,"#859190",s*.77,.67,-.32);
          }
        }
        m.box(1.6,.1,.1,iron,0,.31,-.32);
        m.box(.48,.34,.5,lime,0,0,1.9,{trim:1});
        m.box(.12,.23,.2,iron,0,.36,1.25);
      } else for (const v of [-1.5, 1.3]) for (const s of both) m.box(0.5, lift + 0.05, 0.4, "#cdb68c", s * 0.42, 0, v, { trim: 1 });
      if (near) for (const v of [-1.5, 1.3]) m.box(1.9, 0.12, 0.18, "#7b5b3e", 0, lift - 0.05, v);
    };
    const all = near => m => {
      base(m, near);
      const { x: u, z: v, y, ry: r } = m;
      m.at(u + m.ox, y + lift, v + m.oz, r);
      boat(m, near, kind, i);
      if (kind===0 && i%2===0) {
        const h=depth[kind];
        m.box(1.56,.064,2.23,"#28425b",0,h+1.23,-.46,{tz:.96});
        if(near) for(const s of both) {
          m.beam([s*.65,h,-1.32],[s*.74,h+1.24,-.77],.018,"#abb6ba");
          m.beam([s*.65,h,.51],[s*.74,h+1.24,-.11],.018,"#abb6ba");
          m.beam([s*.66,h,-1.6],[s*.74,h+1.24,-1.52],.009,white);
          m.beam([s*.42,h,1.32],[s*.74,h+1.24,.59],.009,white);
        }
      }
      m.at(u + m.ox, y, v + m.oz, r);
    };
    place(X + x, Z + z, all(true), all(false), { y: Q, ry });
    W3D.block(X + x, Z + z, kind > 3 ? 3.2 : 1.9, size[kind], ry, Q - 0.2, Q + (kind > 3 ? 3.4 : 1.7));
  }
  function flight(x, z, ry, width, n, top, rise, run, col = "#cbb68f") {
    // Steps going down along local +z from the edge at (x,z).
    place(
      X + x,
      Z + z,
      (m, near = true) => {
        for (let j = 0; j < n; j++) {
          m.box(width, rise * (n - j) + 0.1, run + 0.02, col, 0, -rise * n - 0.1, run * (j + 0.5), { trim: 3 });
          if (near) m.box(width, 0.03, 0.05, pale, 0, -rise * j - 0.02, run * (j + 1) - 0.02);
        }
      },
      m => {
        for (let j = 0; j < n; j += 2)
          m.box(width, rise * (n - j) + 0.1, run * 2, col, 0, -rise * n - 0.1, run * (j + 1), { trim: 3 });
      },
      { y: top - rise, ry },
    );
    for (let j = 0; j < n; j++) {
      const [a, b] = turn(0, run * (j + 0.5), ry);
      W3D.tread(X + x + a, Z + z + b, width, run + 0.03, ry, top - rise * (j + 1));
    }
  }
  // Coast road side: retaining wall, footway behind it, piers and railing.
  function parapet(line) {
    const [a, b] = line,
      len = Math.hypot(b[0] - a[0], b[1] - a[1]),
      u = (b[0] - a[0]) / len,
      v = (b[1] - a[1]) / len,
      n = Math.round(len / 2.05),
      ry = Math.atan2(-v, u);
    for (let i = 0; i < n; i++) {
      const t = ((i + 0.5) / n) * len,
        w = len / n,
        x = a[0] + u * t,
        z = a[1] + v * t,
        y = road(x, z);
      // Local +z points to the water here.
      const l = road(x - (u * w) / 2, z - (v * w) / 2) - y,
        r = road(x + (u * w) / 2, z + (v * w) / 2) - y;
      place(
        X + x,
        Z + z,
        (m, near = true) => {
          quad(m, [-w / 2, Q - y - 0.2, 0], [w / 2, Q - y - 0.2, 0], [w / 2, r + 0.1, 0], [-w / 2, l + 0.1, 0], "#d6bd8c", 8);
          quad(m, [-w / 2, l, -4.7], [-w / 2, l + 0.02, 0.1], [w / 2, r + 0.02, 0.1], [w / 2, r, -4.7], "#c0a79a", 24);
          if (near)
            for (let k = 0; k < 4; k++)
              quad(
                m,
                [-w / 2 + 0.02, l + 0.03, -3.6 + k * 0.86],
                [-w / 2 + 0.02, l + 0.03, -2.8 + k * 0.86],
                [w / 2 - 0.02, r + 0.03, -2.8 + k * 0.86],
                [w / 2 - 0.02, r + 0.03, -3.6 + k * 0.86],
                k % 2 ? "#b78f84" : "#c9b49e",
                24,
              );
          m.box(w + 0.04, 0.26, 0.42, pale, 0, (l + r) / 2 + 0.02, -0.05, { trim: 3 });
          // White panels where the old openings in the wall were closed.
          if (i % 2 && y - Q > 1.6) m.box(1, 1.5, 0.05, "#e8e0cc", 0, Q - y + 0.1, 0.02, { trim: 3 });
          if (i % 2 === 0) {
            m.box(0.42, 1.05, 0.42, "#dcc597", -w / 2, l + 0.1, -0.05, { trim: 3 });
            m.box(0.54, 0.14, 0.54, pale, -w / 2, l + 1.15, -0.05, { trim: 3 });
          }
          for (const h of near ? [0.45, 1.15] : [1.15]) m.beam([-w / 2, l + h, -0.05], [w / 2, r + h, -0.05], 0.045, iron);
          for (let k = 0; k < (near ? 12 : 3); k++) {
            const q = (k + 0.5) / (near ? 12 : 3);
            m.box(0.022, 0.86, 0.022, iron, (q - 0.5) * w, lerp(l, r, q) + 0.28, -0.05);
          }
          if (i % 6 === 4) harbourSights.parts.twinLamp(m, near, -w / 2, l + 1.29, -0.05);
        },
        undefined,
        { y, ry },
      );
      if (i % 6 === 4) W3D.streetLamp(X + x - (u * w) / 2, y + l + 4.6, Z + z - (v * w) / 2, { twin: [.94 * u, .04, .94 * v] });
      W3D.block(X + x, Z + z, w + 0.05, 0.3, ry, Q - 1, y + 1.2, false);
      // The footway leans with the road, like the flags drawn on it.
      // It is as deep as the ground behind the wall needs to come back up to the road.
      const [p, q] = turn(0, -2.35, ry);
      W3D.ramp(X + x + p, Z + z + q, w + 0.05, 4.7, ry, y + (l + r) / 2 + 0.03, (r - l) / w, 0);
      W3D.block(X + x + p, Z + z + q, w + 0.05, 4.6, ry, Q - 1, y + Math.min(l, r), false); // nobody walks in under it
    }
  }
  function build() {
    parapet(wallEast);
    // Steps from the coast road, between the two walls, down to the yard.
    {
      const [a, b] = wallTop,
        w = Math.hypot(b[0] - a[0], b[1] - a[1]),
        ry = Math.atan2(a[1] - b[1], b[0] - a[0]),
        x = (a[0] + b[0]) / 2,
        z = (a[1] + b[1]) / 2,
        top = road(x, z),
        n = Math.round((top - Q) / 0.18),
        run = 0.31 * n;
      flight(x, z, ry, w - 0.7, n, top + 0.02, (top + 0.02 - Q) / n, 0.31, "#c9b48e");
      place(
        X + x,
        Z + z,
        (m, near = true) => {
          quad(m, [-w / 2, 0, -4.7], [-w / 2, 0, 0.05], [w / 2, 0, 0.05], [w / 2, 0, -4.7], "#c0a79a", 24);
          for (const s of both) {
            m.beam([s * w * 0.46, 1, 0], [s * w * 0.46, 1 - (top - Q), run], 0.045, iron);
            for (let j = 0; j < (near ? 16 : 4); j++) {
              const t = j / (near ? 16 : 4);
              m.box(0.024, 1, 0.024, iron, s * w * 0.46, -(top - Q) * t, run * t);
            }
            // The low wall beside the steps falls with them.
            const u = s * (w / 2 - 0.1);
            for (const q of both) {
              const e = u + q * 0.15,
                p = [[e, -(top - Q), 0], [e, -(top - Q), run], [e, 0.1 - (top - Q), run], [e, 0.1, 0]];
              if (q < 0) p.reverse();
              quad(m, ...p, "#d6bd8c", 8);
            }
            quad(m, [u - 0.15, 0.1, 0], [u - 0.15, 0.1 - (top - Q), run], [u + 0.15, 0.1 - (top - Q), run], [u + 0.15, 0.1, 0], pale, 24);
          }
        },
        undefined,
        { y: top + 0.02, ry },
      );
      const [p, q] = turn(0, -2.35, ry);
      W3D.mass(X + x + p, Z + z + q, w, 4.7, ry, Q - 1, top + 0.02);
    }
    // Terrace to quay, and yard to terrace.
    flight(41.8, 9.9, 0, 3.2, 6, T, (T - Q) / 7, 0.33);
    flight(18, 5.2, -Math.PI / 2 + 0.05, 2.6, 6, T, (T - Q) / 7, 0.33);
    flight(86.5, 10.5, 0.03, 2.6, 6, T, (T - Q) / 7, 0.33);
    // Slipways: a concrete slope with timber skids, down into the water.
    for (const [n, s] of slips.entries()) {
      const top = [(s[0][0] + s[1][0]) / 2, (s[0][1] + s[1][1]) / 2],
        foot = [(s[2][0] + s[3][0]) / 2, (s[2][1] + s[3][1]) / 2],
        len = Math.hypot(foot[0] - top[0], foot[1] - top[1]),
        ry = Math.atan2(foot[0] - top[0], foot[1] - top[1]);
      const y = t => lerp(Q, -1.5, t),
        half = t =>
          lerp(Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]), Math.hypot(s[2][0] - s[3][0], s[2][1] - s[3][1]), t) / 2 + 0.5;
      place(
        X + top[0],
        Z + top[1],
        (m, near = true) => {
          const k = near ? 8 : 3;
          for (let i = 0; i < k; i++) {
            const a = i / k,
              b = (i + 1) / k;
            quad(
              m,
              [half(a), y(a) - Q, a * len],
              [-half(a), y(a) - Q, a * len],
              [-half(b), y(b) - Q, b * len],
              [half(b), y(b) - Q, b * len],
              y(b) < -0.2 ? "#7d7a5e" : i % 2 ? concrete : "#b9ad98",
              24,
            );
          }
          if (near)
            for (let i = 1; i < 14; i++) {
              const t = i / 16;
              m.box(1.9, 0.1, 0.16, "#6f543c", ((i % 2) - 0.5) * 0.2, y(t) - Q, t * len);
            }
        },
        undefined,
        { y: Q, ry },
      );
      for (let i = 0; i < 12; i++) {
        const t = (i + 0.5) / 12,
          [a, b] = turn(0, t * len, ry);
        W3D.plat(X + top[0] + a, Z + top[1] + b, 2 * half(t), len / 12 + 0.05, ry, y(t));
      }
    }
    // Lamps along the edge of the quay.
    for (const [x, z] of [
      [-19.6, 57.5], [-11.4, 48.6], [-2.6, 39.4], [3.6, 33.6], [16.6, 25.4], [26.6, 24.6], [36, 24], [45, 14.7], [55, 14.8],
      [66, 15.1], [78, 15.3], [105, 20.8], [117, 20.8], [128, 24.6], [139, 33.4], [149, 44], [163, 48.6], [178, 54],
    ]) {
      place(
        X + x,
        Z + z,
        m => lantern(m, true),
        m => lantern(m, false),
        { y: Q },
      );
      W3D.round(X + x, Z + z, 0.17, 3.5, Q);
      W3D.streetLamp(X + x, Q + 3.7, Z + z);
    }
    for (const [x, z, ry, c] of [
      [-13.6, 45.4, 0.75, "#c4392f"], [-10.6, 42.8, 0.75, "#e08a2e"], [-7.4, 39.9, 0.75, "#e2b93a"],
      [-17.8, 50.6, 1.1, "#c4392f"], [-21.6, 58, 1.2, "#4d6fa3"], [21, 22, 0], [27, 21.6, 0], [33, 21.2, 0], [48, 11.2, 0],
      [53, 11.2, 0], [61, 11.2, 0], [70, 11.3, 0], [112, 18.6, 0], [121, 20.4, -0.4], [133, 27, -0.6], [143, 37, -0.9],
    ])
      bench(x, z, ry, c);
    for (const [i, [x, z]] of [
      [-12.6, 43.2], [-9.4, 42.2], [-15.6, 47.6], [-18.6, 53], [108, 19.6], [125, 23], [137, 30.6], [147, 41.6], [58, 14.4],
      [74, 14.6],
    ].entries())
      planter(x, z, i);
    // Iron bollards between the setts and the paler strip at the water.
    for (let i = 0; i < 16; i++) {
      const t = i / 15,
        x = lerp(104, 150, t),
        z = lerp(17, 40, t ** 1.45);
      if (!inPoly(north, x, z) && !inPoly(east, x, z)) continue;
      place(
        X + x,
        Z + z,
        (m, near = true) => {
          m.cyl(0.13, 0.09, 0.86, near ? 8 : 5, iron);
          m.blob(0.11, 0.12, 0.11, iron, 0, 0.95, 0, { rough: 0 });
          m.cyl(0.13, 0.13, 0.07, near ? 8 : 5, iron, 0, 0.7);
        },
        undefined,
        { y: Q },
      );
      W3D.round(X + x, Z + z, 0.13, 1, Q);
    }
    // Boats laid up in the yard, on the pier and on the terrace.
    for (const [i, [x, z, ry, k]] of [
      [-2.6, 28, 0.55, 2], [-5.6, 31, 0.55, 1], [-0.4, 33.4, 0.5, 0], [-1.8, 11.6, 0.12, 1], [1.4, 11.8, -0.25, 0], [4.2, 11.2, -0.2, 0],
      [7.2, 14.6, 1.2, 1], [4.6, 17.2, 1.15, 1], [6.2, 21.4, 0.45, 1], [23.4, 13.4, 0.12, 2], [21.4, 18.6, 0.1, 3], [26.4, 15.4, 0.05, 1],
      [30.4, 14.6, 1.4, 0], [-9.8, 18.4, 0.3, 0], [85, 13.4, 1.5, 0], [104.4, 13.6, 1.2, 2], [155.4, 34.4, 0.35, 4], [172, 50.4, 1.18, 0],
    ].entries())
      ashore(x, z, ry, k, i);
    W3D.kit("luzzu", X + 8.8, Z + 10.4, { y: Q + 0.1, ry: 1.9, s: 1.1 });
    // Boats on the water, lying roughly with the breeze.
    let i = 0;
    const near = [
      [8, 38, 0.4, 0], [13.6, 29.6, 0.1, 1], [20.6, 28.4, 1.5, 1], [27, 28.6, 1.45, 0], [33.6, 28.2, 1.6, 2], [41, 20.4, 1.6, 1],
      [47.6, 19.4, 1.5, 0], [56, 19.4, 1.62, 2], [66, 21.4, 1.57, 4], [79, 20.6, 1.5, 0],
      [84, 24.4, 0.2, 1], [105, 28, 0.9, 2], [113, 25.6, 1.4, 1], [121, 28.4, 1.2, 0], [130, 33.4, 0.9, 3], [137, 40.4, 0.6, 1],
      [146, 49.6, 1.2, 2], [-1, 48, 0.7, 0], [-11.4, 55.4, 0.6, 1], [-16.4, 64.4, 0.35, 0], [-17.8, 74, 0.2, 1],
      [-10, 82.4, 1.2, 0], [4, 83.6, 1.3, 1], [18, 76, 1.1, 2], [33, 71.4, 1.5, 1], [47, 72.6, 1.8, 0], [60, 76, 1.9, 1],
      [74, 84.6, 2.1, 2], [90, 94, 2.1, 0],
    ];
    for (const [x, z, ry, k] of near) if (malta.distance(X + x, Z + z) < -1.5) moor(x, z, ry, k, i++);
    for (let k = 0; k < 90 && i < 72; k++) {
      const x = 2 + 190 * hash2(k, 91),
        z = 36 + 56 * hash2(k, 17) + x * 0.12;
      if (malta.distance(X + x, Z + z) > -9 || spots.some(([a, b]) => Math.hypot(a - x, b - z) < 8.5)) continue;
      spots.push([x, z]);
      if (hash2(k, 5) < 0.2) W3D.kit("luzzu", X + x, Z + z, { ry: 0.6 + hash2(k, 7), s: 1.21, solid: false, afloat: "x" });
      else moor(x, z, 0.5 + 1.1 * hash2(k, 7), [0, 1, 1, 2, 2, 3][Math.floor(hash2(k, 23) * 6)], i);
      i++;
    }
    for (let k = 0; k < 34; k++) {
      const x = 5 + 150 * hash2(k, 61),
        z = 32 + 48 * hash2(k, 63);
      if (malta.distance(X + x, Z + z) < -5)
        place(
          X + x,
          Z + z,
          m => m.blob(0.19, 0.25, 0.19, ["#f2efe6", "#e8743a", "#f2efe6", "#d8b23a", "#3b6ea0"][k % 5], 0, 0.05, 0, { rough: 0 }),
          null,
          { y: SEA_Y, afloat: "x" },
        );
    }
    // Tables on the terrace and at the edge of the promenade.
    for (let k = 0; k < 30; k++) {
      const x = [46.5, 49, 51.5, 54, 56.5, 59.4, 62, 64.6, 67.4, 70, 72.8, 75.4, 78][k % 13],
        z = 8.9 - (k > 12 ? 1.6 : 0) + (x > 58 ? 0.2 : 0);
      if (k > 25 || (x > 58 && k > 12)) continue;
      place(X + x, Z + z, m => table(m, 0, 0, k, ["#5b4636", "#3f5b6b", "#7b5a3c"][k % 3]), null, { y: T, ry: 0.1 * (k % 5) });
      W3D.round(X + x, Z + z, 0.55, 0.8, T);
      W3D.seats(X + x, Z + z, T + 0.49, 0.1 * (k % 5), [[-0.75, 0, Math.PI / 2], [0.75, 0, -Math.PI / 2]]);
    }
    for (const [x, z, r, col, h] of [
      [28.4, 5.6, 1.35], [31.4, 5.8, 1.35], [34.4, 6, 1.35], [35.2, 1.4, 1.35], [44, 7, 1.6], [47.6, 7.2, 1.6], [51.2, 7.4, 1.6], [54.8, 7.6, 1.6],
      [60.6, 5.4, 1.55, "#2f5f9e", 2.8], [64, 5.7, 1.55, "#2f5f9e", 2.8], [67.4, 6, 1.55, "#2f5f9e", 2.8], [61, 9, 1.2, "#f4f2ec", 2.2], [64.4, 9.1, 1.2, "#f4f2ec", 2.2],
      [71.4, 7.2, 1.5], [75, 7.6, 1.5], [78.6, 8, 1.5],
    ])
      place(X + x, Z + z, (m, near = true) => sail(m, near, 0, 0, r, col || "#eadfc4", h), undefined, { y: T, ry: -0.08 });
    for (const [x, z] of [[69.4, 9.2], [81.4, 9.2], [83.6, 9.3]]) place(X + x, Z + z, m => folded(m, 0, 0, 3.4, "#27477f"), undefined, { y: T });
    // The palm at the corner of San Giuliano and a clipped hedge of oleander.
    W3D.kit("palm_a", X + 34.4, Z - 1.4, { y: T, s: 1.1 });
    for (const [x, z] of [[44.6, 9], [57, 9.2], [35.4, 8.8]])
      planter(x, z, x, T);
    fisherman(104, 18.6);
    lane();
    shelter();
    for (const [x, z, n, ry] of [[-1.2, 15.2, 5, 0.4], [9.4, 17.6, 4, 1.2], [12.2, 9.6, 3, 0.2], [30.8, 18.4, 6, 0.1], [92.2, 9.6, 3, 0.3]]) blocks(x, z, n, ry);
    raft(35, 52, 0.35);
    kbiraWall();
    // Two notches in the bends of the southern footway, where a foot fell through.
    for (const [x, z] of [[47, 83.5], [51, 85.5]]) W3D.plat(X + x, Z + z, 1.5, 1.5, 0, 1.58);
    apron([12.5, 100], [34, 92.8], [36, 96.6], [17, 103.2], "#b9ad9a");
    apron([36, 92.4], [51, 92.6], [50.8, 97.6], [36, 96.6], "#b9ad9a");
    apron([-13, 104.6], [12.5, 100], [16.8, 105.6], [-5, 111.6], "#8d8a84");
    place(X + 29.4, Z + 97.2, m => {
      m.box(5.4, 0.16, 4, "#a5463d", 0, 2.7, 0, { trim: 3 });
      for (const a of both) for (const b of both) m.box(0.09, 2.7, 0.09, "#3a3532", a * 2.5, 0, b * 1.8);
    }, undefined, { ry: 0.12 });
    crane(101.6, -3, 0.5);
    // Trees: the walled garden beside the stone house, the corner under the round block, the east end.
    for (const [x, z, h] of [[149.6, 19.6, 5.4], [147.2, 7.4, 4.6], [28.6, 95.8, 4.2], [22, 97.4, 3.8], [206, 54, 6.2], [209.4, 50, 5.4]]) maltaCanopy.plant("broad", X + x, Z + z, h);
  }
  // The long boat shelter of white cloth on the point of the yard.
  function shelter() {
    const x = -4.4,
      z = 36.6,
      ry = -0.36;
    place(
      X + x,
      Z + z,
      (m, near = true) => {
        const n = near ? 8 : 5,
          L = 4,
          p = (i, q) => [q * L, 2.5 * Math.sin((i * Math.PI) / n) ** 0.7, -1.7 * Math.cos((i * Math.PI) / n)];
        for (let i = 0; i < n; i++) {
          quad(m, p(i, 1), p(i, -1), p(i + 1, -1), p(i + 1, 1), "#ecebe5", 24);
          quad(m, p(i, -1), p(i, 1), p(i + 1, 1), p(i + 1, -1), "#d5d3ca", 24);
        }
        for (const q of near ? [-1, -0.5, 0, 0.5, 1] : both) for (let i = 0; i < n; i++) m.beam(p(i, q * 1.005), p(i + 1, q * 1.005), 0.05, "#8d9294");
        for (const s of both) m.box(0.5, 0.45, 2.6, "#cdb68c", s * 2.4, 0, 0, { trim: 1 });
      },
      undefined,
      { y: Q, ry },
    );
    W3D.block(X + x, Z + z, 8.1, 3.2, ry, Q - 0.2, Q + 2.4);
  }
  // Limestone blocks waiting for the next boat, and a trailer beside them.
  function blocks(x, z, n, ry) {
    place(
      X + x,
      Z + z,
      m => {
        for (let i = 0; i < n; i++)
          m.box(0.56, 0.3, 0.32, i % 2 ? "#dcc9a0" : "#cbb487", (i % 3) * 0.6 - 0.6, Math.floor(i / 3) * 0.3, 0.12 * hash2(i, n), { trim: 1, ry: 0.3 * hash2(i, 5) });
        if (n < 4) return;
        for (const s of both) {
          m.beam([s * 0.6, 0.42, 1], [s * 0.6, 0.42, 3.4], 0.07, "#8f979b");
          m.beam([s * 0.6, 0.42, 3.4], [0, 0.42, 4.6], 0.07, "#8f979b");
          m.cyl(0.28, 0.28, 0.16, 10, "#1d2022", s * 0.86 - 0.08, 0.14, 1.6);
        }
        m.beam([-0.8, 0.36, 1.7], [0.8, 0.36, 1.7], 0.06, "#6a7276");
      },
      null,
      { y: Q, ry },
    );
    W3D.block(X + x, Z + z, 1.8, 0.5, ry, Q - 0.2, Q + 0.5, false);
  }
  // The work raft that lay in the middle of the bay in December 2026.
  function raft(x, z, ry) {
    place(
      X + x,
      Z + z,
      (m, near = true) => {
        m.box(8, 0.8, 4.6, "#6f6a5d", 0, -0.3, 0, { trim: 3 });
        m.box(8.1, 0.1, 4.7, "#a8865c", 0, 0.5, 0, { trim: 2 });
        for (const s of both) rail(m, near, -4, 4, 0.6, s * 2.25, 1, "#d0a93a");
        m.box(1.4, 1.2, 1.2, "#d9dad4", -2.6, 0.6, 0.6, { trim: 3 });
        m.box(0.9, 0.7, 0.7, "#c8762f", 0.8, 0.6, -0.8, { trim: 3 });
      },
      undefined,
      { y: SEA_Y, ry, afloat: "x" },
    );
  }
  // Paving laid on the ground between four corners.
  function apron(a, b, c, d, col) {
    const n = 8,
      k = 4,
      at = (u, v) => [0, 1].map(e => lerp(lerp(a[e], b[e], u), lerp(d[e], c[e], u), v)),
      p = (u, v) => {
        const [x, z] = at(u, v);
        return [x - a[0], groundH(X + x, Z + z) + 0.05, z - a[1]];
      };
    place(
      X + a[0],
      Z + a[1],
      m => {
        for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) quad(m, p(i / n, (j + 1) / k), p((i + 1) / n, (j + 1) / k), p((i + 1) / n, j / k), p(i / n, j / k), col, 24);
      },
      undefined,
      { y: 0 },
    );
    W3D.skin([a, b, c, d].map(([x, z]) => [X + x, Z + z]), 0.05);
  }
  // Triq il-Kbira runs above the coast road on a stone wall with small shops in it.
  function kbiraWall() {
    for (let i = bank.length - 1; i > 0; i--) {
      const a = bank[i],
        b = bank[i - 1],
        len = Math.hypot(b[0] - a[0], b[1] - a[1]),
        n = Math.round(len / 3.4),
        ry = Math.atan2(a[1] - b[1], b[0] - a[0]);
      for (let k = 0; k < n; k++) {
        const at = t => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)],
          [x, z] = at((k + 0.5) / n),
          high = t => Math.max(2.9, groundH(X + at(t)[0], Z + at(t)[1] + 4) + 0.06),
          l = high(k / n),
          r = high((k + 1) / n),
          w = len / n,
          foot = groundH(X + x, Z + z - 1.5),
          shop = Math.min(l, r) - foot > 2.6;
        place(
          X + x,
          Z + z,
          (m, near = true) => {
            quad(m, [-w / 2, foot - 1, 0], [w / 2, foot - 1, 0], [w / 2, r + 0.1, 0], [-w / 2, l + 0.1, 0], "#cdb283", 8);
            quad(m, [-w / 2, l + 0.1, -3], [-w / 2, l + 0.1, 0.1], [w / 2, r + 0.1, 0.1], [w / 2, r + 0.1, -3], "#b9ad98", 24);
            quad(m, [-w / 2, l - 0.1, 0.12], [w / 2, r - 0.1, 0.12], [w / 2, r + 0.16, 0.12], [-w / 2, l + 0.16, 0.12], pale, 24);
            quad(m, [-w / 2, l + 0.16, -0.24], [-w / 2, l + 0.16, 0.12], [w / 2, r + 0.16, 0.12], [w / 2, r + 0.16, -0.24], pale, 24);
            for (const h of [0.55, 1.1]) m.beam([-w / 2, l + h, -0.05], [w / 2, r + h, -0.05], 0.045, iron);
            for (let q = 0; q < (near ? 14 : 3); q++) {
              const t = q / (near ? 14 : 3);
              m.box(0.024, 1, 0.024, iron, (t - 0.5) * w, lerp(l, r, t) + 0.12, -0.05);
            }
            if (!shop) return;
            m.box(w * 0.72, 2.1, 0.08, glass, 0, foot, 0.05, { glow: 2 });
            m.box(w * 0.84, 0.42, 0.16, ["#d8b23a", "#c23a2e", "#2f6f9e"][k % 3], 0, foot + 2.12, 0.08, { trim: 3 });
          },
          undefined,
          { y: 0, ry },
        );
        W3D.block(X + x, Z + z, w + 0.05, 0.4, ry, foot - 1, Math.max(l, r) + 1.2, false);
        // The strip behind the wall, over the step in the ground.
        const [p, q] = turn(0, -1.7, ry);
        W3D.ramp(X + x + p, Z + z + q, w + 0.05, 3.2, ry, (l + r) / 2 + 0.1, (r - l) / w, 0);
        W3D.block(X + x + p, Z + z + q, w + 0.05, 3, ry, foot - 1, Math.min(l, r) - 0.1, false);
      }
    }
  }
  // A tower crane over the northern row, as in the photograph of December 2026.
  function crane(x, z, ry) {
    place(
      X + x,
      Z + z,
      (m, near = true) => {
        const red = "#b8402f",
          pole = (a, b) => m.beam(a, b, 0.13, red),
          H = 45;
        for (const a of both) for (const b of both) pole([a * 0.7, 0, b * 0.7], [a * 0.7, H, b * 0.7]);
        for (let y = 0; y < H; y += near ? 2.25 : 4.5)
          for (const s of both) {
            const q = near ? 2.25 : 4.5;
            m.beam([-0.7, y, s * 0.7], [0.7, y + q, s * 0.7], 0.07, red);
            m.beam([s * 0.7, y, 0.7], [s * 0.7, y + q, -0.7], 0.07, red);
          }
        for (const s of both) pole([-10, H, s * 0.6], [33, H, s * 0.6]);
        pole([0, H + 1.2, 0], [33, H + 1.2, 0]);
        pole([0, H, 0], [0, H + 5, 0]);
        for (const u of [-9, 22]) m.beam([0, H + 5, 0], [u, H + 0.6, 0], 0.06, "#6d7174");
        for (let u = 0; u < 33; u += near ? 1.5 : 3)
          for (const s of both) m.beam([u, H, s * 0.6], [u + (near ? 0.75 : 1.5), H + 1.2, 0], 0.06, red);
        m.box(3, 2.2, 1.6, "#8b8f90", -8.6, H - 2.2, 0, { trim: 3 });
        m.box(1.4, 1.8, 1.4, "#e9e6dc", 1.4, H - 1.9, 1, { glow: 2 });
        m.beam([20, H, 0], [20, H - 9, 0], 0.05, "#4a4e50");
      },
      undefined,
      { y: groundH(X + x, Z + z), ry },
    );
  }
  const spots = [];
  // The man and the cat waiting for his catch, in bronze on the quay.
  function fisherman(x, z) {
    place(
      X + x,
      Z + z,
      (m, near = true) => {
        const b = "#5a4a36",
          d = "#46392a";
        m.box(1.5, 0.42, 0.8, "#cbb58c", 0, 0, 0, { trim: 1 });
        m.blob(0.24, 0.36, 0.19, b, 0, 0.86, 0);
        m.blob(0.14, 0.17, 0.15, b, 0, 1.36, 0.04, { rough: 0 });
        m.cyl(0.2, 0.13, 0.09, near ? 10 : 6, d, 0, 1.46, 0.02);
        for (const s of both) {
          m.beam([s * 0.13, 0.62, 0.05], [s * 0.17, 0.6, 0.48], 0.1, d);
          m.beam([s * 0.17, 0.6, 0.48], [s * 0.17, 0.1, 0.54], 0.085, d);
          m.beam([s * 0.24, 1.08, 0.03], [s * 0.27, 0.84, 0.27], 0.075, b);
          m.beam([s * 0.27, 0.84, 0.27], [s * 0.06, 0.84, 0.44], 0.065, b);
        }
        m.beam([0.06, 0.84, 0.44], [-0.5, 1.7, 1.9], 0.022, d);
        m.blob(0.1, 0.12, 0.17, d, 0.56, 0.54, 0.12);
        m.blob(0.075, 0.075, 0.075, d, 0.56, 0.7, 0.27, { rough: 0 });
        for (const s of both) m.beam([0.56 + s * 0.04, 0.74, 0.26], [0.56 + s * 0.05, 0.83, 0.26], 0.022, d);
        m.beam([0.56, 0.5, -0.03], [0.66, 0.68, -0.2], 0.025, d);
      },
      undefined,
      { y: Q, ry: 0.2 },
    );
    W3D.block(X + x, Z + z, 1.5, 0.8, 0.2, Q - 0.2, Q + 1.4, false);
  }
  // Red bands beside the stone setts of the lane behind the café.
  function lane() {
    for (let i = 0; i < 14; i++) {
      const t = (i + 0.5) / 14,
        x = lerp(-5, 18, t),
        z = x < 17 ? lerp(-7.2, -7.6, (x + 7) / 24) : lerp(-7.6, -7, (x - 17) / 17.5),
        ry = 0,
        g = (u, v) => {
          const [a, b] = turn(u, v, ry);
          return groundH(X + x + a, Z + z + b);
        },
        y = g(0, 0);
      place(
        X + x,
        Z + z,
        m => {
          for (const s of both)
            quad(
              m,
              [-0.84, g(-0.84, s * 1.25 + 0.42) - y + 0.035, s * 1.25 + 0.42],
              [0.84, g(0.84, s * 1.25 + 0.42) - y + 0.035, s * 1.25 + 0.42],
              [0.84, g(0.84, s * 1.25 - 0.42) - y + 0.035, s * 1.25 - 0.42],
              [-0.84, g(-0.84, s * 1.25 - 0.42) - y + 0.035, s * 1.25 - 0.42],
              i % 2 ? "#a4675b" : "#9b5f54",
              24,
            );
        },
        null,
        { y, ry },
      );
    }
  }
  // Paving lies above the terrain here, so arrivals look for it.
  const here = (x, z) => x > X - 45 && x < X + 210 && z > Z - 14 && z < Z + 165;
  return { here, bed, dry, level, prepare, lots, draw, build, parts: { quad, area, slab, letters } };
})();
