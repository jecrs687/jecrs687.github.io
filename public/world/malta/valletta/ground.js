// The measured ground of two places. South-west Valletta, from City Gate to Upper Barrakka: the ditch, the bastions and
// the streets on them. And Portomaso, from Church Street to the marina. A height every 2 m, one for each point of the
// game's own grid, so that walls stay upright. valletta_ground.py and portomaso_ground.py in tools/malta-survey write them.
"use strict";
function measuredGround() {
  const CELL = 2,
    EDGE = 26; // metres over which it passes into the coarse heights around it
  let west = 0,
    north = 0,
    columns = 0,
    rows = 0,
    heights = null;
  function load(data) {
    if (!data) return;
    [west, north, columns, rows] = [0, 2, 4, 6].map(at => data.getInt16(at, true));
    const count = columns * rows,
      table = new Int16Array(count);
    for (let k = 0, h = 0; k < count; k++)
      table[k] = h += data.getUint8(8 + k) | (data.getInt8(8 + count + k) << 8);
    heights = table;
  }
  // The measured height, or null outside of the file.
  function at(x, z) {
    const u = x / CELL - west,
      v = z / CELL - north;
    if (!heights || u < 0 || v < 0 || u >= columns - 1 || v >= rows - 1) return null;
    const i = Math.floor(u),
      j = Math.floor(v),
      k = j * columns + i;
    return (
      lerp(lerp(heights[k], heights[k + 1], u - i), lerp(heights[k + columns], heights[k + columns + 1], u - i), v - j) / 10
    );
  }
  function level(x, z, h) {
    const y = at(x, z);
    if (y === null) return h;
    const u = x / CELL - west,
      v = z / CELL - north;
    return lerp(h, y, smooth(0, EDGE / CELL, Math.min(u, v, columns - 1 - u, rows - 1 - v)));
  }
  return { load, at, level };
}
const vallettaGround = measuredGround(),
  portomasoGround = measuredGround();
