"""Fit the mapped streets of Malta between the house fronts.

The centre lines come from OpenStreetMap and the footprints partly from
satellite pictures, so a street can lie a metre or two off the middle and be
wider than the space between the houses. This tool reads the published files,
moves the centre lines, narrows what is still too wide, leaves out footprints
that cannot stand where they are and writes the files again in place.

malta-survey/run.py runs it at the end of its build step. It measures from the
mapped places, so it refuses files that it already wrote:

    python3 tools/fit-malta-streets.py [folder] --check     only the byte-exact round trip
    python3 tools/fit-malta-streets.py [folder]             fit and write

The folder is public/world/malta unless another one is given. Records keep
their length and order. The byte offset of a footprint is its identity in the
game and in roofs.bin.gz, so nothing may be inserted.
Needs NumPy, SciPy and Shapely 2.
"""
import argparse
import collections
import json
from pathlib import Path
import sys

import numpy as np
from scipy import sparse
from scipy.sparse.linalg import spsolve
import shapely

TOOLS = Path(__file__).resolve().parent
sys.path.insert(0, str(TOOLS/'malta-survey'))

import files
from hand_made import HAND_MADE, HAND_MADE_ROADS, RAMPARTS

PAVEMENT = .7           # room to keep between the carriageway and a wall
GIVEN_UP = .08          # price of a metre of width, in shares of missing pavement
NARROWEST = 2.6
TWO_CARS = 3.9          # below this traffic.js takes a street off its network
REACH = 12              # how far to look for a wall, from the centre line
STEP = 2                # metres between two measurements along a street
FURTHEST = 4.5          # no centre line moves more than this


def open_atlas(data):
    """The records of the atlas, after its height grid and coast tiles."""
    return files.records(data, files.coast_tiles(data)[1])


def round_trip(atlas, overlay):
    """Read and write both files without a change. Not one byte may differ."""
    for path, reader in ((atlas, open_atlas), (overlay, files.records)):
        data = files.unpack(path)
        found = reader(data)
        copy = bytearray(data)
        for r in found:
            copy[r.at:r.end] = bytes(r.end-r.at)
        for r in found:
            r.write(copy)
        same = copy == data
        print(path.name, len(found), 'records,', 'same bytes' if same else 'DIFFERENT')
        assert same


class Fronts:
    """Every wall that a street has to pass, as single edges."""

    def __init__(self, homes, walls):
        rings = [r.pts/10 for r in homes]
        self.a = np.concatenate(rings + [walls[:, 0]])
        self.b = np.concatenate([np.roll(p, -1, 0) for p in rings] + [walls[:, 1]])
        self.tree = shapely.STRtree(shapely.linestrings(np.stack([self.a, self.b], 1)))
        self.homes = homes
        self.blocks = shapely.STRtree([shapely.Polygon(p) for p in rings])

    def cast(self, start, way, reach=REACH):
        """Distance from every point to the first wall that way, or infinity."""
        found = np.full(len(start), np.inf)
        rays = shapely.linestrings(np.stack([start, start + way*reach], 1))
        ray, edge = self.tree.query(rays)
        along, offset = self.b[edge] - self.a[edge], self.a[edge] - start[ray]
        turn = way[ray, 0]*along[:, 1] - way[ray, 1]*along[:, 0]
        with np.errstate(divide='ignore', invalid='ignore'):
            far = (offset[:, 0]*along[:, 1] - offset[:, 1]*along[:, 0])/turn
            at = (offset[:, 0]*way[ray, 1] - offset[:, 1]*way[ray, 0])/turn
        hit = (abs(turn) > 1e-9) & (far >= 0) & (far <= reach) & (at > -1e-6) & (at < 1+1e-6)
        np.minimum.at(found, ray[hit], far[hit])
        return found

    def inside(self, points):
        found = np.zeros(len(points), bool)
        found[self.blocks.query(shapely.points(points), predicate='within')[0]] = True
        return found


