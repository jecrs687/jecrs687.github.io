"""Compares every building of the map with the aerial photo and the laser heights of 2018.

The result of each square goes to compared/<east>-<north>.pkl in the cache, a dictionary with
    houses    those of the map, see seen_of_house()
    missing   houses that the map does not have: outline, metres, colour, share of solar panels, share of green
    pools, trees, gardens, land, ground     see surroundings.py
"""
from multiprocessing import get_context
import pickle
import sys

from affine import Affine
import numpy as np
from rasterio.features import rasterize, shapes
from scipy import ndimage
from shapely import STRtree, unary_union
from shapely.affinity import rotate
from shapely.geometry import shape

import files
from houses import BUILT, ROOF_PERCENTILE, cut_into_houses, direction, solid
from known import KnownMap
from original import original_maps
from shift import load_shifts, score_blocks
from squares import Square, is_complete, square_name, squares_with_land
from surroundings import find_gardens, find_pools, find_trees, ground_heights, open_ground

HIGHEST = 60                    # metres; more is a crane or a mast
GREEN = .07                     # excess of green, as a share of the brightness: plants
FEWEST_PIXELS = 8               # a smaller footprint cannot be judged
SMALLEST_BLOCK = 130            # square metres; smaller footprints are one house
LEAST_BUILT = .3                # share of a block that has to stand before it is cut
SMALLEST_MISSING = 38           # square metres
LARGE_MISSING = 4000            # square metres
NEIGHBOURS = 35                 # metres to the houses that give a missing one its direction

# Set in every worker process.
cache = known = None


def compare(folder, processes, chosen=()):
    """Survey the squares that have no result yet, or only the chosen ones, done or not."""
    _, fitted = original_maps(folder)
    squares = squares_with_land(files.Islands(fitted/'islands.bin.gz'))
    refuse_a_part(folder, squares)
    known_map = KnownMap(folder, fitted)
    known_map.move_outlines(load_shifts(folder, lambda: in_parallel(blocks_of, squares, processes, folder, known_map)))
    (folder/'compared').mkdir(exist_ok=True)
    todo = chosen or [square for square in squares if not result_path(folder, square).exists()]
    print(len(todo), 'squares to compare')
    for square, result in zip(todo, in_parallel(survey, todo, processes, folder, known_map)):
        result_path(folder, square).write_bytes(pickle.dumps(result))
        cut = sum('parts' in house for house in result['houses'])
        print(square_name(square), len(result['houses']), 'houses,', cut, 'of them cut,',
              len(result['missing']), 'missing on the map')


def refuse_a_part(folder, squares):
    """The shift of the satellite outlines is measured once for the whole country. With squares missing it is wrong."""
    missing = [square_name(square) for square in squares if not is_complete(folder, square)]
    if missing:
        sys.exit(f'{len(missing)} of {len(squares)} squares are missing: {" ".join(missing)}\n'
                 'Run the download step until it has all of them.')


def result_path(folder, square):
    return folder/'compared'/f'{square_name(square)}.pkl'


def in_parallel(work, squares, processes, folder, known_map):
    """Results in the order of the squares. Forked workers share the map instead of loading it again."""
    with get_context('fork').Pool(processes, start_worker, (folder, known_map)) as pool:
        yield from pool.imap(work, squares)


def start_worker(folder, known_map):
    global cache, known
    cache, known = folder, known_map


def blocks_of(place):
    return score_blocks(cache, known, place)


def survey(place):
    square = Square(cache, place)
    area = Area(square)
    taken = square.draw([outline.buffer(1.2) for outline in area.outlines.values()]
                        + [street.buffer(.6) for street in area.streets.shapes]) > 0
    return dict(houses=houses_of_map(area), missing=missing_houses(area, taken), pools=find_pools(square),
                trees=find_trees(square, taken), gardens=find_gardens(square, known, taken),
                land=open_ground(square), ground=ground_heights(square))


class Area:
    """The houses and streets of the map in and around a square.

    Satellite outlines give way to the outlines of OpenStreetMap and to the streets, also in the margin, so
    that the neighbours of the square see the same.
    """

    def __init__(self, square):
        self.square = square
        near = known.house_index.query(square.whole)
        self.streets = Layer([known.streets[i] for i in known.street_index.query(square.whole)])
        settled = Layer([known.outlines[i] for i in near if known.houses[i].stays])
        self.outlines = {i: known.outlines[i] if known.houses[i].stays
                         else self.streets.cut_from(settled.cut_from(known.outlines[i])) for i in near}
        self.houses = Layer(list(self.outlines.values()))
        self.own = [i for i in near if known.squares[i] == square.place]


class Layer:
    """Shapes that others must not cover."""

    def __init__(self, shapes_):
        self.shapes, self.index = shapes_, STRtree(shapes_)

    def cut_from(self, outline):
        hit = self.index.query(outline, predicate='intersects')
        return outline.difference(unary_union([self.shapes[i] for i in hit])) if len(hit) else outline


# ---------- the houses of the map ----------

