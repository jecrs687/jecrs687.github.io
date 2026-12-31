// The shops and restaurants of Spinola Bay and Portomaso in the houses that are built by hand (spinola.js, portomaso.js).
// Names and places come from OpenStreetMap, December 2026; colours, widths and furniture are ours. Places inside a mall,
// or with no wall of ours near them, are left out: docs/ST-JULIANS-BAYS.md and docs/PORTOMASO.md list them.
"use strict";
const stJuliansShopfronts = (() => {
  // Name, middle of the wall, direction it faces, height of the pavement, width, board, letters, awning.
  // An empty awning is none; `board: true` puts the name on a front that is there already; `out` hangs it before the pillars.
  const west = [0.92, 0.4],
    lane = [0.99, 0.11];
  const fronts = [
    // The coast road, from north to south.
    ["PEPPINO'S", 40669.5, 20021.3, west, 4.15, 6.6, "#5a1f22", "#f1e2bd", "", { board: true, lift: 0.45 }],
    ["VERO GELATO", 40666.4, 20028, west, 3.75, 5, "#f2efe6", "#b0405f", "#e8a9b8"],
    ["MED ASSIST", 40663.5, 20034.9, west, 3.42, 4, "#f4f6f5", "#2c7d8c", ""],
    ["BIANCO'S", 40657.7, 20046.5, west, 3.35, 8, "#f3efe4", "#2b2a28", "#e9e4d6"],
    ["McDONALD'S", 40648.7, 20067.35, west, 2.95, 7.6, "#27382e", "#f3c23c", ""],
    // The streets behind the café block.
    ["KUYA", 40713.1, 19960.4, [-0.85, -0.52], 10.2, 5.2, "#1c1b1d", "#e6533c", "", { size: 0.44 }],
    ["MADOKA", 40716.2, 19955.4, [-0.85, -0.52], 10.2, 4.6, "#e9e2d3", "#4a2f24", ""],
    ["ZEN SUSHI", 40721.2, 19953.3, [0.24, -0.97], 10.3, 5, "#7a1f24", "#f5ecdc", ""],
    ["DICK'S BAR", 40725.5, 19958, [0.94, -0.35], 10.1, 6.4, "#20392f", "#e9d9a6", ""],
    ["BRASSERIE RODIN", 40735.5, 19968, [0.62, -0.78], 9.75, 5.6, "#22304a", "#e8d9b4", "#22304a"],
    ["LEYLA", 40749.3, 19970.75, [0.06, -1], 9.1, 7, "#f0e7d6", "#a5683a", "#c98f5f"],
    ["ONE LAUNDRY", 40761.6, 19966.05, [0.31, -0.95], 8.85, 5.4, "#2f6fa3", "#ffffff", ""],
    // The lane with the steps.
    ["JUULS", 40737.85, 19974.4, [1, 0.04], 7.3, 4.2, "#171719", "#f0c65a", ""],
    ["THE GIN ROOM", 40744.45, 19976, [-0.99, -0.11], 7.15, 4.6, "#1f3b38", "#e4d7a8", ""],
    ["LORENZO'S", 40743.8, 19981.8, [-0.99, -0.11], 6.05, 4.8, "#6d2329", "#f3e6c8", ""],
    // The water front.
    ["UNIQATO", 40843.1, 20017.6, [-0.5, 0.86], 0.95, 6, "#e8dcc3", "#3f3329", "#d9c39a"],
    ["TWO BUOYS", 40859.65, 20036.9, [-1, -0.05], 0.95, 5.4, "#f3f1ea", "#2b6f9a", "#3f86ad"],
    // South of the bay.
    ["BLIND STAG", 40769, 20110.4, [0.42, -0.91], 1.85, 3, "#1a1a1c", "#d9d2c0", ""],
    ["ROSE HOSTEL", 40705.4, 20117.2, [-0.06, -1], 4.25, 0, "#efe6e0", "#a83c55", "", { board: true, lift: 0.1, wide: 4 }],
    ["GEORGIA", 40734.8, 20137.6, [0.87, -0.49], 11.8, 5.6, "#7d1d24", "#f4ead2", ""],
    // Portomaso: Church Street, the square below the arch, the quays and Vjal Portomaso.
    ["EUROSPAR", 40824.95, 19769, [-0.952, -0.307], 11.65, 8.4, "#f4f4f0", "#c8322b", "", { size: 0.5 }],
    ["BUFFALO BILL", 40872.35, 19868.85, [0.745, -0.667], 3, 5, "#5b2a1c", "#f2d9a0", ""],
    ["MARINA TERRACE", 40872.35, 19855.15, [0.745, 0.667], 3, 5, "#e9e3d4", "#27506b", ""],
    ["SHARMA", 40885.6, 19888, [0.7, -0.71], 1.45, 6.4, "#74261f", "#f0c873", "", { lift: -0.35, out: 1.15 }],
    ["BLUE ELEPHANT", 40904.4, 19822.3, [0.65, 0.76], 1.45, 8, "#1f3560", "#e4c877", "", { lift: -0.35, out: 1.15 }],
    ["BAVARIA YACHTS", 40915.4, 19812.9, [0.65, 0.76], 1.45, 6.4, "#f2f3f3", "#1d3e74", "", { lift: -0.35, out: 1.15 }],
    ["DIAMONDS INTERNATIONAL", 40827, 19883.8, [1, 0.01], 15.8, 6, "#1b1b1f", "#d9bd7a", ""],
  ];
  const glass = "#33454c",
    metal = "#3a3632";
  function draw(m, near, [name, , , , , w, colour, ink, cloth, { board = false, lift = 0, wide = w, size = 0.4, out = 0 } = {}]) {
    const { letters, quad } = spinola.parts,
      W = wide || w,
      top = 2.72 + lift,
      k = Math.min(size, (W - 0.5) / (name.length * 1.12));
    if (!board) {
      // A dark room behind panes, a door in the middle, a low sill.
      const n = Math.max(3, Math.round(w / 1.35)),
        pane = (w - 0.3) / n,
        door = n >> 1;
      m.box(w, top + 0.7, 0.16, metal, 0, -0.7, 0.06);
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5) * pane - (w - 0.3) / 2,
          y = i === door ? 0.04 : 0.42;
        m.pane(pane - 0.09, top - y - 0.08, glass, x, y, 0.15, { trim: 5 });
        if (!near) continue;
        m.box(0.07, top, 0.1, metal, x - pane / 2, 0, 0.17);
        if (i === door) m.box(0.04, 0.7, 0.06, "#cbb98f", x + pane * 0.34, 0.85, 0.2);
        else m.box(pane - 0.04, 0.08, 0.2, "#c9b892", x, 0.36, 0.2, { trim: 3 });
      }
    }
    m.box(W + 0.1, 0.62, 0.16, colour, 0, top, 0.16 + out, { trim: 3 });
    m.box(W + 0.2, 0.07, 0.26, pale, 0, top + 0.62, 0.17 + out, { trim: 3 });
    letters(m, name, 0, top + (0.62 - k) / 2, 0.27 + out, k, ink, NIGHT);
    if (cloth) {
      const h = W / 2 - 0.1,
        a = [-h, top - 0.04, 0.2],
        b = [h, top - 0.04, 0.2],
        c = [h, top - 0.5, 1.5],
        d = [-h, top - 0.5, 1.5];
      quad(m, d, c, b, a, cloth, 24);
      quad(m, a, b, c, d, cloth, 24);
      m.box(2 * h, 0.2, 0.03, cloth, 0, top - 0.69, 1.5, { trim: 3 });
    }
  }
  const pale = "#d8cdb4";
  function build() {
    for (const f of fronts) {
      const [, x, z, [nx, nz], y] = f;
      W3D.put(x, z, (m, near) => draw(m, near, f), m => draw(m, false, f), { ry: Math.atan2(nx, nz), y });
      W3D.lamp(x + 1.3 * nx, y + 2.5, z + 1.3 * nz, 7, "#ffcf94", 0.55);
    }
  }
  return { build };
})();