class Network:
    """All roads as one net. A point that several roads share exists once."""

    def __init__(self, roads, widths):
        self.roads, self.widths = roads, widths
        joined = np.concatenate([r.pts for r in roads])
        self.start = np.cumsum([0] + [len(r.pts) for r in roads])
        places, self.point = np.unique(joined, axis=0, return_inverse=True)
        self.point = self.point.ravel()
        self.home = places/10            # where each point was
        self.moved = np.zeros_like(self.home)
        last = np.zeros(len(joined), bool)
        last[self.start[1:]-1] = True
        first = np.flatnonzero(~last)
        self.a, self.b = self.point[first], self.point[first+1]
        self.road = np.repeat(np.arange(len(roads)), np.diff(self.start))[first]
        real = self.a != self.b
        self.a, self.b, self.road = self.a[real], self.b[real], self.road[real]

    @property
    def places(self):
        return self.home + self.moved

    def measure(self, fronts, chosen):
        """Stand on the centre line every few metres and look to both sides."""
        P = self.places
        way = P[self.b] - P[self.a]
        long = np.hypot(*way.T)
        use = np.flatnonzero(chosen[self.road] & (long > .5))
        count = np.maximum(1, np.floor(long[use]/STEP).astype(int))
        seg = np.repeat(use, count)
        nth = np.arange(len(seg)) - np.repeat(np.cumsum(count)-count, count)
        t = (nth + .5)/np.repeat(count, count)
        side = np.stack([-way[seg, 1], way[seg, 0]], 1)/long[seg, None]
        spot = P[self.a[seg]] + t[:, None]*way[seg]
        return dict(seg=seg, t=t, side=side, spot=spot, road=self.road[seg], weight=long[seg]/count[np.searchsorted(use, seg)],
                    right=fronts.cast(spot, side), left=fronts.cast(spot, -side), inside=fronts.inside(spot))


def room(width, gap):
    """Half the street and its pavement, for the space that there is."""
    return np.minimum(width, np.maximum(NARROWEST, gap - 2*PAVEMENT))/2 + PAVEMENT


def wanted(m, width, fronts):
    """How far to the right each station may lie: lowest and highest offset."""
    right, left = m['right'], m['left']
    need = room(width, right + left)
    low, high = need - left, right - need
    # A line inside a house goes out through the nearer wall, if a street
    # fits in front of it.
    k = np.flatnonzero(m['inside'])
    low[k], high[k] = -np.inf, np.inf
    best = np.full(len(k), FURTHEST, float)
    for sign, out in ((1, right), (-1, left)):
        way = m['side'][k]*sign
        beyond = fronts.cast(m['spot'][k] + way*(np.minimum(out[k], REACH) + .05)[:, None], way)
        need = room(width[k], beyond)
        go = (out[k] + need < best) & (beyond > NARROWEST + .6)
        best[go] = (out[k] + need)[go]
        near, far = out[k] + need, out[k] + np.maximum(need, beyond - need)
        low[k[go]] = (near if sign > 0 else -far)[go]
        high[k[go]] = (far if sign > 0 else -near)[go]
    tight = low > high
    middle = (low[tight] + high[tight])/2
    low[tight] = high[tight] = middle
    return low, high


def rows(count, columns, entries):
    """A sparse matrix from (row, point, x factor, z factor)."""
    i, j, v = [], [], []
    for row, point, x, z in entries:
        i += [row, row]
        j += [2*point, 2*point+1]
        v += [np.broadcast_to(x, row.shape), np.broadcast_to(z, row.shape)]
    return sparse.csr_matrix((np.concatenate(v), (np.concatenate(i), np.concatenate(j))), (count, columns))


def ends_on_streets(net):
    """Points that lie on another road without being a point of it."""
    P = net.home
    tree = shapely.STRtree(shapely.linestrings(np.stack([P[net.a], P[net.b]], 1)))
    k, seg = tree.query(shapely.points(P), predicate='dwithin', distance=.45)
    a, b = net.a[seg], net.b[seg]
    way = P[b] - P[a]
    t = ((P[k]-P[a])*way).sum(1)/(way**2).sum(1)
    long = np.hypot(*way.T)
    ok = (a != k) & (b != k) & (t*long > .5) & ((1-t)*long > .5)
    return k[ok], a[ok], b[ok], t[ok]


def garden_walls(net, chosen, details):
    """Mapped walls beside the streets. The game leaves out those in a street."""
    ends = np.concatenate([np.stack([r.pts[:-1], r.pts[1:]], 1) for r in details if r.kind == 110])/10
    use = chosen[net.road]
    tree = shapely.STRtree(shapely.linestrings(np.stack([net.places[net.a], net.places[net.b]], 1)[use]))
    walls, half = shapely.linestrings(ends), net.widths[net.road][use]/2
    wall, seg = tree.query(walls, predicate='dwithin', distance=half.max() + .36)
    near = shapely.distance(walls[wall], tree.geometries[seg]) < half[seg] + .36
    free = np.ones(len(ends), bool)
    free[wall[near]] = False
    return ends, free


