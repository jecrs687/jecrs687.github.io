"""What the photo and the laser show between the houses: pools, trees, gardens, open ground and its height."""
from affine import Affine
import numpy as np
from rasterio.features import shapes
from scipy import ndimage
from shapely import Polygon
from shapely.geometry import shape

import files
from squares import MARGIN, NO_HEIGHT, PHOTO, SIDE, read_layer

POOL_STEP = .5                  # metres between two pixels of the photo, half of what the rest works with
POOL_PIXELS = 48, 3200          # smallest and largest pool, 12 to 800 square metres
LEAFY = .058                    # excess of green, as a share of the brightness
TREE_HEIGHTS = 2.4, 24          # metres
SMALLEST_CROWN = 7              # square metres of leaves within 3 m of the top
GARDEN_GREEN = .056
SMALLEST_GARDEN = 110           # square metres
HEIGHT_STEP = 8                 # metres between two heights of the ground


def find_pools(square):
    """Bright blue-green water of the size of a swimming pool, with its height above the ground."""
    photo = read_layer(square.cache, PHOTO, square.place, POOL_STEP).astype(np.int16)
    red, green, blue = photo
    water = (blue > red+30) & (green > red+24) & (blue > 95) & (green > blue-28)
    water = ndimage.binary_opening(water, iterations=2)
    labels, _ = ndimage.label(water)
    pixels = np.bincount(labels.ravel())[labels]
    water = water & (pixels >= POOL_PIXELS[0]) & (pixels < POOL_PIXELS[1])
    pools = []
    for outline, _ in shapes(labels.astype('int32'), mask=water, transform=square.frame*Affine.scale(POOL_STEP)):
        pool = shape(outline)
        frame = pool.minimum_rotated_rectangle
        if not square.owns(pool) or pool.area < .55*frame.area:
            continue
        column, row = ~square.frame*(pool.centroid.x, pool.centroid.y)
        tidy = frame if pool.area > .74*frame.area else pool.buffer(.4).simplify(.7)
        pools.append((tidy, float(square.rise[int(row), int(column)])))
    return pools


def find_trees(square, taken):
    """Tops of single crowns: x, z, height and radius. `taken` marks the roofs and streets."""
    lowest, highest = TREE_HEIGHTS
    leafy = ndimage.uniform_filter(square.green, 3) > LEAFY
    leafy = leafy & (square.rise >= lowest) & (square.rise < highest) & ~taken
    surface = ndimage.gaussian_filter(square.rise, .9)
    rows, columns = np.nonzero(leafy & (ndimage.maximum_filter(surface, 5) == surface))
    crown = ndimage.uniform_filter(leafy.astype(np.float32), 7)[rows, columns]*49
    inside = (rows >= MARGIN) & (rows < MARGIN+SIDE) & (columns >= MARGIN) & (columns < MARGIN+SIDE)
    keep = inside & (crown > SMALLEST_CROWN)
    rows, columns, crown = rows[keep], columns[keep], crown[keep]
    x, z = square.frame*(columns+.5, rows+.5)
    return np.column_stack([x, z, square.rise[rows, columns], np.sqrt(crown/np.pi)]).astype(np.float32)


def find_gardens(square, known, taken):
    """Green plots on land that the land use map counts as built up. One that crosses the edge ends there."""
    built_up = square.draw([known.built_up[i] for i in known.built_up_index.query(square.whole)]) > 0
    free = built_up & ~taken
    green = (ndimage.uniform_filter(square.green, 5) > GARDEN_GREEN) & (square.light > 34) & free
    green = ndimage.binary_opening(green, iterations=2)
    green = ndimage.binary_closing(green, iterations=2) & free
    inside = np.zeros_like(green)
    inside[MARGIN:MARGIN+SIDE, MARGIN:MARGIN+SIDE] = True
    green &= inside
    gardens = []
    for outline, _ in shapes(green.astype('uint8'), mask=green, transform=square.frame):
        garden = shape(outline)
        if garden.area < SMALLEST_GARDEN:
            continue
        garden = Polygon(garden.exterior).simplify(1.6)
        if garden.geom_type == 'Polygon' and garden.area > 90:
            gardens.append(garden)
    return gardens


def open_ground(square):
    """What lies low and in the light: pixel of land.webp, sums of red, green and blue there, and how many metres."""
    low = (square.rise < 1.6) & (square.light > 62)
    rows, columns = np.nonzero(low[MARGIN:MARGIN+SIDE, MARGIN:MARGIN+SIDE])
    rows, columns = rows+MARGIN, columns+MARGIN
    x, z = square.frame*(columns+.5, rows+.5)
    number = files.land_pixel(x, z)
    pixels, which = np.unique(number, return_inverse=True)
    sums = [np.bincount(which, band[rows, columns]) for band in square.photo]
    return np.column_stack([pixels, *sums, np.bincount(which)])


def ground_heights(square):
    """x, z and height of the ground. The survey has whole metres, so the heights are smoothed."""
    known = (square.ground > 0) & (square.ground < NO_HEIGHT)
    weight = ndimage.gaussian_filter(known.astype(np.float32), 4)
    height = ndimage.gaussian_filter(np.where(known, square.ground, 0), 4)/np.maximum(weight, 1e-3)
    places = np.arange(MARGIN + HEIGHT_STEP//2, MARGIN+SIDE, HEIGHT_STEP)
    rows, columns = np.meshgrid(places, places, indexing='ij')
    x, z = square.frame*(columns+.5, rows+.5)
    enough = weight[rows, columns] > .35
    return np.column_stack([x[enough], z[enough], height[rows, columns][enough]]).astype(np.float32)
