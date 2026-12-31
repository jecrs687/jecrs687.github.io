"""Cuts the outline of a block into the houses that the laser and the photo show."""
import numpy as np
from shapely import LineString, Polygon
from shapely.ops import split

NARROWEST_HOUSE = 5             # metres
FEWEST_PIXELS = 45              # square metres of roof on each side of a cut
DEEPEST = 11                    # cuts one after the other
CLEAR_JUMP = 1.9                # metres of height, or as much in brightness, between two roofs
CLEAR_GAIN = .75                # square metres by which a cut has to lower the variance
CLEAR_SHARE, CLEAR_SHARE_SMALL = .05, .12       # share of all differences that a clear cut explains
SMALL_BLOCK = 350               # square metres
LARGE_BLOCK = 420
UNEVEN = 1.5                    # metres, standard deviation of the heights
UNEVEN_SHARE = .02

BUILT = 2                       # metres above the ground
BUILT_SHARE = .45               # share of a part that has to be built; the rest is an open yard
WALL_SHARE = .02                # the same where the outer walls have to stay
WALL_HEIGHT = 3.                # metres of such a part when nothing higher stands there
ROOF_PERCENTILE = 60            # of the heights: above the parapet's shadow, below the tanks and stair heads
SMALLEST_HOLE = 4               # square metres; smaller ones are filled
OUTWARDS = 3                    # metres that the outermost cells reach beyond the pixels, so that nothing is lost


def direction(outline):
    """The direction that most of the outline shares, modulo a right angle: that of the party walls."""
    largest = max(getattr(outline, 'geoms', [outline]), key=lambda part: part.area)
    sides = np.diff(np.array(largest.exterior.coords), axis=0)
    lengths = np.hypot(*sides.T)
    angles = np.arctan2(sides[:, 1], sides[:, 0])
    return np.angle(np.sum(lengths*np.exp(4j*angles)))/4


def solid(shape, least=12):
    """The polygons of a shape that are large and compact enough for a house. `least` is in square metres."""
    pieces = [piece for part in getattr(shape, 'geoms', [shape]) if part.geom_type == 'Polygon'
              for piece in without_holes(part)]
    return [piece for piece in pieces if piece.area >= least and piece.area > piece.length*.55]


def without_holes(polygon):
    """The map files have no holes, so a house around a yard or another house is cut in two there."""
    holes = [Polygon(ring) for ring in polygon.interiors]
    large = [hole for hole in holes if hole.area >= SMALLEST_HOLE]
    if not large:
        return [Polygon(polygon.exterior)] if holes else [polygon]
    middle, angle = large[0].centroid, direction(polygon)
    across, down = polygon.length*np.cos(angle), polygon.length*np.sin(angle)
    line = LineString([(middle.x-across, middle.y-down), (middle.x+across, middle.y+down)])
    return [piece for half in split(polygon, line).geoms for piece in without_holes(half)]


def best_cut(places, signals):
    """The straight line across the block that explains most of the differences on its two sides.

    `places` are the pixels along and across the block, `signals` their height and brightness. Returns the
    gain, the axis, the place on it and the jump between the two sides, or None.
    """
    count = len(signals[0])
    best = None
    for axis, along in enumerate(places):
        first = along.min()
        if along.max()-first < 2*NARROWEST_HOUSE:
            continue
        metre = np.floor(along-first).astype(int)
        pixels = np.bincount(metre).astype(float)
        before = np.cumsum(pixels)[:-1]
        after = count-before
        gain, jump = 0, 0
        with np.errstate(divide='ignore', invalid='ignore'):
            for signal in signals:
                sums = np.bincount(metre, signal)
                left, total = np.cumsum(sums)[:-1], sums.sum()
                gain = gain + left*left/before + (total-left)**2/after - total*total/count
                jump = jump + (left/before - (total-left)/after)**2
        gain[:NARROWEST_HOUSE-1] = 0
        gain[max(0, len(pixels)-NARROWEST_HOUSE):] = 0
        gain[(before < FEWEST_PIXELS) | (after < FEWEST_PIXELS)] = 0
        gain = np.nan_to_num(gain)
        place = int(gain.argmax())
        if gain[place] > (best[0] if best else 0):
            best = gain[place], axis, first+place+1, jump[place]**.5
    return best


def is_worth_it(gain, jump, signals):
    count = len(signals[0])
    total = sum(((signal-signal.mean())**2).sum() for signal in signals)
    share = gain/total if total else 0
    clear_share = CLEAR_SHARE_SMALL if count < SMALL_BLOCK else CLEAR_SHARE
    if jump >= CLEAR_JUMP and gain/count >= CLEAR_GAIN and share >= clear_share:
        return True
    # A large block of uneven roofs is a row of houses, even where no single wall crosses all of it.
    return count > LARGE_BLOCK and signals[0].std() > UNEVEN and share >= UNEVEN_SHARE


def cut_apart(places, signals, pixels, cell, depth=0):
    """Cut again and again where the roofs jump. Returns the pixels and the cell of every part.

    A cell is (from, to) along the block and (from, to) across it. Neighbours meet in the line of the cut.
    """
    if depth >= DEEPEST or len(pixels) < 2*FEWEST_PIXELS:
        return [(pixels, cell)]
    here = [place[pixels] for place in places]
    roofs = [signal[pixels] for signal in signals]
    cut = best_cut(here, roofs)
    if cut is None or not is_worth_it(cut[0], cut[3], roofs):
        return [(pixels, cell)]
    _, axis, line, _ = cut
    before, after = list(cell), list(cell)
    before[axis] = cell[axis][0], line
    after[axis] = line, cell[axis][1]
    side = here[axis] < line
    return (cut_apart(places, signals, pixels[side], before, depth+1)
            + cut_apart(places, signals, pixels[~side], after, depth+1))


def cut_into_houses(square, outline, rows, columns, heights, angle, keep_walls=False):
    """The houses of a block as (outline, their pixels, metres). Open yards have 0 metres.

    `rows` and `columns` are the pixels of the block and `angle` is the direction of its party walls. With
    `keep_walls` a part at the edge of the block stays a house even if hardly anything stands there.
    """
    x, z = square.frame*(columns+.5, rows+.5)
    centre = outline.centroid
    cosine, sine = np.cos(angle), np.sin(angle)
    along = cosine*(x-centre.x) + sine*(z-centre.y)
    across = -sine*(x-centre.x) + cosine*(z-centre.y)
    whole = [(places.min()-OUTWARDS, places.max()+OUTWARDS) for places in (along, across)]
    parts = cut_apart((along, across), (heights, square.shade[rows, columns]), np.arange(len(rows)), whole)
    houses = []
    for part, ((left, right), (top, bottom)) in parts:
        corners = [(centre.x + cosine*u - sine*v, centre.y + sine*u + cosine*v)
                   for u, v in ((left, top), (right, top), (right, bottom), (left, bottom))]
        house = Polygon(corners).intersection(outline)
        at_wall = keep_walls and house.distance(outline.boundary) < .3
        houses.append((house, part, house_height(heights[part], at_wall)))
    return houses


def house_height(heights, at_wall):
    built = heights >= BUILT
    if built.mean() > (WALL_SHARE if at_wall else BUILT_SHARE):
        return float(np.percentile(heights[built], ROOF_PERCENTILE))
    return WALL_HEIGHT if at_wall else 0.
