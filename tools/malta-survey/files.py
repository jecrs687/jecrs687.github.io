"""The map files in public/world/malta. Every format is read and written here; README.md has them in a table.

Places are game metres: x to the east, z to the south. In the files they are whole decimetres from the
corner of a tile of 1024 m, and each point of an outline is stored as the step from the point before it.
"""
import gzip
import itertools
import struct

import numpy as np
from PIL import Image

TILE = 1024                     # metres
TILE_DM = TILE*10               # the same in decimetres
FAR_WEST, FAR_NORTH = 9216, -1024       # game metres of the first ground height and of the corner of land.webp

# What a record is. Everything below 100 is a building.
CHURCH, GREENHOUSE, ROOF_ONLY = 3, 9, 10
KEPT_WHOLE = CHURCH, GREENHOUSE, ROOF_ONLY       # these the survey does not cut or measure
ROAD = 100
BUILT_UP = 102                  # built-up land in the land use overlay
POOL = 121
GARDEN = 122
REPLACED = 254                  # left out: the survey put other houses in its place
LEFT_OUT = 255                  # left out by fit-malta-streets.py: a ship, a house on a street, a lane in a block

LAND_STEP = 12                  # metres between two pixels of land.webp
LAND_ROWS, LAND_COLUMNS = 43008//LAND_STEP, 46080//LAND_STEP
LAND_QUALITY = 48               # of the WebP picture, out of 100


def game_metres(longitude, latitude):
    return 10000 + (longitude-14.15)*90200, (36.1-latitude)*111000


def degrees(x, z):
    return 14.15 + (x-10000)/90200, 36.1 - z/111000


def unpack(path):
    return bytearray(gzip.decompress(path.read_bytes()))


def pack(path, data):
    path.write_bytes(gzip.compress(bytes(data), compresslevel=9, mtime=0))
    print(f'{path.name}: {path.stat().st_size} bytes')


# ---------- tiles and records: islands.bin.gz, streets.bin.gz, canopy.bin.gz ----------

def tiles(data, at=0):
    """Column, row, first byte and end of every tile. The land use overlay has negative columns."""
    while at < len(data):
        column, row, size = struct.unpack_from('<hhI', data, at)
        at += 8
        yield column, row, at, at+size
        at += size


def tile_bytes(column, row, content):
    return struct.pack('<hhI', column, row, len(content)) + content