def houses_of_map(area):
    square = area.square
    numbers = square.draw([area.outlines[i] for i in area.own], list(range(1, len(area.own)+1))).ravel()
    order = numbers.argsort(kind='stable')
    ends = np.cumsum(np.bincount(numbers, minlength=len(area.own)+1))[:-1]
    smooth = ndimage.median_filter(square.rise, 3).ravel()
    return [seen_of_house(square, known.houses[i], area.outlines[i], pixels, smooth)
            for i, pixels in zip(area.own, np.split(order, ends)[1:])]


def seen_of_house(square, house, outline, pixels, smooth):
    """What the map knows of a house and what the survey saw there. Of a tiny one the survey sees nothing."""
    seen = dict(offset=house.offset, kind=house.kind, mapped_metres=house.metres, mapped=house.mapped,
                year=house.year, storeys=house.storeys, protected=house.protected,
                beside_hand_made=house.beside_hand_made)
    if not house.mapped:
        seen['outlines'] = solid(outline, 10)       # moved into place
    if len(pixels) < FEWEST_PIXELS:
        return seen
    rise = square.rise.ravel()[pixels]
    built = rise >= BUILT
    seen['area'] = outline.area
    seen['built'] = float(built.mean())             # shares of the footprint
    seen['green'] = float((square.green.ravel()[pixels] > GREEN).mean())
    seen['metres'] = float(np.percentile(rise[built], ROOF_PERCENTILE)) if built.any() else 0.
    seen['colour'], seen['panels'] = square.look(pixels)
    can_be_cut = not house.protected and house.kind not in files.KEPT_WHOLE
    if can_be_cut and outline.area >= SMALLEST_BLOCK and built.mean() > LEAST_BUILT:
        rows, columns = np.unravel_index(pixels, square.rise.shape)
        parts = cut_into_houses(square, outline, rows, columns, np.clip(smooth[pixels], 0, HIGHEST),
                                direction(outline), keep_walls=house.beside_hand_made)
        if len(parts) > 1:                          # the houses of a block: outline, metres, colour, panels
            seen['parts'] = [(piece, metres, *square.look(pixels[part]))
                             for cut_out, part, metres in parts for piece in solid(cut_out)]
    return seen


# ---------- houses that are missing on the map ----------

def missing_houses(area, taken):
    """Houses on what is raised like a roof and neither a house nor a street on the map."""
    square = area.square
    raised = ndimage.binary_opening(square.roofs & ~taken, iterations=1)
    raised = ndimage.binary_opening(raised, np.ones((4, 4)))
    labels, count = ndimage.label(raised)
    pixels = np.bincount(labels.ravel())
    found = []
    for label, window in enumerate(ndimage.find_objects(labels), 1):
        if pixels[label] >= SMALLEST_MISSING and square.reaches(window):
            found += houses_on(area, labels, label, window, pixels[label])
    # Asked for every house and not for the whole patch, because the margin can cut a large patch.
    return [house for house in found if square.owns(house[0])]


def houses_on(area, labels, label, window, size):
    square = area.square
    top, left = window[0].start, window[1].start
    inside = labels[window] == label
    pieces = [shape(piece) for piece, _ in shapes(inside.astype('uint8'), mask=inside,
                                                  transform=square.frame*Affine.translation(left, top))]
    raised = max(pieces, key=lambda piece: piece.area)
    angle = direction_beside(area, raised)
    raised = raised.buffer(.6, join_style='mitre')
    if angle is None:
        angle = direction(raised.simplify(2))
    upright = rotate(raised, -np.degrees(angle), origin=raised.centroid).envelope
    block = rotate(upright, np.degrees(angle), origin=raised.centroid)
    rows, columns = block_pixels(square, block, window, size)
    heights = np.where(labels[rows, columns] == label, np.clip(square.rise[rows, columns], 0, HIGHEST), 0)
    pixels = np.ravel_multi_index((rows, columns), square.rise.shape)
    found = []
    for outline, part, metres in cut_into_houses(square, block, rows, columns, heights, angle):
        if not metres or (heights[part] >= BUILT).mean() < .6:
            continue
        green = float((square.green.ravel()[pixels[part]] > GREEN).mean())
        for piece in solid(area.streets.cut_from(area.houses.cut_from(outline)), 30):
            found.append((piece, metres, *square.look(pixels[part]), green))
    return found


def direction_beside(area, raised):
    """Missing houses stand square to their neighbours. Only a lonely one gives its own direction."""
    beside = [i for i in known.house_index.query(raised.buffer(NEIGHBOURS)) if known.houses[i].outline.area > 45]
    beside.sort(key=lambda i: area.outlines.get(i, known.houses[i].outline).distance(raised))
    if not beside:
        return None
    nearest = [known.houses[i].outline for i in beside[:3]]
    return np.angle(sum(outline.area*np.exp(4j*direction(outline)) for outline in nearest))/4


def block_pixels(square, block, window, size):
    """Rows and columns of the pixels in a block. A small one is drawn in its own window, which is much faster."""
    if size > LARGE_MISSING:
        return np.nonzero(square.draw([block]))
    top, left = window[0].start-3, window[1].start-3
    picture = rasterize([(block, 1)], (window[0].stop-top+3, window[1].stop-left+3),
                        transform=square.frame*Affine.translation(left, top))
    rows, columns = np.nonzero(picture)
    rows, columns = rows+top, columns+left
    inside = (rows >= 0) & (columns >= 0) & (rows < square.size) & (columns < square.size)
    return rows[inside], columns[inside]
