"""Puts what the comparison found into the map files of the game."""
import collections
import pickle
import shutil
import sys

import numpy as np
from scipy import ndimage
from scipy.cluster.vq import kmeans2
from shapely import LineString, Point, STRtree, unary_union

import files
import hand_made
from compare import result_path
from houses import solid
from known import read_hand_made_houses
from openstreetmap import read_openstreetmap
from original import fit_streets, original_maps
from squares import square_name, squares_with_land

SURVEY_YEAR = 2018
STANDS = .35                    # share of a footprint that has to be raised for a house to be there
STANDS_FOR_SURE = .5
STOREY = 3.2                    # metres
TALLER_SINCE = 4.5              # metres above the laser from which a mapped height is a new building
MANY_PANELS, SOME_PANELS = .38, .07     # share of the roof
MANY_PANELS_BITS, SOME_PANELS_BITS = 48, 16     # as they stand in roofs.bin.gz, above the four bits of the colour
SMALLEST_HOUSE = 9              # square metres
SMALLEST_REST = 30              # square metres that a missing house needs beside another one
FARTHEST_POINT = 32767          # decimetres from the corner of the tile

AROUND_PLACE, AROUND_VIEW = 60, 45      # metres around the places of the guide where nothing is added
LEAST_AROUND, BEYOND = 25, 15   # the same for the list in hand_made.py: smallest radius, and what is added

# The photo is hazy and greenish. Brightness of the materials in it, and what they have in the game:
# from dark to light stone, cement and white membrane on roofs, and soil, straw and crops on the ground.
ROOFS_IN_PHOTO = np.array([[50, 55, 42], [153, 158, 140], [175, 179, 162], [203, 207, 195], [219, 222, 213]], float)
ROOFS_IN_GAME = np.array([[34, 32, 28], [128, 118, 101], [186, 175, 154], [221, 214, 200], [240, 237, 230]], float)
GROUND_IN_PHOTO = np.array([[40, 46, 34], [77, 89, 67], [114, 118, 95], [147, 150, 130], [168, 171, 154]], float)
GROUND_IN_GAME = np.array([[24, 26, 16], [63, 68, 38], [130, 119, 80], [180, 164, 125], [212, 199, 167]], float)
UNSEEN_GROUND = 150, 140, 110   # colour of the sea and of ground that is far from any seen

SMALLEST_SAMPLE = 17            # square metres of open ground that give a pixel of land.webp its colour
HEIGHT_STEP = 16                # metres between two heights in ground.bin.gz


def build(cache, out):
    """Write the seven map files to a folder."""
    out.mkdir(parents=True, exist_ok=True)
    original, fitted = original_maps(cache)
    islands = files.Islands(fitted/'islands.bin.gz')
    found = load_results(cache, squares_with_land(islands))
    guide = read_hand_made_houses(cache)['guide']
    hand = hand_made.circles(guide, AROUND_PLACE, AROUND_VIEW, LEAST_AROUND, BEYOND)
    hand_areas = STRtree([Point(x, z).buffer(radius) for x, z, radius in hand])

    palette = roof_colours(found)
    footprints = Footprints(islands, palette, hand_areas)
    for square in found:
        footprints.settle(square['houses'])
    footprints.add_missing(keep_apart([house for square in found for house in square['missing']]))
    data, roofs = footprints.finish(files.unpack(original/'islands.bin.gz'))
    files.pack(out/'islands.bin.gz', data)
    files.write_roofs(out/'roofs.bin.gz', len(data), palette, roofs)
    files.write_ground(out/'ground.bin.gz', ground_heights(found, islands.ground, hand))
    files.write_land(out/'land.webp', land_colours(found))
    _, mapped_pools = read_openstreetmap(cache)
    plots = pools_and_gardens(found, mapped_pools, islands, hand_areas)
    files.pack(out/'streets.bin.gz', with_plots(files.unpack(original/'streets.bin.gz'), plots))
    files.write_canopy(out/'canopy.bin.gz', trees(found, islands))
    shutil.copyfile(original/'districts.json.gz', out/'districts.json.gz')
    # The roads are back where they were mapped. Now they are fitted between the new houses.
    fit_streets(out)


def load_results(cache, squares):
    missing = [square_name(square) for square in squares if not result_path(cache, square).exists()]
    if missing:
        sys.exit(f'{len(missing)} of {len(squares)} squares are not compared yet: {" ".join(missing)}')
    return [pickle.loads(result_path(cache, square).read_bytes()) for square in squares]


