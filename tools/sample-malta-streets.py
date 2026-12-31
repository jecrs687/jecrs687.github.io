"""Draw reproducible street cameras from the same map bytes the game loads."""
import argparse
import json
import math
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent/'malta-survey'))

import files

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('seed', type=int)
args = parser.parse_args()
rng = random.Random(args.seed)
atlas = files.Islands(Path(__file__).resolve().parents[1] / 'public/world/malta/islands.bin.gz')
blocks = {}
roads = []
for record in atlas.records:
    if record.kind < files.ROAD:
        x, z = record.metres[0].tolist()
        blocks.setdefault((x // 50, z // 50), []).append((x, z))
    elif record.kind == files.ROAD and record.value >= 30:
        pts = record.metres.tolist()
        roads.extend(zip(pts, pts[1:]))

# Separate Gozo, north, west, central, harbour and south so sampling doesn't
# concentrate all the cameras in the harbour conurbation.
samples = {}
rng.shuffle(roads)
for (a, b), (u, v) in roads:
    x, z = (a + u) / 2, (b + v) / 2
    length = math.hypot(a - u, b - v)
    if length < 12:
        continue
    zone = ('Gozo' if z < 10500 else 'North' if z < 17700 else
            'West' if x < 33200 else 'South' if z > 25700 else
            'Central' if x < 39200 else 'Harbour')
    if zone in samples:
        continue
    near = sum(math.hypot(x - p, z - q) < 50 for i in (-1, 0, 1) for j in (-1, 0, 1)
               for p, q in blocks.get((x // 50 + i, z // 50 + j), []))
    if near >= 4:
        direction = rng.choice([-1, 1]) * 6 / length
        samples[zone] = [zone, *[round(n, 3) for n in
                                (x, z, x + (a - u) * direction, z + (b - v) * direction)]]
    if len(samples) == 6:
        break
print(json.dumps(list(samples.values())))
