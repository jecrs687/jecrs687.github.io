"""Buildings and swimming pools of an OpenStreetMap extract, in game metres."""
import pickle

import osmium
from shapely import Polygon

import files


class Outlines(osmium.SimpleHandler):
    def __init__(self):
        super().__init__()
        self.buildings, self.pools = [], []

    def area(self, area):
        tags = area.tags
        building = tags.get('building', 'no') != 'no'
        pool = tags.get('leisure') == 'swimming_pool'
        if not (building or pool):
            return
        for ring in area.outer_rings():
            outline = Polygon([files.game_metres(node.lon, node.lat) for node in ring])
            if not outline.is_valid:
                outline = outline.buffer(0)
            if outline.is_empty or outline.geom_type != 'Polygon':
                continue
            if pool:
                self.pools.append(outline)
            else:
                self.buildings.append((outline, area.timestamp.year, storeys(tags)))


def storeys(tags):
    text = tags.get('building:levels') or '0'
    return float(text) if text.replace('.', '').isdigit() else 0


def read_openstreetmap(cache):
    """Buildings as (outline, year of the last edit, storeys), and the outlines of pools. Kept in openstreetmap.pkl."""
    kept = cache/'openstreetmap.pkl'
    if not kept.exists():
        outlines = Outlines()
        outlines.apply_file(str(cache/'malta.pbf'), locations=True)
        kept.write_bytes(pickle.dumps((outlines.buildings, outlines.pools)))
        print(len(outlines.buildings), 'buildings and', len(outlines.pools), 'pools in OpenStreetMap')
    return pickle.loads(kept.read_bytes())
