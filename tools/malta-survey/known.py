"""What the map knew before the survey: houses, streets and built-up land, and which houses must stay as they are."""
import json
import pickle
import sys
from typing import NamedTuple

import numpy as np
import shapely
from shapely import LineString, Polygon, STRtree, box
from shapely.affinity import translate

import files
import hand_made
from openstreetmap import read_openstreetmap
from squares import corners_of

SHIFT_BLOCK = 500               # metres; the shift of the satellite outlines is known for blocks of this size
AROUND_PLACE, AROUND_VIEW = 50, 35      # metres around the places of the guide where outer walls stay
LEAST_AROUND, BEYOND = 20, 8    # the same for the list in hand_made.py: smallest radius, and what is added


class House(NamedTuple):
    offset: int                 # of the record in islands.bin.gz, in bytes
    kind: int
    metres: float               # height on the map, 0 when unknown
    outline: Polygon
    mapped: bool                # drawn by a person in OpenStreetMap; otherwise detected in a satellite picture
    year: int                   # last edit in OpenStreetMap
    storeys: float
    protected: bool             # hand-made code of the game changes or replaces it
    beside_hand_made: bool      # its outer walls stay, but a block may still be cut into houses

    @property
    def stays(self):
        return self.mapped or self.beside_hand_made or self.protected


class KnownMap:
    def __init__(self, cache, folder):
        islands = files.Islands(folder/'islands.bin.gz')
        by_hand = read_hand_made_houses(cache)
        buildings = building_outlines(islands.records)
        protected = protected_offsets(buildings, by_hand['footprints'])
        beside = beside_hand_made(buildings, by_hand['guide'])
        matches = openstreetmap_matches(cache, buildings)
        self.houses = [House(record.at, record.kind, record.value/10, outline, *match, record.at in protected, near)
                       for (record, outline), match, near in zip(buildings, matches, beside)]
        self.house_index = STRtree([house.outline for house in self.houses])
        self.streets = [LineString(record.metres).buffer(max(1.2, record.value/10/2 + .4), cap_style='flat')
                        for record in islands.records if record.kind == files.ROAD and len(record.pts) > 1]
        self.street_index = STRtree(self.streets)
        self.built_up = [valid(Polygon(record.metres)) for record in islands.records
                         if record.kind == files.BUILT_UP and len(record.pts) > 2]
        self.built_up_index = STRtree(self.built_up)
        self.outlines = self.squares = None

    def move_outlines(self, shifts):
        """Move the satellite outlines onto their houses. Then note in which square of the survey each house lies."""
        blocks = corners_of(*centres([house.outline for house in self.houses]), SHIFT_BLOCK)
        self.outlines = [house.outline if house.stays else translate(house.outline, *shifts.get(block, shifts['all']))
                         for house, block in zip(self.houses, blocks)]
        self.squares = corners_of(*centres(self.outlines))


def centres(outlines):
    middles = shapely.centroid(outlines)
    return shapely.get_x(middles), shapely.get_y(middles)


def valid(outline):
    return outline if outline.is_valid else outline.buffer(0)


def read_hand_made_houses(cache):
    """The result of hand-made.js: `footprints` has a row for each one in the game, `guide` the places to visit."""
    path = cache/'hand-made.json'
    if not path.exists():
        sys.exit(f'{path} is missing. hand-made.js beside this tool says how to make it.')
    return json.loads(path.read_text())


def building_outlines(records):
    """The records of all buildings, together with the outline. One that crosses itself has several parts."""
    found = []
    for record in records:
        if record.kind >= files.ROAD or len(record.pts) < 3:
            continue
        points = record.metres
        moved = hand_made.STREET_CORNERS.get(tuple(points.min(axis=0)), {})
        for corner, place in moved.items():
            points[corner] = place
        outline = valid(Polygon(points))
        if outline.area > 1:
            found.append((record, outline))
    return found


def protected_offsets(buildings, rows):
    """Houses that hand-made code draws, marks, changes or leaves out. A row is offset, special and metres."""
    in_game = {offset: (special, metres) for offset, special, metres in rows}
    protected = set()
    for record, _ in buildings:
        special, metres = in_game.get(record.at, (True, 0))
        if special or abs(metres - record.value/10) > .11:
            protected.add(record.at)
    return protected


def beside_hand_made(buildings, guide):
    circles = hand_made.circles(guide, AROUND_PLACE, AROUND_VIEW, LEAST_AROUND, BEYOND)
    areas = STRtree([box(x-radius, z-radius, x+radius, z+radius) for x, z, radius in circles])
    beside = np.zeros(len(buildings), bool)
    beside[areas.query([outline for _, outline in buildings], predicate='intersects')[0]] = True
    return beside.tolist()


def openstreetmap_matches(cache, buildings):
    """For every house: is it in OpenStreetMap, the year of the last edit there and the storeys. Kept in matches.pkl."""
    kept = cache/'matches.pkl'
    if not kept.exists():
        mapped, _ = read_openstreetmap(cache)
        index = STRtree([building[0] for building in mapped])
        matches = []
        for _, outline in buildings:
            same = [mapped[i] for i in index.query(outline)
                    if mapped[i][0].intersection(outline).area > .5*outline.area]
            matches.append((bool(same), max((building[1] for building in same), default=0),
                            max((building[2] for building in same), default=0)))
        kept.write_bytes(pickle.dumps(matches))
    return pickle.loads(kept.read_bytes())
