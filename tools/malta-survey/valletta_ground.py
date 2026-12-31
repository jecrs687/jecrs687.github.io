"""Writes the measured ground of south-west Valletta: City Gate, the ditch, the bastions and Upper Barrakka.

The heights of the whole country have a point every 16 m, too few for a ditch with upright walls, and near places
built by hand they are the old estimate. This file has a point every 2 m, exactly where the game's own grid has one.

    /tmp/malta-tools/bin/python tools/malta-survey/valletta_ground.py --cache ~/.cache/malta-survey

The file starts with four signed 16-bit numbers: west and north edge in game metres divided by STEP, columns and rows.
Then come the heights in tenths of a metre, row by row: each is the step from the one before it, first all low bytes,
then all high bytes.

The survey of the ground leaves bridges out. The road bridge of Triq Girolamo Cassar comes from the surface heights
instead, as solid ground: public/world/malta/valletta/walls.js draws its sides.
"""
import argparse
import pathlib
import struct

import numpy as np
import rasterio
from rasterio.warp import transform
from scipy import ndimage, spatial

import download
import files

STEP = 2                                # metres, STEP in public/world/engine/terrain.js
WEST, EAST = 42140, 42784               # game metres
NORTH, SOUTH = 22200, 22890
SURVEY = 455000, 456900, 3972200, 3973500       # the same place in UTM zone 33: west, east, south, north
BRIDGE = [(42431.8, 22882.8), (42487.2, 22870.1), (42513.8, 22863.4), (42523.2, 22859.7), (42531.6, 22854.9),
          (42541.9, 22845.3), (42550.9, 22826.9), (42559.8, 22783.4), (42564.8, 22760.4), (42569.6, 22739.2)]
BRIDGE_WIDTH = 15.                      # metres, with both pavements
# Sunken yards beside a street that the game leaves out: outline and height of the ground around them.
YARDS = [([(42281.5, 22620.5), (42289, 22622), (42289, 22634), (42279, 22640), (42275.5, 22634)], 45.2),
         ([(42362, 22563), (42338, 22563), (42338, 22579), (42348, 22584.5), (42359, 22578)], 54.4),
         ([(42508, 22721), (42525, 22727), (42523, 22740.5), (42507, 22740.5)], 54.6),
         # The light shaft of the car park, 18 m deep: malta/valletta/floriana.js puts a wall and a grille around it.
         ([(42289, 22817), (42304, 22816.5), (42307, 22824), (42306.5, 22831), (42303, 22837), (42296, 22835.5)], 41.4)]
OUT = pathlib.Path(__file__).parents[2]/'public/world/malta/valletta-ground.bin.gz'


def survey(cache, layer, place='valletta', area=SURVEY):
    """A layer of the laser survey, one height every metre. Its heights are whole metres."""
    path = cache/f'{place}_{layer}.tif'
    west, east, south, north = area
    if not path.exists():
        cache.mkdir(parents=True, exist_ok=True)
        download.fetch(f'{download.SERVICE}/{layer}/ows?SERVICE=WCS&VERSION=2.0.1&REQUEST=GetCoverage'
                       f'&COVERAGEID={layer}&SUBSET=E({west},{east})&SUBSET=N({south},{north})'
                       f'&SCALEFACTOR={download.SCALES[layer]}&FORMAT=image/tiff', path)
    return rasterio.open(path)


def game_grid(raster, step, edges=(WEST, EAST, NORTH, SOUTH)):
    """The survey at the points of a grid in game metres."""
    west, east, north, south = edges
    x, z = np.meshgrid(np.arange(west, east+.1, step), np.arange(north, south+.1, step))
    longitude, latitude = files.degrees(x, z)
    east, north = transform('EPSG:4326', raster.crs, longitude.ravel(), latitude.ravel())
    column, row = ~raster.transform*(np.array(east), np.array(north))
    heights = raster.read(1).astype(float)
    row = np.clip(row.astype(int), 0, raster.height-1)
    column = np.clip(column.astype(int), 0, raster.width-1)
    return heights[row, column].reshape(x.shape)


