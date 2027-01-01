"""Take the moored ferries out of the map of Malta.

The aerial photo of 2018 shows a ship of the Gozo Channel Line at the quay of Mgarr and the end of another one at
Cirkewwa. The survey made houses of them, on ground of their own. This tool leaves those houses out and gives the
berths back to the sea. malta/transit/ferries.js docks its ships there.

    python tools/clear-malta-berths.py [folder]      after malta-survey/run.py and before split-malta.py

A second run changes nothing. Needs NumPy and Shapely 2.
"""
from pathlib import Path
import sys

import numpy as np
import shapely

TOOLS = Path(__file__).resolve().parent
sys.path.insert(0, str(TOOLS/'malta-survey'))

import files

# Around each ship, in game metres: every house whose middle is inside goes.
BERTHS = (
    shapely.Polygon([(23370, 8392), (23396, 8366), (23452, 8366), (23452, 8404), (23412, 8456), (23386, 8456)]),    # Mgarr
    shapely.Polygon([(26160, 12296), (26176, 12276), (26190, 12284), (26176, 12308)]),                              # Cirkewwa
)
EDGE = 6        # metres of made ground around a house on the water (fit-malta-streets.py adds 4 and rounds)


def clear(path):
    data = files.unpack(path)
    coast, first = files.coast_tiles(data)
    gone = [r for r in files.records(data, first) if r.kind < 2 and any(
        b.contains(shapely.Point(*(r.pts/10).mean(0))) for b in BERTHS)]
    for berth in BERTHS:
        ships = [shapely.Polygon(r.pts/10) for r in gone if berth.contains(shapely.Point(*(r.pts/10).mean(0)))]
        if ships:
            to_sea(data, coast, shapely.union_all(ships).buffer(EDGE))
    for r in gone:
        r.kind = files.LEFT_OUT
        r.write(data)
    print(len(gone), 'pieces of ships left out')
    if gone:
        files.pack(path, data)


def to_sea(data, coast, water):
    """Distances to the shore on the 4 m grid: negative in `water`, and no land deeper than its way to it."""
    x0, z0, x1, z1 = water.buffer(40).bounds
    for i, j, start, end in coast:
        if end == start or x1 < i*1024 or x0 > i*1024+1024 or z1 < j*1024 or z0 > j*1024+1024:
            continue
        grid = np.frombuffer(data, np.int8, end-start, start).reshape(-1, 257).astype(float)
        x, z = np.meshgrid(i*1024+4*np.arange(257), j*1024+4*np.arange(257))
        near = (x > x0) & (x < x1) & (z > z0) & (z < z1)
        spots = np.stack([x[near], z[near]], 1)
        now = grid[near]
        away = shapely.distance(water, shapely.points(spots))
        land = (now > 0) & (away > 0)
        now[land] = np.minimum(now[land], away[land])
        shore = np.hypot(*(spots[:, None]-spots[land][None]).transpose(2, 0, 1)) - now[land]
        wet = ~land
        now[wet] = np.minimum(now[wet], -np.maximum(1, shore[wet].min(1)))
        grid[near] = np.clip(np.rint(now), -30, 30)
        data[start:end] = grid.astype(np.int8).tobytes()


if __name__ == '__main__':
    clear((Path(sys.argv[1]) if len(sys.argv) > 1 else TOOLS.parent/'public/world/malta')/'islands.bin.gz')
