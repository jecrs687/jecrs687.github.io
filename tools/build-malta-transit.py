"""Build public/world/malta/transit.json.gz: the bus lines of Malta and Gozo with their streets and stops.
The ferries are listed by hand in public/world/malta/transit/ferries.js.

    python3 -I tools/build-malta-transit.py routes.json stops.json timetable.txt public/world/malta

routes.json and stops.json are answers of the Overpass API (OpenStreetMap, ODbL) for Malta:
    [out:json];relation[type=route][route=bus](35.78,14.15,36.1,14.6);out geom;
    [out:json];(node[highway=bus_stop](35.78,14.15,36.1,14.6);node[public_transport](35.78,14.15,36.1,14.6););out;
timetable.txt is a list of the lines that run now: only the numbers behind the word ROUTE are read, to leave out old lines.

The file: {stops:[[x,z,name,place,shelter]], roads:[[x,z,dx,dz,...]], lines:[[number,from,to,[road,...],[stop,metre,...]]]}.
A road is a piece of street that the same lines drive in the same direction. Lengths are in decimetres, except `metre`.
"""
import gzip, json, math, re, sys
from collections import defaultdict
from pathlib import Path

routes, stops, timetable, out = sys.argv[1:]
def project(lon, lat): return (10000 + (lon - 14.15) * 90200, (36.1 - lat) * 111000)
def far(a, b): return math.hypot(a[0] - b[0], a[1] - b[1])

running = {n for group in re.findall(r'^ *ROUTES? +([A-Z0-9/]+)', Path(timetable).read_text(), re.M) for n in group.split('/')}
running |= {'121', 'N48', 'N62'}   # named only inside the tables of 120, 48 and 62
relations = [e for e in json.load(open(routes))['elements'] if e['type'] == 'relation' and e['tags'].get('route') == 'bus']
places = {e['id']: e for e in json.load(open(stops))['elements'] if e['type'] == 'node'}

def number(tags): return re.split(r'[/ ]', tags['ref'])[0]
def title(text):   # "Tas-Sliema - Ferries 5" is the stop Ferries 5 in Sliema
    return text.split(' - ', 1) if ' - ' in text else ['', text]

def chain(members):
    """The streets in the order of the journey, as one list of points."""
    ways = []
    for m in members:
        if m['type'] != 'way' or m['role'] or not m.get('geometry'): continue
        ways.append([project(p['lon'], p['lat']) for p in m['geometry'] if p])
    path, gaps = [], []
    for i, w in enumerate(ways):
        if len(w) < 2: continue
        loop = far(w[0], w[-1]) < .05
        ahead = ways[i + 1] if i + 1 < len(ways) else None
        if not path:
            if loop: pass
            elif ahead and min(far(w[0], p) for p in ahead) < min(far(w[-1], p) for p in ahead): w = w[::-1]
            path = list(w); continue
        end = path[-1]
        at = min(range(len(w)), key=lambda k: far(w[k], end))
        if far(w[at], end) > .5:
            # The way before was taken the wrong way round, or a piece is missing.
            gaps.append(round(far(w[at], end)))
        if loop or 0 < at < len(w) - 1:
            # Onto a roundabout or the middle of a street: follow it to where the next street leaves.
            goal = min(range(len(w)), key=lambda k: min(far(w[k], p) for p in ahead)) if ahead else len(w) - 1
            if loop:
                ring = w[:-1]; n = len(ring); at %= n; goal %= n
                w = [ring[(at + k) % n] for k in range((goal - at) % n + 1)]
            else: w = w[at:goal + 1] if goal >= at else w[goal:at + 1][::-1]
        elif at: w = w[::-1]
        path += w if far(w[0], end) > .05 else w[1:]
    return path, gaps

