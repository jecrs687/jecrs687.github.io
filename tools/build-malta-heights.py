"""Estimate missing heights from the Planning Authority's 2018 DSM and local roads.

Run with a folder containing the reduced WCS GeoTIFFs. --download requests
missing tiles. The second argument is optional to support local-only rebuilds.
"""
import argparse
from collections import Counter
import gzip
from pathlib import Path
import struct
import subprocess

import numpy as np
from affine import Affine
import rasterio
from rasterio.features import rasterize
from rasterio.warp import transform
from scipy.spatial import cKDTree
from scipy.optimize import least_squares
from shapely import LineString, Polygon, STRtree, box

root = Path('public/world/malta')
atlas = gzip.decompress((root / 'islands.bin.gz').read_bytes())
service = 'https://malta.coverage.wetransform.eu/dsm_1m_2018/ows'
span = 4000


def records():
    height, width = struct.unpack_from('<HH', atlas)
    offset = 4 + height * width
    coast, = struct.unpack_from('<H', atlas, offset)
    offset += 2
    while offset < len(atlas):
        i, j, size = struct.unpack_from('<hhI', atlas, offset)
        offset += 8
        end = offset + size
        if coast:
            offset = end
            coast -= 1
            continue
        if i < 0:  # negative columns store the land-use overlay
            break
        while offset < end:
            key = offset
            kind, h, count = struct.unpack_from('<BHH', atlas, offset)
            offset += 5
            if kind < 100 or (kind == 100 and h >= 30):
                pts = [(i*1024 + x/10, j*1024 + z/10)
                       for x, z in struct.iter_unpack('<hh', atlas[offset:offset+4*count])]
                yield key, kind, h / 10, Polygon(pts) if kind < 100 else LineString(pts)
            offset += count * 4