def fit(net, fronts, chosen, fixed):
    """Move the points so that the streets clear the fronts.

    Least squares over the whole country: stations push where a wall is too
    near, a road keeps its shape and a point prefers its old place.
    """
    n = len(net.home)
    k, a, b, t = ends_on_streets(net)
    row = np.arange(2*len(k))
    one, two = row[::2], row[1::2]
    ties = rows(2*len(k), 2*n, [(one, k, 1, 0), (one, a, t-1, 0), (one, b, -t, 0),
                                (two, k, 0, 1), (two, a, 0, t-1), (two, b, 0, -t)])
    long = np.hypot(*(net.home[net.b] - net.home[net.a]).T)
    row = np.arange(2*len(long))
    shape = rows(2*len(long), 2*n, [(row[::2], net.a, 1, 0), (row[::2], net.b, -1, 0),
                                    (row[1::2], net.a, 0, 1), (row[1::2], net.b, 0, -1)])
    stiff = np.repeat(3/np.maximum(long, 1), 2)
    hold = np.repeat(np.where(fixed, 1e5, .2), 2)
    base = sparse.diags(hold) + shape.T @ sparse.diags(stiff) @ shape + 1e3*(ties.T @ ties)
    d = net.moved.ravel().copy()
    for _ in range(5):
        m = net.measure(fronts, chosen)
        low, high = wanted(m, net.widths[m['road']], fronts)
        i = np.arange(len(low))
        t, side = m['t'][:, None], m['side']
        look = rows(len(i), 2*n, [(i, net.a[m['seg']], *((1-t)*side).T), (i, net.b[m['seg']], *(t*side).T)])
        now = look @ d
        low, high = now + low, now + high
        # Whatever is further away than a street may move is another street's wall.
        lost = (low > FURTHEST) | (high < -FURTHEST)
        low[lost], high[lost] = -np.inf, np.inf
        # Aim a little inside the free space.
        slack = np.minimum(.04, (high - low)/2)
        for _ in range(8):
            q = look @ d
            under, over = q < low + slack/2, q > high - slack/2
            push = (under | over)*m['weight']
            goal = np.select([under, over], [low + slack, high - slack], 0)
            left = base + look.T @ sparse.diags(push) @ look
            new = spsolve(left.tocsc(), look.T @ (push*goal))
            done = abs(new - d).max() < .02
            d = new
            if done:
                break
        net.moved = d.reshape(-1, 2)
        # A point that is pulled too far, at the end of a lane for example, holds on.
        far = np.hypot(*net.moved.T) > FURTHEST
        base += sparse.diags(np.repeat(np.where(far, 5., 0.), 2))
        moved, near = np.hypot(*net.moved.T), (look @ d < low - .3) | (look @ d > high + .3)
        print(f'  moved {(moved > .05).sum()} of {n} points, furthest {moved.max():.2f}'
              f' | too near {100*near.mean():.2f} %', flush=True)


def move_details(net, details, chosen):
    """Crossings, stops and road signs go along with their street."""
    P, use = net.home, np.flatnonzero(chosen[net.road])
    a, b = net.a[use], net.b[use]
    tree = shapely.STRtree(shapely.linestrings(np.stack([P[a], P[b]], 1)))
    found = [r for r in details if 111 <= r.kind <= 115]
    spots = np.concatenate([r.pts for r in found])/10
    k, seg = tree.query_nearest(shapely.points(spots), max_distance=5, all_matches=False)
    way = P[b[seg]] - P[a[seg]]
    t = np.clip(((spots[k]-P[a[seg]])*way).sum(1)/np.maximum((way**2).sum(1), 1e-9), 0, 1)[:, None]
    shift = (1-t)*net.moved[a[seg]] + t*net.moved[b[seg]]
    for i, by in zip(k, shift):
        found[i].pts = np.rint(found[i].pts + by*10).astype(np.int32)


def fitted_widths(net, fronts, chosen, both_ways, keep):
    """One width for every road, as wide as the houses beside it allow.

    A road has the same width all along, so a single corner must not turn an
    avenue into a lane: weigh the missing pavement against what is given up.
    """
    m = net.measure(fronts, chosen)
    near = np.where(m['inside'], np.inf, np.minimum(m['left'], m['right']))
    use = ~shapely.contains_xy(keep, m['spot'])
    order = np.flatnonzero(use)[np.argsort(m['road'][use], kind='stable')]
    roads, first = np.unique(m['road'][order], return_index=True)
    widths = net.widths.copy()
    for road, near in zip(roads, np.split(near[order], first[1:])):
        old = widths[road]
        tries = np.append(np.arange(NARROWEST, old, .1), old)
        missing = np.clip((tries/2 + PAVEMENT - near[:, None])/PAVEMENT, 0, 3).mean(0)
        price = missing + GIVEN_UP*(old - tries)
        if old >= TWO_CARS:
            price += (.2 if both_ways[road] else .05)*(tries < TWO_CARS - .01)
        widths[road] = round(tries[price.argmin()], 1)
    return widths