lines = []
for e in relations:
    t, ref = e['tags'], number(e['tags'])
    if ref not in running or '(summer)' in t['ref'] or 'ummer' in t.get('note', ''): continue
    path, gaps = chain(e['members'])
    if sum(gaps) > 60: print('left out, a piece of its way is missing:', t['name'], gaps); continue
    if len(path) < 2: continue
    path = [(round(x * 10), round(z * 10)) for x, z in path]
    path = [p for i, p in enumerate(path) if not i or p != path[i - 1]]
    along = [0]
    for a, b in zip(path, path[1:]): along.append(along[-1] + far(a, b) / 10)
    calls, least = [], 0
    for m in e['members']:
        if m['type'] != 'node' or not m['role'].startswith('platform') or m['ref'] not in places: continue
        x, z = project(m['lon'], m['lat'])
        best = None
        for i in range(1, len(path)):
            if along[i] < least: continue
            (a, b), (c, d) = path[i - 1], path[i]
            dx, dz = c - a, d - b
            u = max(0, min(1, ((x * 10 - a) * dx + (z * 10 - b) * dz) / ((dx * dx + dz * dz) or 1)))
            off = math.hypot(x * 10 - a - u * dx, z * 10 - b - u * dz) / 10
            at = along[i - 1] + u * (along[i] - along[i - 1])
            # A street that is driven twice: the first time that comes close enough counts.
            if at >= least - 1 and (best is None or off < best[0] - 4 - max(0, at - best[1]) * .004): best = (off, at)
        if not best or best[0] > 65: print('stop far from the line', t['name'], places[m['ref']]['tags'].get('name'), best); continue
        calls.append((m['ref'], best[1])); least = best[1]
    if len(calls) < 2: print('no stops', t['name']); continue
    lines.append(dict(ref=ref, start=title(t['from'])[1], to=title(t['to']), path=path, calls=calls, name=t['name']))

# Cut the lines where they part or meet, so that every piece of street is written once.
after, before = defaultdict(set), defaultdict(set)
for l in lines:
    p = l['path']
    for i, q in enumerate(p):
        last, then = p[i - 1] if i else 'start', p[i + 1] if i + 1 < len(p) else 'end'
        before[q, then].add(last); after[last, q].add(then)   # the other direction of a street is a road of its own
roads, index = [], {}
for l in lines:
    l['roads'], piece = [], [l['path'][0]]
    for i, q in enumerate(l['path'][1:], 1):
        piece.append(q)
        if i == len(l['path']) - 1 or len(after[l['path'][i - 1], q]) > 1 or len(before[q, l['path'][i + 1]]) > 1:
            key = tuple(piece)
            if key not in index:
                index[key] = len(roads)
                roads.append(piece)
            l['roads'].append(index[key]); piece = [q]
# Points that lie on the line between their neighbours say nothing (20 cm).
def thin(p):
    if len(p) < 3: return p
    (a, b), (c, d) = p[0], p[-1]; n = math.hypot(c - a, d - b)
    off = [abs((x - a) * (d - b) - (z - b) * (c - a)) / n if n else far((x, z), p[0]) for x, z in p[1:-1]]
    i = max(range(len(off)), key=off.__getitem__)
    return [p[0], p[-1]] if off[i] < 2 else thin(p[:i + 2])[:-1] + thin(p[i + 1:])
def flat(p): return [*p[0], *(v for a, b in zip(p, p[1:]) for v in (b[0] - a[0], b[1] - a[1]))]
roads = [flat(thin(p)) for p in roads]
names = {}
table = []
def stop(ref):
    if ref not in names:
        t = places[ref]['tags']; place, name = title(t.get('name', 'Bus stop'))
        x, z = project(places[ref]['lon'], places[ref]['lat'])
        names[ref] = len(table); table.append([round(x * 10), round(z * 10), name, place, int(t.get('shelter') == 'yes')])
    return names[ref]
done = [[l['ref'], l['start'], l['to'][1], l['to'][0], l['roads'], [v for ref, at in l['calls'] for v in (stop(ref), round(at))]] for l in lines]
data = json.dumps(dict(stops=table, roads=roads, lines=done), ensure_ascii=False, separators=(',', ':')).encode()
(Path(out) / 'transit.json.gz').write_bytes(gzip.compress(data, 9, mtime=0))
print(len(done), 'lines of', len({l['ref'] for l in lines}), 'numbers,', len(roads), 'roads,', len(table), 'stops,', len(data), 'bytes,', (Path(out) / 'transit.json.gz').stat().st_size, 'packed')
print('not in the map:', sorted(running - {l['ref'] for l in lines}), 'no longer run:', sorted({number(e['tags']) for e in relations} - running))
