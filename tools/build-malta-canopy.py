"""Infer likely roadside crowns from the same surface tiles as the height overlay."""
from collections import defaultdict
import gzip
import math
from pathlib import Path
import runpy
import struct
import sys

import numpy as np
import rasterio
from rasterio.features import rasterize
from scipy.ndimage import grey_opening, maximum_filter, minimum_filter, uniform_filter
from shapely import STRtree, box

survey = runpy.run_path(str(Path(__file__).with_name('build-malta-heights.py')))
data = list(survey['records']())
index = STRtree([p for _, _, _, p in data])
tiles = defaultdict(bytearray)


def extract(src):
    grid = survey['frame'](src)
    heights = src.read(1).astype('f4')
    bounds = box(*(grid * (0, 0)), *(grid * (src.width, src.height))).buffer(42)
    items = [data[i] for i in index.query(bounds)]
    footprints = [(p, 1) for _, kind, _, p in items if kind < 100]
    streets = [(p, 1) for _, kind, _, p in items if kind == 100]
    if not (footprints and streets):
        return
    built = rasterize(footprints, heights.shape, transform=grid, all_touched=True)
    road = rasterize(streets, heights.shape, transform=grid)
    # Mask mapped roofs, roads and water. Use a smooth local surface below
    # the crown so ordinary hillsides do not turn into rows of trees.
    terrain = grey_opening(heights, size=13)
    rise = heights - terrain
    valid = (maximum_filter(built, 3) == 0) & (maximum_filter(road, 3) == 0)
    valid &= (maximum_filter(road, 41) != 0) & (minimum_filter(heights, 5) > 0)
    valid &= (rise >= 3.5) & (rise <= 20) & (heights < 254)
    # Filter flat rooftops and single-pixel poles. Use deterministic tie breaks.
    valid &= (uniform_filter((rise > 2).astype('f4'), 3) > .33)
    valid &= (maximum_filter(heights, 3)-minimum_filter(heights, 3) >= 2)
    score = np.where(valid, rise + .45*np.random.default_rng(314).random(heights.shape), 0)
    rows, cols = np.where(valid & (maximum_filter(score, 5) == score))
    for r, c in zip(rows, cols):
        x, z = grid * (c+.5, r+.5)
        i, j = math.floor(x/1024), math.floor(z/1024)
        h = min(12, max(3, round(.79*rise[r, c])))
        tiles[i, j].extend(struct.pack('<hhB', round(10*(x-1024*i)), round(10*(z-1024*j)), h))


for e, n in survey['coverage'](data):
    with rasterio.open(Path(sys.argv[1]) / f'{e}-{n}.tif') as tile:
        extract(tile)
output = bytearray()
for (i, j), tile in sorted(tiles.items()):
    output.extend(struct.pack('<hhI', i, j, len(tile)))
    output.extend(tile)
path = survey['root'] / 'canopy.bin.gz'
path.write_bytes(gzip.compress(output, mtime=0))
print(sum(len(t)//5 for t in tiles.values()), 'candidate crowns,', path.stat().st_size, 'bytes')
