"""Build the street furniture overlay from the atlas' OSM extract."""
import collections
import gzip
import math
from pathlib import Path
import runpy
import struct
import sys

import numpy as np
import osmium
import shapely
from shapely import LineString, Polygon, box

tiles = collections.defaultdict(bytearray)
counts = collections.Counter()


def project(p):
    return (10000 + (p.lon - 14.15) * 90200, (36.1 - p.lat) * 111000)


def record(kind, pts, height=0):
    i, j = (math.floor(v / 1024) for v in pts[0])
    tile = tiles[i, j]
    tile.extend(struct.pack('<BHH', kind, round(height * 10), len(pts)))
    for x, z in pts:
        tile.extend(struct.pack('<hh', round(10 * (x - i * 1024)), round(10 * (z - j * 1024))))
    counts[kind] += 1


roads = []
fields = []


def dimensions():
    # Use the same footprint data that the player collides with. Estimate
    # only unlabelled residential widths, retaining room for kerbs on both
    # sides. A lower quantile reduces the influence of gaps between houses.
    atlas = runpy.run_path(str(Path(__file__).with_name('build-malta-heights.py')))
    homes = shapely.STRtree([poly for _, k, _, poly in atlas['records']() if k < 100])
    farm = shapely.STRtree(fields)
    probes = np.array([.1, .3, .5, .7, .9])
    for pts, flags in roads:
        line = LineString(pts)
        samples = shapely.line_interpolate_point(line, probes, normalized=True)
        if flags & 8:
            _, gaps = homes.query_nearest(samples, max_distance=7, return_distance=True,
                                          all_matches=False)
            if len(gaps) >= 3:
                radius = np.percentile(gaps, 42)
                width = np.clip(2*radius - (1 if radius < 3 else 2.2), 3.4, 7.2)
                # A single sample on an outlying corner is not evidence
                # for a one-car alley along an entire block.
                if line.length > 65 or flags & 16384:
                    width = max(4.9, width)
                if line.length < 60 and not flags & 16384 and flags & 16 and width < 4.8:
                    width = min(width, 3.5)
                flags |= round(width*10) << 6
        if len(np.unique(farm.query(samples, predicate='dwithin', distance=8)[0])) >= 3:
            flags |= 1 << 13
        if flags & 32768:
            if flags & 8192:
                flags |= 34 << 6
            elif line.length < 26:
                flags |= 1
        if flags:
            record(120, pts[:2], flags / 10)


class Streets(osmium.SimpleHandler):
    def node(self, n):
        tag = n.tags.get('highway')
        kind = {'bus_stop': 111, 'crossing': 112, 'stop': 113, 'give_way': 114}.get(tag)
        if kind == 112 and n.tags.get('crossing') in ('unmarked', 'no'):
            return
        if n.tags.get('amenity') == 'post_box':
            kind = 115
        if kind:
            record(kind, [project(n)])

    def area(self, a):
        use, natural, leisure = (a.tags.get(k) for k in ('landuse', 'natural', 'leisure'))
        if use in ('farmland', 'orchard', 'vineyard', 'allotments', 'farmyard'):
            kind = 117
        elif natural in ('scrub', 'wood', 'heath') or use in ('forest', 'meadow'):
            kind = 118
        elif leisure in ('park', 'garden', 'pitch') or use == 'grass':
            kind = 119
        else:
            return
        for ring in a.outer_rings():
            outer = Polygon([project(n) for n in ring],
                            [[project(n) for n in r] for r in a.inner_rings(ring)])
            shape = outer.buffer(0).simplify(.55)
            if shape.area < 8:
                continue
            if kind == 117:
                fields.append(shape)
            # Preserve the long planting axis even where the tile cuts a field.
            rect = list(shape.minimum_rotated_rectangle.exterior.coords)
            a1, b1 = max(zip(rect, rect[1:]), key=lambda p: math.dist(*p))
            axis = math.degrees(math.atan2(b1[1]-a1[1], b1[0]-a1[0])) % 180
            x, z, X, Z = shape.bounds
            for u in range(math.floor(x), math.ceil(X), 900):
                for v in range(math.floor(z), math.ceil(Z), 900):
                    patch = shape.intersection(box(u, v, u+900, v+900))
                    for part in getattr(patch, 'geoms', [patch]):
                        if part.geom_type != 'Polygon' or part.area < 4:
                            continue
                        # Bridged holes cancel under the canvas even-odd fill.
                        pts = list(part.exterior.coords)
                        for hole in part.interiors:
                            pts.extend(hole.coords)
                            pts.append(pts[0])
                        record(kind, pts, axis if kind == 117 else 0)

    def way(self, w):
        t = w.tags
        road = t.get('highway', '').removesuffix('_link')
        if road and len(w.nodes) >= 2 and t.get('tunnel') != 'yes':
            flags = (1 if road in ('track', 'path') or t.get('surface') in
                     ('unpaved', 'ground', 'dirt', 'gravel', 'fine_gravel', 'compacted') else 0)
            if road in ('footway', 'pedestrian', 'steps') or t.get('surface') in ('paving_stones', 'sett', 'cobblestone'):
                flags |= 2
            if t.get('sidewalk') in ('none', 'no') or road == 'track':
                flags |= 4
            if road in ('residential', 'living_street') and not t.get('width'):
                flags |= 8
            if t.get('oneway') in ('yes', '1', '-1'):
                flags |= 16
            if road in ('trunk', 'primary', 'secondary') or t.get('parking:both') == 'no':
                flags |= 32
            if t.get('parking:both') == 'lane' or t.get('sidewalk') == 'both':
                flags |= 16384
            if road == 'service' and t.get('sidewalk') == 'no' and not t.get('surface'):
                flags |= 1
            # Mark only fallback widths and surfaces. Explicit map labels win.
            if road == 'service' and not any(t.get(k) for k in ('surface', 'name', 'width')):
                flags |= 32768
            if road == 'unclassified' and not t.get('width') and not t.get('surface'):
                flags |= 32768
            if flags or road in ('service', 'unclassified', 'tertiary'):
                pts = list(LineString([project(n) for n in w.nodes]).simplify(.25).coords)
                for i in range(0, len(pts)-1, 20):
                    roads.append((pts[i:i+21], flags))

        tag = w.tags.get('barrier')
        if tag in ('wall', 'retaining_wall', 'city_wall'):
            kind = 110
        elif w.tags.get('natural') == 'tree_row':
            kind = 116
        else:
            return
        if len(w.nodes) < 2:
            return
        try:
            height = min(3, max(0, float(w.tags.get('height', '0').rstrip(' m'))))
        except ValueError:
            height = 0
        line = LineString([project(n) for n in w.nodes]).simplify(.25).segmentize(80)
        pts = list(line.coords)
        for k in range(0, len(pts) - 1, 12):
            record(kind, pts[k:k + 13], height)


Streets().apply_file(str(Path(sys.argv[1]) / 'malta.pbf'), locations=True)
dimensions()
data = bytearray()
for (x, z), tile in sorted(tiles.items()):
    data.extend(struct.pack('<hhI', x, z, len(tile)))
    data.extend(tile)
path = Path('public/world/malta/streets.bin.gz')
path.write_bytes(gzip.compress(data, compresslevel=7, mtime=0))
print(path, path.stat().st_size, counts)