def coverage(data):
    x, z = zip(*(poly.exterior.coords[0] for _, kind, h, poly in data if kind < 100 and not h))
    east, north = transform(4326, 32633, 14.15+(np.array(x)-10000)/90200, 36.1-np.array(z)/111000)
    tiles = Counter(((e-431000)//span*span+431000, (n-3961000)//span*span+3961000)
                    for e, n in zip(east, north))
    for (e, n), count in tiles.most_common():
        if count >= 60 and e+span <= 461967 and n+span <= 3993828:
            yield int(e), int(n)


def fetch(path, e, n):
    url = (f'{service}?SERVICE=WCS&VERSION=2.0.1&REQUEST=GetCoverage&COVERAGEID=dsm_1m_2018'
           f'&SUBSET=E({e},{e+span})&SUBSET=N({n},{n+span})&SCALEFACTOR=0.075&FORMAT=image/tiff')
    subprocess.run(['curl', '-fsSL', '--max-time', '40', url, '-o', str(path)], check=True)


def frame(src):
    # Local affine approximation per 4 km UTM tile. Use the returned pixel
    # size and origin, as the service aligns requests to its own sample grid.
    cells = [src.xy(i, j, offset='ul') for i, j in [(0, 0), (0, src.width), (src.height, 0)]]
    x, y = transform(src.crs, 4326, *zip(*cells))
    p, q = (np.array(x)-14.15)*90200+10000, (36.1-np.array(y))*111000
    return Affine((p[1]-p[0])/src.width, (p[2]-p[0])/src.height, p[0],
                  (q[1]-q[0])/src.width, (q[2]-q[0])/src.height, q[0])


def estimate(src, index, data):
    grid = frame(src)
    heights = src.read(1)
    if not 1.95 < grid.a < 2.05:
        raise ValueError('Expected 2 m samples')
    bounds = box(*(grid * (0, 0)), *(grid * (src.width, src.height))).buffer(55)
    features = [data[i] for i in sorted(index.query(bounds))]
    buildings = [(k, t, h, p) for k, t, h, p in features if t < 100]
    roads = [(p, 1) for _, t, _, p in features if t == 100]
    if not roads or not buildings:
        return
    road = rasterize(roads, heights.shape, transform=grid)
    lots = rasterize([(p, i+1) for i, (_, _, _, p) in enumerate(buildings)],
                     heights.shape, transform=grid, dtype='int32')
    # Avoid railings, parked vehicles and roof edges biasing the local datum.
    valid = (heights > 0) & (heights < 255)
    streets = np.column_stack(np.where((road > 0) & (lots == 0) & valid))
    if len(streets) < 10:
        return
    tree = cKDTree(streets)
    rows, cols = np.where((lots > 0) & valid)
    ids = lots[rows, cols] - 1
    sorted_pixels = ids.argsort()
    groups = np.split(sorted_pixels, np.cumsum(np.bincount(ids))[:-1])
    for group in groups:
        if len(group) < 6:
            continue
        key, kind, measured, footprint = buildings[ids[group[0]]]
        if kind in (3, 9, 10, 11) or len(group)*4 < footprint.area*.64:
            continue
        cy, cx = np.mean(rows[group]), np.mean(cols[group])
        distances, neighbours = tree.query((cy, cx), k=10)
        if distances[-1] > 20:
            continue
        base = heights[tuple(streets[neighbours].T)]
        roof = heights[rows[group], cols[group]]
        low, high = np.percentile(base, [15, 70])
        sill, top = np.percentile(roof, [37, 69])
        rise = top - np.percentile(base, 32)
        if high-low > 3 or top-sill > 4 or not 2.7 <= rise <= 36:
            continue
        yield key, measured, round(rise)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path)
    parser.add_argument('--download', action='store_true')
    args = parser.parse_args()
    args.folder.mkdir(exist_ok=True, parents=True)
    data = list(records())
    index = STRtree([p for _, _, _, p in data])
    survey = {}
    for x, y in coverage(data):
        path = args.folder / f'{x}-{y}.tif'
        if args.download and not path.exists():
            fetch(path, x, y)
        if not path.exists():
            continue
        with rasterio.open(path) as src:
            for key, measured, estimate_m in estimate(src, index, data):
                survey[key] = measured, estimate_m
    # The surface includes rooftop equipment and parapets, while many atlas
    # labels represent floor counts. Calibrate to the game's label scale on
    # four folds, reserving the fifth as a comparison against the baseline.
    train = np.array([(old, new) for key, (old, new) in survey.items() if old and key % 5])
    test = np.array([(old, new) for key, (old, new) in survey.items() if old and key % 5 == 0])
    if len(train) < 500 or len(test) < 100:
        raise ValueError('Insufficient overlap with labelled buildings')
    slope, intercept = least_squares(lambda p: p[0]*train[:, 1]+p[1]-train[:, 0],
                                     [1, 0], loss='soft_l1', bounds=([.55, -2], [1.2, 2])).x

    def calibrated(h):
        return np.clip(np.rint(h*slope+intercept), 3, 36)

    for label, values in [('training median', np.median(train[:, 0])),
                          ('surface difference', test[:, 1]), ('calibrated', calibrated(test[:, 1]))]:
        errors = np.abs(test[:, 0] - values)
        print(label, 'MAE, median, P90 (m)', np.round([np.mean(errors), *np.percentile(errors, [50, 90])], 2))
    print('Training', len(train), 'holdout', len(test), 'slope/intercept', slope, intercept)
    # Delta-coded offsets preserve the original atlas bytes and facade seeds.
    # No height in the existing footprint records is overwritten.
    result = bytearray(struct.pack('<I', len(atlas)))
    previous = 0
    for key, (old, value) in sorted(survey.items()):
        if not old:
            result.extend(struct.pack('<IB', key-previous, int(calibrated(value))))
            previous = key
    print('Estimated heights', (len(result)-4)//5)
    (root/'heights.bin.gz').write_bytes(gzip.compress(result, mtime=0))


if __name__ == '__main__':
    main()
