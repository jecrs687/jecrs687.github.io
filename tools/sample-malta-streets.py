"""Draw reproducible street cameras from the same map bytes the game loads."""
import argparse
import gzip
import json
import math
import random
import struct
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('seed', type=int)
args = parser.parse_args()
rng = random.Random(args.seed)
data = gzip.decompress((Path(__file__).resolve().parents[1] / 'public/world/malta/islands.bin.gz').read_bytes())
height, width = struct.unpack_from('<HH', data)
offset = 4 + height * width
coasts, = struct.unpack_from('<H', data, offset)
offset += 2
blocks = {}
roads = []
while offset < len(data):
    i, j, size = struct.unpack_from('<hhI', data, offset)
    offset += 8
    end = offset + size
    if coasts:
        offset = end
        coasts -= 1
        continue
    while offset < end:
        kind, value, count = struct.unpack_from('<BHH', data, offset)
        offset += 5
        if kind <= 100:
            pts = [(i * 1024 + x / 10, j * 1024 + z / 10)
                   for x, z in struct.iter_unpack('<hh', data[offset:offset+count*4])]
            if kind < 100:
                x, z = pts[0]
                blocks.setdefault((x // 50, z // 50), []).append((x, z))
            elif value >= 30:
                roads.extend(zip(pts, pts[1:]))
        offset += count * 4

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
