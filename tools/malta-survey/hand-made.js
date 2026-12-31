// Lists every footprint that hand-made code of the game marks, changes, draws or leaves out. The survey must not
// touch these. The result is hand-made.json in the cache folder.
//
// How to run it, because only the running game knows the answer:
// 1. Copy the three files in the folder `fitted` of the cache over those in public/world/malta. The game then
//    shows the map before the survey, where every footprint still has its first number.
// 2. Open the game at /#valletta in Chrome and wait until it has started.
// 3. Paste this whole file into the browser console. After a few seconds the browser saves hand-made.json.
// 4. Move hand-made.json to the cache folder and put the three map files back.
(async () => {
  // What every footprint has, and what the game itself stores there to save time. Any other field is a mark.
  const PLAIN = new Set(['id', 'pts', 'type', 'val', 'x0', 'z0', 'x1', 'z1',
    'fronts', 'shops', 'deck', 'crest', 'wall', 'alone', 'country'])
  const TILE = 1024, ROAD = 100
  const COLUMNS = [9, 54], ROWS = [-1, 41]        // the tiles of the archipelago
  const MOVED = .05                               // metres; the file has whole decimetres
  const scratch = new Builder()

  async function readIslands() {
    const bytes = await maltaFile('islands')
    if (new Uint8Array(bytes)[0] !== 31) return new DataView(bytes)      // the server has unpacked it already
    const unpacked = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
    return new DataView(await new Response(unpacked).arrayBuffer())
  }

  // The points of every building as the map file has them, by the byte offset of the record. See files.py.
  function mappedPoints(data) {
    const found = new Map()
    let at = 4 + data.getUint16(0, true)*data.getUint16(2, true)
    let coastTiles = data.getUint16(at, true)
    at += 2
    while (at < data.byteLength) {
      const x = Math.abs(data.getInt16(at, true))*TILE, z = data.getInt16(at + 2, true)*TILE
      const end = at + 8 + data.getUint32(at + 4, true)
      at = coastTiles-- > 0 ? end : at + 8
      while (at < end) {
        const id = at, count = data.getUint16(at + 3, true), points = []
        at += 5
        for (let k = 0, u = 0, v = 0; k < count; k++, at += 4) {
          u = u + data.getInt16(at, true) << 16 >> 16
          v = v + data.getInt16(at + 2, true) << 16 >> 16
          points.push([x + u/10, z + v/10])
        }
        if (data.getUint8(id) < ROAD) found.set(id, points)
      }
    }
    return found
  }

  const isMarked = f => Object.keys(f).some(field => !PLAIN.has(field) && f[field])

  const isMoved = (f, points) => !!points && (points.length !== f.pts.length
    || points.some(([x, z], k) => Math.hypot(x - f.pts[k][0], z - f.pts[k][1]) > MOVED))

  function isDrawnByHand(f, base, top) {
    scratch.reset(f.pts[0][0], f.pts[0][1])
    scratch.at(f.pts[0][0], base, f.pts[0][1], 0)
    try {
      return paceville.draw(f, scratch, false, base, top) || maltaLandmarks(f, scratch, false, base, top)
    } catch {
      return true                                 // only code for this one building can fail on it
    }
  }

  function row(f, points) {
    const { base, top } = malta.levels(f, f.pts.map(([x, z]) => malta.height(x, z)))
    const special = isMarked(f) || isMoved(f, points) || isDrawnByHand(f, base, top)
    return [f.id, special ? 1 : 0, +f.val.toFixed(1)]
  }

  gl.lost = true                                  // the game stops drawing meanwhile
  const mapped = mappedPoints(await readIslands()), footprints = []
  for (let column = COLUMNS[0]; column < COLUMNS[1]; column++) {
    for (let line = ROWS[0]; line < ROWS[1]; line++) {
      for (const f of malta.square(column, line).features) {
        if (f.type < ROAD && f.id >= 0) footprints.push(row(f, mapped.get(f.id)))
      }
    }
    await new Promise(done => setTimeout(done))   // the page stays usable
  }
  gl.lost = false
  const guide = maltaGuide.map(place => [place.id, place.x, place.z, place.tx, place.tz])
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([JSON.stringify({ footprints, guide })]))
  link.download = 'hand-made.json'
  link.click()
  console.log(footprints.length, 'footprints,', footprints.filter(([, special]) => special).length, 'made by hand')
})()
