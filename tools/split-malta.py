#!/usr/bin/env python3
"""Cuts the part of the map that the game needs to open out of the files of all Malta.

Run it after every change of islands, streets, roofs, canopy or land:

    python tools/split-malta.py        # needs Pillow

It writes start.bin.gz and compact/land.webp. HOME below has to match HOME in malta/atlas.js.

start.bin.gz holds four layers, each with its length in front: islands, streets, roofs, canopy. Islands and streets
keep their full length, with zeros instead of the square kilometres that are left out. A building is known by the place
of its bytes in the file, so it must not move.
"""
import gzip
import struct
from pathlib import Path

from PIL import Image

MALTA = Path(__file__).resolve().parent.parent / "public/world/malta"
HOME = range(37, 42), range(17, 22)  # columns and rows of square kilometres round Paceville
STEP = 32  # metres for each point of the small picture of the ground, like LAND.step


def read(name):
    return gzip.decompress((MALTA / name).read_bytes())


def at_home(i, j):
    return abs(i) in HOME[0] and j in HOME[1]


def records(data, start=0):
    """(column, row, first byte, length) of every tile."""
    while start + 8 <= len(data):
        i, j, size = struct.unpack_from("<hhI", data, start)
        yield i, j, start + 8, size
        start += 8 + size


def islands():
    data = bytearray(read("islands.bin.gz"))
    rows, columns = struct.unpack_from("<HH", data)
    start = 4 + rows * columns
    shores, = struct.unpack_from("<H", data, start)
    kept = []
    for n, (i, j, first, size) in enumerate(records(data, start + 2)):
        if n < shores:
            continue
        if at_home(i, j):
            kept.append((first, first + size))
        else:
            data[first:first + size] = bytes(size)
    return bytes(data), kept


def streets():
    data = bytearray(read("streets.bin.gz"))
    for i, j, first, size in records(data):
        if not at_home(i, j):
            data[first:first + size] = bytes(size)
    return bytes(data)


def roofs(kept):
    """The same list with only the houses in `kept`; each counts its bytes from the one before."""
    data = read("roofs.bin.gz")
    out, house, last = bytearray(data[:52]), 0, 0
    for p in range(52, len(data), 5):
        house += int.from_bytes(data[p:p + 3], "little")
        if any(a <= house < b for a, b in kept):
            out += (house - last).to_bytes(3, "little") + data[p + 3:p + 5]
            last = house
    return bytes(out)


def canopy():
    data = read("canopy.bin.gz")
    return b"".join(data[first - 8:first + size] for i, j, first, size in records(data) if at_home(i, j))


def main():
    base, kept = islands()
    layers = [base, streets(), roofs(kept), canopy()]
    packed = gzip.compress(b"".join(struct.pack("<I", len(x)) + x for x in layers), 9, mtime=0)
    (MALTA / "start.bin.gz").write_bytes(packed)
    (MALTA / "compact").mkdir(exist_ok=True)
    with Image.open(MALTA / "land.webp") as land:
        small = land.resize((46080 // STEP, 43008 // STEP), Image.Resampling.LANCZOS)
        small.save(MALTA / "compact/land.webp", quality=72, method=6)
    for name in ("start.bin.gz", "compact/land.webp"):
        print(name, (MALTA / name).stat().st_size // 1024, "KB")


if __name__ == "__main__":
    main()