def to_tile(outline):
    """The tile of the first point, and all points in decimetres from the corner of that tile."""
    points = np.rint(np.array(outline)*10).astype(int)
    column, row = (points[0]//TILE_DM).tolist()
    return (column, row), points - [column*TILE_DM, row*TILE_DM]


def record_bytes(kind, value, points):
    """One feature. A step beyond 16 bits wraps around, and wraps back when the steps are added up."""
    points = np.asarray(points)
    assert abs(points).max() < 32768
    steps = np.diff(points.astype('<i2'), axis=0, prepend=np.zeros((1, 2), '<i2'))
    return struct.pack('<BHH', kind, value, len(points)) + steps.tobytes()


class Record:
    """One feature: its place in the file and its points in decimetres."""
    __slots__ = ('at', 'tile', 'kind', 'value', 'pts')

    def __init__(self, data, at, tile):
        self.at, self.tile = at, tile
        self.kind, self.value, count = struct.unpack_from('<BHH', data, at)
        steps = np.frombuffer(data, '<i2', 2*count, at+5).reshape(-1, 2)
        self.pts = np.cumsum(steps, axis=0, dtype='<i2') + np.array(tile, np.int32)*TILE_DM

    @property
    def end(self):
        return self.at + 5 + 4*len(self.pts)

    @property
    def metres(self):
        corner = np.array(self.tile)
        return corner*TILE + (self.pts - corner*TILE_DM)/10

    def write(self, data):
        """Put the record back in its place. One that is left out keeps its length, but not its points."""
        points = self.pts - np.array(self.tile, np.int32)*TILE_DM
        if self.kind >= REPLACED:
            points = np.zeros_like(points)
        data[self.at:self.end] = record_bytes(self.kind, self.value, points)


def records(data, at=0):
    found = []
    for column, row, start, end in tiles(data, at):
        while start < end:
            record = Record(data, start, (abs(column), row))
            found.append(record)
            start = record.end
    return found


# ---------- islands.bin.gz: an old height grid, the coast, then the records ----------

def coast_tiles(data):
    """The tiles with the distance to the shore, and the byte where the records begin."""
    rows, columns = struct.unpack_from('<HH', data)
    at = 4 + rows*columns
    count, = struct.unpack_from('<H', data, at)
    coast = list(itertools.islice(tiles(data, at+2), count))
    return coast, coast[-1][-1]


class Islands:
    def __init__(self, path):
        self.data = unpack(path)
        self.coast, self.first_record = coast_tiles(self.data)
        self.records = records(self.data, self.first_record)
        self.shores = {(column, row): (start, end) for column, row, start, end in self.coast}

    @property
    def ground(self):
        """Whole metres every 32 m. Only the map before the survey has them, ground.bin.gz replaces them."""
        rows, columns = struct.unpack_from('<HH', self.data)
        return np.frombuffer(self.data, np.uint8, rows*columns, 4).reshape(rows, columns)

    def shore(self, x, z):
        """Metres to the coast at the nearest point of its 4 m grid: 30 at most, negative in the sea."""
        column, row = int(x//TILE), int(z//TILE)
        if (column, row) not in self.shores:
            return -30
        start, end = self.shores[column, row]
        if start == end:
            return 30
        grid = np.frombuffer(self.data, np.int8, end-start, start).reshape(257, 257)
        across = min(256, int((x - column*TILE)/4 + .5))
        down = min(256, int((z - row*TILE)/4 + .5))
        return float(grid[down, across])


# ---------- the files that only the survey writes ----------

def write_roofs(path, islands_size, palette, roofs):
    """Height and look of the buildings, by the byte offset of their record in islands.bin.gz."""
    data = bytearray(struct.pack('<I', islands_size))
    data += bytes(np.clip(palette, 0, 255).astype(np.uint8))
    last = 0
    for offset in sorted(roofs):
        metres, look = roofs[offset]
        step = offset - last
        data += struct.pack('<HBBB', step & 65535, step >> 16, min(255, round(metres)), look)
        last = offset
    pack(path, data)


def write_ground(path, half_metres):
    """Rows of steps from one height to the next. What one byte cannot hold at a cliff, the following steps catch up."""
    rows, columns = half_metres.shape
    steps = np.diff(half_metres, axis=1, prepend=0)
    for row in np.flatnonzero(abs(steps).max(axis=1) > 127):
        reached = 0
        for column in range(columns):
            step = min(127, max(-127, half_metres[row, column] - reached))
            steps[row, column] = step
            reached += step
    pack(path, struct.pack('<HH', rows, columns) + steps.astype(np.int8).tobytes())


def write_canopy(path, trees):
    """Trees as x, z and height in metres."""
    contents = {}
    for x, z, height in trees:
        column, row = int(x//TILE), int(z//TILE)
        place = round(10*(x - TILE*column)), round(10*(z - TILE*row))
        contents.setdefault((column, row), bytearray()).extend(struct.pack('<hhB', *place, height))
    pack(path, b''.join(tile_bytes(*tile, content) for tile, content in sorted(contents.items())))


def land_pixel(x, z):
    """The number of the pixel of land.webp at a place, counted row by row."""
    row, column = np.floor((z-FAR_NORTH)/LAND_STEP), np.floor((x-FAR_WEST)/LAND_STEP)
    return (row*LAND_COLUMNS + column).astype(int)


def write_land(path, colours):
    picture = Image.fromarray(np.clip(colours, 0, 255).astype(np.uint8))
    picture.save(path, quality=LAND_QUALITY, method=6)
    print(f'{path.name}: {path.stat().st_size} bytes')