def report(net, fronts, chosen, widths, title):
    m = net.measure(fronts, chosen & (net.widths >= 3.3))
    half = widths[m['road']]/2
    near = np.concatenate([m['left'], m['right']])
    half, out = np.tile(half, 2), ~np.tile(m['inside'], 2)
    seen = np.isfinite(near) & out
    print(f"{title}: wall in the carriageway {100*np.mean((near < half-.1)[seen]):.1f} %, under half a metre "
          f"of pavement {100*np.mean(((near >= half-.1) & (near < half+.5))[seen]):.1f} %, "
          f"centre inside a house {m['weight'][m['inside']].sum():.0f} m")


class Coast:
    """Signed distance to the shore on a 4 m grid, land positive, in metres."""

    def __init__(self, data):
        self.grids = {}
        for i, j, start, end in files.coast_tiles(data)[0]:
            self.grids[i, j] = np.frombuffer(data, np.int8, end-start, start).reshape(-1, 257) if end > start else None

    def distance(self, points):
        found = np.full(len(points), -30.)
        for k, (x, z) in enumerate(points):
            i, j = int(x//1024), int(z//1024)
            if (i, j) not in self.grids:
                continue
            grid = self.grids[i, j]
            u, v = (x/1024-i)*256, (z/1024-j)*256
            a, b = min(int(u), 255), min(int(v), 255)
            f, g = np.array([1-u+a, u-a]), np.array([1-v+b, v-b])
            found[k] = 30 if grid is None else g @ grid[b:b+2, a:a+2].astype(float) @ f
        return found

    def fill(self, shape, beyond):
        """Bring the land out to a house, with a quay around it."""
        reach = shape.buffer(beyond)
        x0, z0, x1, z1 = shape.buffer(beyond+30).bounds
        for i in range(int(x0//1024), int(x1//1024)+1):
            for j in range(int(z0//1024), int(z1//1024)+1):
                grid = self.grids.get((i, j))
                if grid is None:
                    continue
                x, z = np.meshgrid(i*1024+4*np.arange(257), j*1024+4*np.arange(257))
                near = (x > x0) & (x < x1) & (z > z0) & (z < z1)
                spots = shapely.points(x[near], z[near])
                far = shapely.distance(reach, spots)
                far = np.where(far > 0, -far, shapely.distance(reach.exterior, spots))
                grid[near] = np.maximum(grid[near], np.clip(np.rint(far), -30, 30))


def at_sea(homes, coast, keep):
    """Footprints off the shore: those that go, and those that get a quay.

    Satellites also see ships, pontoons and awnings on the water. A wide shed
    just off the shore is real, there the 4 m coast is too coarse.
    """
    out, quays = [], []
    for r in homes:
        ring = r.pts/10
        if r.kind > 1 or shapely.contains_xy(keep, *ring.mean(0)) or coast.distance(ring[:1])[0] > 12:
            continue
        shore = coast.distance(np.concatenate([ring, (ring + np.roll(ring, -1, 0))/2]))
        if shore.min() > -.5:
            continue
        long, wide = sorted(np.ptp(ring, axis=0))[::-1]
        if shore.max() < -3 and wide < 25 or shore.max() < -.5 and long < 25 or shore.max() < -12:
            out.append(r)
        else:
            quays.append(r)
    return out, quays


def in_the_way(net, houses, chosen):
    """Small houses on a street go, and lanes that run inside a large block."""
    m = net.measure(houses, chosen & (net.widths >= 3.3))
    k = np.flatnonzero(m['inside'])
    spot, home = houses.blocks.query(shapely.points(m['spot'][k]), predicate='within')
    shared = collections.Counter()
    for q, h in zip(k[spot], home):
        shared[int(h), int(m['road'][q])] += m['weight'][q]
    long = np.bincount(net.road, np.hypot(*(net.places[net.b]-net.places[net.a]).T), len(net.roads))
    homes, lanes = {}, {}
    for (h, road), metres in shared.items():
        r, width = houses.homes[h], net.widths[road]
        size = np.ptp(r.pts, axis=0).max()/10
        if r.kind < 2 and (size < 25 and width >= 4.5 and metres > 1 or size < 16 and metres > 3):
            homes[h] = r
        elif size >= 25 and width < 4.5 and metres > .6*long[road]:
            lanes[road] = net.roads[road]
    return list(homes.values()), list(lanes.values())


def fit_files(atlas_path, overlay_path, names_path):
    atlas, overlay, names = files.unpack(atlas_path), files.unpack(overlay_path), json.loads(files.unpack(names_path))
    ground, details = open_atlas(atlas), files.records(overlay)
    if any(r.kind == files.LEFT_OUT for r in ground):
        sys.exit('These files are fitted already. Run malta-survey/run.py build again.')
    homes = [r for r in ground if r.kind < 100 and r.kind != 10]
    roads = [r for r in ground if r.kind == 100]
    tags = {(r.tile, *r.pts.ravel()): r for r in details if r.kind == 120}
    tag = [tags.get((r.tile, *r.pts[:2].ravel())) for r in roads]
    flags = np.array([t.value if t else 0 for t in tag])
    mapped = flags >> 6 & 127
    widths = np.where(mapped, mapped, [r.value for r in roads])/10
    walk = (flags & 2 > 0) & (flags & 8 == 0)
    chosen = ~walk & (widths >= NARROWEST)
    keep = shapely.union_all([shapely.Point(x, z).buffer(r+12) for x, z, r in HAND_MADE] +
                             [shapely.LineString(p).buffer(r) for r, *p in HAND_MADE_ROADS])

    coast = Coast(atlas)
    gone, quays = at_sea(homes, coast, keep)
    for r in quays:
        coast.fill(shapely.Polygon(r.pts/10), 4)
    print(len(gone), 'footprints on the water left out,', len(quays), 'at the shore get a quay')
    # A turret that the hand-made rampart already has would stand up from it.
    masonry = shapely.union_all([shapely.LineString(p).buffer(6.5) for p in RAMPARTS])
    gone += [r for r in homes if r.kind < 2 and masonry.contains(shapely.Polygon(r.pts/10))]
    homes = [r for r in homes if r not in set(gone)]

    net = Network(roads, widths)
    fixed = shapely.contains_xy(keep, net.home)
    print(len(roads), 'roads,', chosen.sum(), 'of them streets,', len(net.home), 'points,', fixed.sum(), 'stay')
    ends, free = garden_walls(net, chosen, details)
    ramparts = np.concatenate([list(zip(p, p[1:])) for p in RAMPARTS])
    houses = Fronts(homes, ramparts)
    report(net, houses, chosen, widths, 'before')
    fit(net, Fronts(homes, np.concatenate([ends[free], ramparts])), chosen, fixed)
    fitted = fitted_widths(net, houses, chosen, flags & 16 == 0, keep)
    print(((fitted < TWO_CARS) & (widths >= TWO_CARS)).sum(), 'of', (chosen & (widths >= TWO_CARS)).sum(),
          'streets become too narrow for two cars,', (fitted < widths).sum(), 'narrower at all')
    report(net, houses, chosen, fitted, 'after')
    small, lanes = in_the_way(net, houses, chosen)
    print(len(small), 'small houses on a street and', len(lanes), 'lanes inside a block left out')

    move_details(net, details, chosen)
    after = np.rint(net.places*10).astype(np.int32)
    renamed = {}
    for k, r in enumerate(roads):
        old = [int(v) for v in r.pts[:2].ravel()]
        r.pts = after[net.point[net.start[k]:net.start[k+1]]]
        renamed[tuple(old)] = [int(v) for v in r.pts[:2].ravel()]
        r.value = round(fitted[k]*10)
        if t := tag[k]:
            t.pts = r.pts[:2]
            # The width of the map stays in the flags. Traffic and the kind
            # of verge follow it, not the space between the walls.
            if fitted[k] < widths[k] and widths[k] < 12.8:
                t.value = t.value & ~(127 << 6) | round(widths[k]*10) << 6
    for r in gone + small + lanes:
        r.kind = files.LEFT_OUT
    for s in names['segments']:
        s[:4] = renamed.get(tuple(s[:4]), s[:4])
    for data, found in ((atlas, ground), (overlay, details)):
        for r in found:
            r.write(data)
    text = json.dumps(names, ensure_ascii=False, separators=(',', ':'))
    for path, data in ((atlas_path, atlas), (overlay_path, overlay), (names_path, text.encode())):
        files.pack(path, data)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('folder', type=Path, nargs='?', default=TOOLS.parent/'public/world/malta',
                        help='with the map files (default: public/world/malta of the project)')
    parser.add_argument('--check', action='store_true', help='only read and write without a change, and compare')
    given = parser.parse_args()
    atlas, overlay, names = (given.folder/n for n in ('islands.bin.gz', 'streets.bin.gz', 'districts.json.gz'))
    round_trip(atlas, overlay)
    if not given.check:
        fit_files(atlas, overlay, names)


if __name__ == '__main__':
    main()
