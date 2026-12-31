"""The 2 km squares of the survey: the photo and the heights around one of them, on a grid of one metre."""
from affine import Affine
import numpy as np
import rasterio
from rasterio.enums import Resampling
from rasterio.features import rasterize
from rasterio.warp import transform
from scipy import ndimage
from shapely import box

import files

# The layers, by the names of the map service. Each has a folder of its own in the cache.
PHOTO, GROUND, HEIGHTS = 'ortho_2018', 'dtm_1m_2018', 'dsm_1m_2018'

UTM, WGS84 = 32633, 4326        # EPSG numbers: the squares follow UTM zone 33
FIRST_EAST, FIRST_NORTH = 425000, 3959000       # a corner of the grid of squares, UTM metres
SIDE = 2000                     # metres
MARGIN = 60                     # metres read around a square, for what stands across its edge
NO_HEIGHT = 255                 # the heights are whole metres in one byte

LOWEST_ROOF, HIGHEST_ROOF = 2.3, 70     # metres above the ground
GREENEST_ROOF = .068            # excess of green, as a share of the brightness
EVEN = .62                      # share of neighbours within a metre of the usual height; tree crowns have less
SHADE_PER_METRE = 17            # so much brighter counts like a metre higher when a block is cut
DARKEST_PANEL = 152             # a bluish pixel darker than this is a solar panel


def corners_of(x, z, side=SIDE):
    """The square that each place lies in, by its south-west corner. Smaller sides divide the squares evenly."""
    east, north = (np.array(metres) for metres in transform(WGS84, UTM, *files.degrees(x, z)))
    east = FIRST_EAST + (east-FIRST_EAST)//side*side
    north = FIRST_NORTH + (north-FIRST_NORTH)//side*side
    return list(zip(east.astype(int).tolist(), north.astype(int).tolist()))


def squares_with_land(islands):
    """Every square where a house or a road begins."""
    starts = np.array([record.metres[0] for record in islands.records if record.kind <= files.ROAD])
    return sorted(set(corners_of(*starts.T)))


def square_name(square):
    return '%d-%d' % square


def square_path(cache, layer, square):
    return cache/layer/f'{square_name(square)}.tif'


def is_complete(cache, square):
    return all(square_path(cache, layer, square).exists() for layer in (PHOTO, GROUND, HEIGHTS))


def game_frame(west, north, step):
    """From pixels of a picture that is north up in UTM to game metres."""
    pixels = Affine(step, 0, west, 0, -step, north)
    corners = [pixels*corner for corner in ((0, 0), (1000, 0), (0, 1000))]
    longitude, latitude = transform(UTM, WGS84, *zip(*corners))
    x, z = files.game_metres(np.array(longitude), np.array(latitude))
    return Affine((x[1]-x[0])/1000, (x[2]-x[0])/1000, x[0], (z[1]-z[0])/1000, (z[2]-z[0])/1000, z[0])


def read_layer(cache, layer, square, step=1.):
    """One layer of a square and its margin, put together from the files that touch it."""
    size = int(round((SIDE + 2*MARGIN)/step))
    west, north = square[0]-MARGIN, square[1]+SIDE+MARGIN
    bands = 3 if layer == PHOTO else 1
    picture = np.zeros((bands, size, size), np.uint8)
    for across in (-1, 0, 1):
        for up in (-1, 0, 1):
            path = square_path(cache, layer, (square[0]+across*SIDE, square[1]+up*SIDE))
            if not path.exists():
                continue
            with rasterio.open(path) as source:
                bounds = source.bounds
                left, right = max(bounds.left, west), min(bounds.right, west+size*step)
                top, bottom = min(bounds.top, north), max(bounds.bottom, north-size*step)
                if right-left < step or top-bottom < step:
                    continue
                columns = [int(round((edge-west)/step)) for edge in (left, right)]
                rows = [int(round((north-edge)/step)) for edge in (top, bottom)]
                part = source.read(out_shape=(bands, rows[1]-rows[0], columns[1]-columns[0]),
                                   window=rasterio.windows.from_bounds(left, bottom, right, top, source.transform),
                                   resampling=Resampling.average if bands == 3 else Resampling.nearest)
                picture[:, rows[0]:rows[1], columns[0]:columns[1]] = part
    return picture if bands == 3 else picture[0]


class Square:
    """One square with its margin.

    `place` is its south-west corner in UTM metres. `frame` leads from its pixels, one metre each, to game
    metres.
    """

    def __init__(self, cache, place):
        self.cache, self.place = cache, place
        self.size = SIDE + 2*MARGIN
        self.frame = game_frame(place[0]-MARGIN, place[1]+SIDE+MARGIN, 1.)
        self.whole = box(*(self.frame*(0, 0)), *(self.frame*(self.size, self.size)))
        self.read_heights()
        self.read_photo()
        self.find_roofs()

    def read_heights(self):
        surface = read_layer(self.cache, HEIGHTS, self.place).astype(np.float32)
        self.ground = read_layer(self.cache, GROUND, self.place).astype(np.float32)
        self.unknown = (surface <= 0) | (surface >= NO_HEIGHT) | (self.ground >= NO_HEIGHT)
        self.rise = np.where(self.unknown, 0, surface-self.ground)

    def read_photo(self):
        self.photo = read_layer(self.cache, PHOTO, self.place).astype(np.float32)
        red, green, blue = self.photo
        self.light = self.photo.mean(0)
        self.green = (2*green-red-blue)/(red+green+blue+1)
        # Brightness on the scale of the heights, without the small things on the roofs.
        self.shade = np.clip(ndimage.median_filter(self.light, 5), 60, 215)/SHADE_PER_METRE

    def find_roofs(self):
        """Mark what is raised, even and not green."""
        usual = np.abs(self.rise-ndimage.median_filter(self.rise, 5)) <= 1
        evenness = ndimage.uniform_filter(usual.astype(np.float32), 5)
        greenness = ndimage.uniform_filter(self.green, 5)
        self.roofs = ((self.rise >= LOWEST_ROOF) & (self.rise < HIGHEST_ROOF) & (greenness < GREENEST_ROOF)
                      & (evenness > EVEN) & ~self.unknown)

    def owns(self, shape):
        """Is the middle of the shape in the square itself? Its neighbours see the shape too, in their margins.

        This is decided in pixels, because the squares are slightly turned against the game: with boxes in
        game metres some houses at the edges would be in two squares and others in none.
        """
        column, row = ~self.frame*(shape.centroid.x, shape.centroid.y)
        return MARGIN <= column < MARGIN+SIDE and MARGIN <= row < MARGIN+SIDE

    @staticmethod
    def reaches(window):
        """Is any part of a window of the picture in the square itself?"""
        return all(part.start < MARGIN+SIDE and part.stop > MARGIN for part in window)

    def draw(self, shapes, values=None):
        """A picture of the shapes, filled with their values or with ones."""
        filled = [(shape, value) for shape, value in zip(shapes, values or [1]*len(shapes)) if not shape.is_empty]
        if not filled:
            return np.zeros((self.size, self.size), np.int32)
        return rasterize(filled, (self.size, self.size), transform=self.frame, dtype='int32')

    def look(self, pixels):
        """The colour of the sunlit part of a roof, and the share of solar panels on it."""
        light = self.light.ravel()[pixels]
        sunny = pixels[light >= np.percentile(light, 45)]
        red, green, blue = (band.ravel() for band in self.photo)
        colour = [float(np.median(band[sunny])) for band in (red, green, blue)]
        panels = (blue[pixels] > red[pixels]+5) & (light < DARKEST_PANEL)
        return colour, float(panels.mean())