def keep_apart(houses):
    """Give every missing house its own ground. The first one keeps what two of them share.

    Blocks drawn around two raised patches can overlap. And where the margin of a square cuts a very large
    patch, the next square may cut its houses along other lines.
    """
    outlines = [house[0] for house in houses]
    index = STRtree(outlines)
    apart = []
    for number, (outline, *seen) in enumerate(houses):
        earlier = [outlines[i] for i in index.query(outline, predicate='intersects') if i < number]
        in_the_way = [other for other in earlier if other.intersection(outline).area > 1]
        pieces = solid(outline.difference(unary_union(in_the_way)), SMALLEST_REST) if in_the_way else [outline]
        apart += [(piece, *seen) for piece in pieces]
    return apart


def is_in(areas, shape):
    return len(areas.query(shape, predicate='intersects')) > 0


# ---------- colours ----------

def without_haze(colours, in_photo, in_game):
    colours = np.asarray(colours, float)
    return np.stack([np.interp(colours[..., band], in_photo[:, band], in_game[:, band]) for band in range(3)], -1)


def roof_colours(found):
    """Sixteen colours that are typical for the roofs, from dark to light."""
    houses = [house for square in found for house in square['houses']]
    seen = [house['colour'] for house in houses if house.get('built', 0) > STANDS_FOR_SURE and house['area'] > 25]
    seen += [colour for house in houses for _, metres, colour, _ in house.get('parts', []) if metres]
    palette, _ = kmeans2(without_haze(seen, ROOFS_IN_PHOTO, ROOFS_IN_GAME), 16, seed=4, minit='++')
    return palette[np.argsort(palette.sum(1))]


def land_colours(found):
    """The colour of the open ground every 12 m. Gaps up to 60 m take the nearest colour."""
    seen = np.concatenate([square['land'] for square in found])
    pixels = seen[:, 0].astype(int)
    sums, used = np.zeros((files.LAND_ROWS*files.LAND_COLUMNS, 3)), np.zeros(files.LAND_ROWS*files.LAND_COLUMNS)
    np.add.at(sums, pixels, seen[:, 1:4])
    np.add.at(used, pixels, seen[:, 4])
    known = used > SMALLEST_SAMPLE
    colours = np.zeros_like(sums)
    colours[known] = without_haze(sums[known]/used[known][:, None], GROUND_IN_PHOTO, GROUND_IN_GAME)
    colours = colours.reshape(files.LAND_ROWS, files.LAND_COLUMNS, 3)
    distance, nearest = ndimage.distance_transform_edt(~known.reshape(colours.shape[:2]), return_indices=True)
    return np.where((distance <= 5)[..., None], colours[nearest[0], nearest[1]], UNSEEN_GROUND)


# ---------- houses ----------

