"""Build local street and storefront data. See docs/STREETS.md for inputs."""
import collections
import gzip
import json
import math
from pathlib import Path
import sys

import osmium
from shapely import LineString, Point, Polygon, affinity, geometry, prepare

units = json.loads(Path(sys.argv[2]).read_text())['features']
regions = {'MT01252': 'St Julian’s', 'MT01101': 'Valletta', 'MT01260': 'Swieqi'}
borders = {}
for entry in units:
    code = entry['properties']['nationalCode']
    if code in regions:
        boundary = affinity.affine_transform(geometry.shape(entry['geometry']),
            [90200, 0, 0, -111000, 10000-14.15*90200, 36.1*111000])
        prepare(boundary)
        borders[regions[code]] = boundary
if len(borders) != 3:
    raise ValueError('Missing local authority boundary')

roads = collections.defaultdict(list)
places = []
segments = []
types = {
    'food': {'restaurant', 'cafe', 'fast_food', 'ice_cream', 'bakery', 'deli'},
    'pub': {'pub', 'bar', 'nightclub'},
    'hotel': {'hostel', 'hotel', 'guest_house'},
    'chemist': {'pharmacy'},
    'market': {'convenience', 'supermarket', 'greengrocer'},
    'retail': {'shoes', 'clothes', 'hairdresser', 'beauty', 'jewelry', 'optician', 'books', 'florist', 'gift', 'bank'},
}
category = {kind: group for group, kinds in types.items() for kind in kinds}


def project(p):
    return 10000+(p.lon-14.15)*90200, (36.1-p.lat)*111000


class Districts(osmium.SimpleHandler):
    def node(self, n):
        tags = n.tags
        if 'name' not in tags or tags.get('access') in ('private', 'no'):
            return
        for key in ('shop', 'amenity', 'tourism'):
            group = category.get(tags.get(key))
            if group:
                x, z = project(n.location)
                if any(boundary.contains(Point(x, z)) for boundary in borders.values()):
                    places.append([round(x, 1), round(z, 1), group, tags['name']])
                break

    def way(self, w):
        kind = w.tags.get('highway', '').removesuffix('_link')
        if kind not in {'trunk', 'primary', 'secondary', 'tertiary', 'residential',
                        'unclassified', 'living_street', 'pedestrian', 'service', 'track',
                        'footway', 'path', 'steps', 'cycleway'} or len(w.nodes) < 2:
            return
        if w.tags.get('access') in ('private', 'no') or w.tags.get('tunnel') == 'yes':
            return
        name = w.tags.get('name') or ''
        line = LineString([project(p) for p in w.nodes])
        # Match road chunks in build-malta.py by their first two vertices.
        if name and any(b.intersects(line) for b in borders.values()):
            pts = list(line.simplify(.25).coords)
            for k in range(0, len(pts)-1, 20):
                segments.append([*(round(v*10) for pt in pts[k:k+2] for v in pt), name])
        for town, boundary in borders.items():
            if not boundary.intersects(line):
                continue
            clipped = line.intersection(boundary)
            for part in getattr(clipped, 'geoms', [clipped]):
                if part.geom_type == 'LineString' and part.length > 0:
                    roads[town, name].append((part, kind, w.id))


Districts().apply_file(sys.argv[1], locations=True)
data = []
for (town, name), parts in sorted(roads.items()):
    line, kind, ident = max(parts, key=lambda row: row[0].length)
    middle = line.length*.5
    p = line.interpolate(middle)
    a = line.interpolate(max(0, middle-4))
    b = line.interpolate(min(line.length, middle+4))
    # Both courts are closed rings. Halfway round the perimeter is a
    # wall corner. Start on their central axis facing the entrance.
    if name in ("Neptune's Court", "Prince Alfred's Court") and town == "Valletta":
        p = Polygon(line).centroid
        a, b = p, Point(p.x-.6, p.y-.8)
    yaw = math.degrees(math.atan2(b.x-a.x, a.y-b.y)) % 360
    data.append(dict(town=town, name=name, kind=kind, ways=len(set(w for _, _, w in parts)),
                     metres=round(sum(l.length for l, _, _ in parts), 1), osm=ident,
                     x=round(p.x, 2), z=round(p.y, 2), heading=round(yaw, 1)))
out = Path('public/world/malta/districts.json.gz')
payload = json.dumps(dict(places=places, streets=data, segments=segments), ensure_ascii=False, separators=(',', ':'))
out.write_bytes(gzip.compress(payload.encode(), mtime=0))
print(len(places), 'venue points', len(data)-3, 'named streets', out.stat().st_size, 'bytes')
for town in borders:
    streets = [s for s in data if s['town'] == town]
    print(town, len(streets)-1, 'names,', streets[0]['ways'], 'unnamed ways')