def with_bridge(ground, surface):
    """The ground with the road bridge as a bank under it. The middle of the road is measured, cars do not count."""
    along = [np.linspace(a, b, max(2, int(np.hypot(b[0]-a[0], b[1]-a[1]))), endpoint=False)
             for a, b in zip(BRIDGE, BRIDGE[1:])]
    middle = np.concatenate(along)
    column, row = (middle[:, 0]-WEST).astype(int), (middle[:, 1]-NORTH).astype(int)
    inside = (row >= 2) & (row < ground.shape[0]-2)
    middle, column, row = middle[inside], column[inside], row[inside]
    deck = np.array([np.percentile(surface[r-2:r+3, c-2:c+3], 40) for r, c in zip(row, column)])
    deck = ndimage.gaussian_filter1d(ndimage.median_filter(deck, 21, mode='nearest'), 8, mode='nearest')
    z, x = np.mgrid[0:ground.shape[0], 0:ground.shape[1]]
    far, nearest = spatial.cKDTree(middle).query(np.stack([x.ravel()+WEST, z.ravel()+NORTH], axis=1))
    far, height = far.reshape(ground.shape), deck[nearest].reshape(ground.shape)
    return np.where(far < BRIDGE_WIDTH/2, height, ground)


def smoothed(heights, reach=6, spread=3., tolerance=1.1):
    """Slopes without the steps of a metre, and walls that stay upright.

    Every point becomes the mean of its neighbours, but those much higher or lower hardly count.
    """
    total, weights = np.zeros_like(heights), np.zeros_like(heights)
    edged = np.pad(heights, reach, mode='edge')
    rows, columns = heights.shape
    for down in range(-reach, reach+1):
        for across in range(-reach, reach+1):
            other = edged[reach+down:reach+down+rows, reach+across:reach+across+columns]
            weight = (np.exp(-(down*down+across*across)/(2*spread*spread))
                      * np.exp(-((other-heights)/tolerance)**2/2))
            total += weight*other
            weights += weight
    return total/weights


def without_yards(heights):
    west, north = np.meshgrid(np.arange(WEST, WEST+heights.shape[1]), np.arange(NORTH, NORTH+heights.shape[0]))
    for outline, level in YARDS:
        inside = np.zeros(heights.shape, bool)
        for (x0, z0), (x1, z1) in zip(outline, outline[1:]+outline[:1]):
            if z0 != z1:
                inside ^= ((z0 > north) != (z1 > north)) & (west < (x1-x0)*(north-z0)/(z1-z0)+x0)
        heights = np.where(inside & (heights < level), level, heights)
    return heights


def without_shafts(heights, widest=60):
    """Closes stairwells and light shafts, up to so many square metres. In the game people would fall into them."""
    size = ndimage.generate_binary_structure(2, 1)
    filled = ndimage.grey_closing(heights, footprint=ndimage.iterate_structure(size, 5))
    deep, count = ndimage.label(filled - heights > 1.5)
    areas = ndimage.sum(np.ones_like(heights), deep, range(1, count+1))
    small = np.isin(deep, 1+np.flatnonzero(areas <= widest))
    print(f'closed {np.count_nonzero((areas > 4) & (areas <= widest))} shafts')
    return np.where(small, filled, heights)


def pack(path, west, north, heights):
    """Write heights in metres, one every STEP metres, in the format described above."""
    tenths = np.rint(heights*10).astype(int)
    rows, columns = tenths.shape
    steps = np.diff(tenths.ravel(), prepend=0).astype('<i2').tobytes()
    files.pack(path, struct.pack('<4h', west//STEP, north//STEP, columns, rows) + steps[::2] + steps[1::2])


def main():
    parser = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    parser.add_argument('--cache', type=pathlib.Path, default=pathlib.Path.home()/'.cache/malta-survey')
    parser.add_argument('--out', type=pathlib.Path, default=OUT)
    options = parser.parse_args()
    ground, surface = (game_grid(survey(options.cache, layer), 1) for layer in (download.GROUND, download.HEIGHTS))
    fine = smoothed(smoothed(without_shafts(without_yards(with_bridge(ground, surface)))))
    pack(options.out, WEST, NORTH, fine[::STEP, ::STEP])


if __name__ == '__main__':
    main()