class Footprints:
    """The records of islands.bin.gz. Old ones keep their place, because it is the number of the building."""

    def __init__(self, islands, palette, hand_areas):
        self.islands, self.data = islands, islands.data
        self.palette, self.hand_areas = palette, hand_areas
        self.roofs = {}         # byte offset: metres, or 0 when the map knows better, and look
        self.added = collections.defaultdict(list)      # tile: record, metres and look of its new houses
        self.count = collections.Counter()

    def settle(self, houses):
        """Decide about houses of the map."""
        for house in houses:
            if house['protected'] or house['beside_hand_made']:
                self.settle_beside_hand_made(house)
            elif house['kind'] in files.KEPT_WHOLE:
                self.count['churches, greenhouses and open roofs kept'] += 1
            elif house['mapped']:
                self.settle_mapped(house)
            else:
                self.settle_detected(house)

    def add_missing(self, houses):
        for outline, metres, colour, panels, green in houses:
            centre = outline.centroid
            if is_in(self.hand_areas, outline) or green > .4 or self.islands.shore(centre.x, centre.y) < 2:
                self.count['missing on the map, not used'] += 1
            else:
                self.add(outline, 0, metres, self.look(colour, panels))
                self.count['missing on the map, added'] += 1

    def settle_beside_hand_made(self, house):
        """The outline stays. A protected house only gets its colour from the air."""
        self.count['beside or in places built by hand'] += 1
        if house['kind'] in files.KEPT_WHOLE:
            return
        measurable = house.get('built', 0) > STANDS_FOR_SURE and not house['protected']
        if 'parts' in house:
            self.replace_by_parts(house)
        elif measurable and not house['mapped_metres']:
            self.note_roof(house, house['metres'])
        elif measurable or house.get('metres', 0) > 2:
            self.note_roof(house, 0)

    def settle_mapped(self, house):
        """OpenStreetMap is right about the outline, and about what was built after the survey."""
        if 'parts' in house:
            self.replace_by_parts(house)
        elif house.get('built', 0) >= STANDS:
            self.note_roof(house, self.metres_of(house))
            self.set_height_unknown(house['offset'])
            self.count['measured'] += 1
        elif 'built' not in house or house['year'] >= SURVEY_YEAR or house['mapped_metres']:
            self.count['newer than the survey'] += 1
        elif house['area'] < 60:
            self.leave_out(house['offset'])
            self.count['small and gone'] += 1
        else:
            self.count['flat, but mapped'] += 1

    def settle_detected(self, house):
        """A satellite outline is only right where something stands, or where a bright roof is newer than the laser."""
        if 'parts' in house:
            self.replace_by_parts(house)
            return
        self.leave_out(house['offset'])
        if house.get('built', 0) >= STANDS:
            for outline in house['outlines']:
                self.add(outline, house['kind'], house['metres'], self.look(house['colour'], house['panels']))
                self.count['satellite outlines moved'] += 1
        elif 'colour' in house and house['area'] >= 110 and np.mean(house['colour']) > 92 and house['green'] < .45:
            for outline in house['outlines']:
                self.add(outline, house['kind'], 0, self.look(house['colour'], 0))
                self.count['satellite outlines newer than the survey'] += 1
        else:
            self.count['false satellite outlines'] += 1

    def metres_of(self, house):
        """The laser's height, unless the map says that something taller was built since."""
        mapped = house['storeys']*STOREY or house['mapped_metres']
        if house['year'] > SURVEY_YEAR and mapped > house['metres']+TALLER_SINCE:
            self.count['built higher since the survey'] += 1
            return mapped
        return house['metres']

    def note_roof(self, house, metres):
        self.roofs[house['offset']] = metres, self.look(house['colour'], house['panels'])

    def look(self, colour, panels):
        """The nearest colour of the palette, and two bits for the solar panels."""
        colour = without_haze(colour, ROOFS_IN_PHOTO, ROOFS_IN_GAME)
        nearest = int(np.argmin(((colour-self.palette)**2).sum(1)))
        if panels > MANY_PANELS:
            return nearest | MANY_PANELS_BITS
        return nearest | SOME_PANELS_BITS if panels > SOME_PANELS else nearest

    def replace_by_parts(self, house):
        self.leave_out(house['offset'])
        self.count['blocks cut'] += 1
        for outline, metres, colour, panels in house['parts']:
            if metres:
                self.add(outline, house['kind'], metres, self.look(colour, panels))
                self.count['houses from blocks'] += 1

    def leave_out(self, offset):
        """The record keeps its length, so that all others keep their place."""
        count = int.from_bytes(self.data[offset+3:offset+5], 'little')
        self.data[offset:offset+5+4*count] = files.record_bytes(files.REPLACED, 0, np.zeros((count, 2)))

    def set_height_unknown(self, offset):
        """The game then takes the height from roofs.bin.gz."""
        self.data[offset+1:offset+3] = bytes(2)

    def add(self, outline, kind, metres, look):
        outline = outline.simplify(.25)
        tile, points = files.to_tile(outline.exterior.coords[:-1])
        if len(points) >= 3 and outline.area >= SMALLEST_HOUSE and abs(points).max() < FARTHEST_POINT:
            self.added[tile].append((files.record_bytes(kind, 0, points), metres, look))

    def finish(self, original):
        """The new content of islands.bin.gz, and the roofs by their place in it."""
        self.put_roads_back(original)
        # New houses follow the old ones in tiles of their own, before the land use overlay.
        overlay = next(at-8 for column, _, at, _ in files.tiles(self.data, self.islands.first_record) if column < 0)
        data = bytearray(self.data[:overlay])
        for tile, houses in sorted(self.added.items()):
            data += files.tile_bytes(*tile, b'')
            size_at = len(data)-4
            for record, metres, look in houses:
                self.roofs[len(data)] = metres, look
                data += record
            data[size_at:size_at+4] = (len(data)-size_at-4).to_bytes(4, 'little')
        data += self.data[overlay:]
        # The ground has a file of its own now. The bytes stay, for the places of the records.
        ground = self.islands.ground.size
        data[4:4+ground] = bytes(ground)
        for what, number in self.count.items():
            print(f'{number:7} {what}')
        return data, self.roofs

    def put_roads_back(self, original):
        """Roads return to where they were mapped. What the first fitting left out stays out."""
        for record in self.islands.records:
            if original[record.at] == files.ROAD:
                self.data[record.at:record.end] = original[record.at:record.end]
            elif self.data[record.at] == files.LEFT_OUT:
                self.data[record.at] = files.REPLACED


# ---------- ground ----------

