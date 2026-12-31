// Lettering, painted once into one shared picture.
"use strict";

// ---------- signs: all lettering is painted once into one shared picture ----------
const ATLAS = (() => {
  const c = document.createElement("canvas");
  c.width = 2048;
  c.height = 2560;
  return { c, y: 0, rows: [], g: c.getContext("2d"), tex: null };
})();
function paintSign(w, h, draw, glow = 0) {
  const A = ATLAS;
  let q = A.rows.find(q => h <= q.h && h > q.h * 0.7 && q.x + w <= 2048); // signs of about the same height share a row
  // When no new row fits, use spare width beside taller signs before
  // wrapping to the top of the sheet and overwriting earlier artwork.
  if (!q && A.y + h > A.c.height) q = A.rows.find(row => h <= row.h && row.x + w <= A.c.width);
  if (!q) {
    if (A.y + h > A.c.height) {
      console.warn("world: sign sheet is full");
      A.y = 0;
    }
    A.rows.push((q = { x: 0, y: A.y, h }));
    A.y += h + 4;
  }
  const { x, y } = q,
    g = A.g;
  q.x += w + 4;
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.translate(x, y);
  draw(g, w, h);
  g.restore();
  return { u0: (x + 1) / 2048, v1: 1 - (y + 1) / A.c.height, u1: (x + w - 1) / 2048, v0: 1 - (y + h - 1) / A.c.height, glow };
}
function sign(
  text,
  {
    w = 256,
    h = 72,
    bg = "#20304c",
    fg = "#fff",
    size,
    glow = 0,
    vertical = false,
    border = null,
    sub = null,
    font = "'Dela Gothic One', 'Hiragino Sans', sans-serif",
  } = {},
) {
  return paintSign(
    w,
    h,
    g => {
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      if (border) {
        g.strokeStyle = border;
        g.lineWidth = Math.min(w, h) * 0.07;
        g.strokeRect(g.lineWidth, g.lineWidth, w - 2 * g.lineWidth, h - 2 * g.lineWidth);
      }
      g.fillStyle = fg;
      g.textAlign = "center";
      g.textBaseline = "middle";
      const s = [...text];
      if (vertical) {
        const k = Math.min(w * 0.74, (h * 0.92) / s.length);
        g.font = `${k}px ${font}`;
        s.forEach((c, i) => g.fillText(c, w / 2, h / 2 + (i - (s.length - 1) / 2) * k * 1.04));
        return;
      }
      let k = size || h * (sub ? 0.42 : 0.6);
      g.font = `${k}px ${font}`;
      const m = g.measureText(text).width;
      if (m > w * 0.88) {
        k *= (w * 0.88) / m;
        g.font = `${k}px ${font}`;
      }
      g.fillText(text, w / 2, h * (sub ? 0.38 : 0.53));
      if (sub) {
        let q = h * 0.2;
        g.font = `700 ${q}px 'Zen Kaku Gothic New', sans-serif`;
        const n = g.measureText(sub).width;
        if (n > w * 0.88) g.font = `700 ${(q * w * 0.88) / n}px 'Zen Kaku Gothic New', sans-serif`;
        g.fillText(sub, w / 2, h * 0.76);
      }
    },
    glow,
  );
}