def ground_heights(found, coarse, hand):
    """Heights every 16 m in half metres. Around places built by hand the old ground of the game stays."""
    rows, columns = (coarse.shape[0]-1)*2+1, (coarse.shape[1]-1)*2+1
    old = ndimage.zoom(coarse.astype(float), (rows/coarse.shape[0], columns/coarse.shape[1]), order=1)
    seen = measured_ground(found, rows, columns)
    distance, nearest = ndimage.distance_transform_edt(np.isnan(seen), return_indices=True)
    new = np.where(distance <= 6, seen[tuple(nearest)], old)
    new = old + (new-old)*away_from(hand, rows, columns)
    half_metres = np.rint(np.clip(new, 0, 254)*2).astype(int)
    half_metres[(new < .3) & (distance > 6)] = 0
    return half_metres


def measured_ground(found, rows, columns):
    """The heights of the survey, each shared among the four points around it. NaN where there are too few."""
    heights = np.concatenate([square['ground'] for square in found])
    across, down = (heights[:, 0]-files.FAR_WEST)/HEIGHT_STEP, (heights[:, 1]-files.FAR_NORTH)/HEIGHT_STEP
    left, top = np.floor(across).astype(int), np.floor(down).astype(int)
    sums, weights = np.zeros((rows, columns)), np.zeros((rows, columns))
    for right in (0, 1):
        for below in (0, 1):
            weight = (1-abs(across-left-right))*(1-abs(down-top-below))
            column, row = left+right, top+below
            inside = (column < columns) & (row < rows) & (column >= 0) & (row >= 0)
            np.add.at(sums, (row[inside], column[inside]), (weight*heights[:, 2])[inside])
            np.add.at(weights, (row[inside], column[inside]), weight[inside])
    return np.where(weights > .2, sums/np.maximum(weights, 1e-6), np.nan)


def away_from(hand, rows, columns):
    """0 at the places built by hand, 1 far from them, with a smooth change over 110 m."""
    z, x = np.mgrid[0:rows, 0:columns]
    x, z = x*HEIGHT_STEP + files.FAR_WEST, z*HEIGHT_STEP + files.FAR_NORTH
    away = np.ones((rows, columns))
    for hand_x, hand_z, radius in hand:
        distance = np.hypot(x-hand_x, z-hand_z)
        ramp = np.clip((distance-radius-10)/110, 0, 1)
        away = np.minimum(away, ramp*ramp*(3-2*ramp))
    return away


# ---------- pools, gardens and trees ----------

def pools_and_gardens(found, mapped_pools, islands, hand_areas):
    """Records for streets.bin.gz by tile. Pools come from OpenStreetMap, and from the photo where it has none."""
    index = STRtree(mapped_pools)
    seen = [pool for square in found for pool, rise in square['pools']
            if 12 <= pool.area <= 450 and rise < 1.5 and islands.shore(pool.centroid.x, pool.centroid.y) > 6
            and not is_in(index, pool.buffer(1))]
    gardens = [garden for square in found for garden in square['gardens']]
    print(f'{len(mapped_pools)} pools mapped and {len(seen)} seen, {len(gardens)} gardens')
    plots = collections.defaultdict(bytearray)
    outlines = [(files.POOL, pool.simplify(.4)) for pool in mapped_pools+seen if not is_in(hand_areas, pool)]
    outlines += [(files.GARDEN, garden) for garden in gardens if not is_in(hand_areas, garden)]
    for kind, outline in outlines:
        tile, points = files.to_tile(outline.exterior.coords[:-1])
        if len(points) >= 3 and abs(points).max() < FARTHEST_POINT:
            plots[tile] += files.record_bytes(kind, 0, points)
    return plots


def with_plots(streets, plots):
    """The street details with the plots of each tile behind them."""
    plots = dict(plots)
    data = bytearray()
    for column, row, at, end in files.tiles(streets):
        data += files.tile_bytes(column, row, streets[at:end] + plots.pop((column, row), b''))
    for tile, content in plots.items():
        data += files.tile_bytes(*tile, content)
    return data


def trees(found, islands):
    """All trees along the streets and fewer in the open land, up to the number that phones can hold."""
    seen = np.concatenate([square['trees'] for square in found])
    streets = STRtree([LineString(record.metres) for record in islands.records
                       if record.kind == files.ROAD and len(record.pts) > 1])
    nearest, distance = streets.query_nearest([Point(x, z) for x, z in seen[:, :2]],
                                              return_distance=True, all_matches=False)
    to_street = np.full(len(seen), np.inf)
    to_street[nearest[0]] = distance
    radius, number = seen[:, 3], np.arange(len(seen))
    keep = (to_street < 26) & (radius > 1.6)
    keep |= (to_street < 120) & (number % 3 == 0) & (radius > 2)
    keep |= (number % 6 == 0) & (radius > 2.6)
    print(f'{keep.sum()} of {len(seen)} trees kept')
    return [(x, z, min(14, max(3, round(height*.92)))) for x, z, height in seen[keep, :3]]
