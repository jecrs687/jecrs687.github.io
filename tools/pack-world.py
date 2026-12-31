#!/usr/bin/env python3
"""Makes public/world/world.pack: Emma and only the models the world names, small enough for a phone.

Run it again after placing a model in the world that was not there before:  python3 tools/pack-world.py
Inside: gzip of [u32 header length][JSON: files, runs][data]. Faces repeat the same corners and colours again and again, so each
array becomes a table of the different ones plus, for every corner, how far back in that table it is (0 = the next new one).
Numbers are stored as differences to the one before, low bytes first, then high bytes. All of that zips about seven times smaller.
unpackWorld() in engine/models.js puts the original files back together, byte for byte."""
import gzip, json, re, struct
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / "public"


def read(path):
    raw = (ROOT / path).read_bytes()
    n = struct.unpack_from("<I", raw)[0]
    return json.loads(raw[4:4 + n]), raw[4 + n:]


def keep_named(head, data):
    code = "\n".join(f.read_text() for f in sorted((ROOT / "world").rglob("*.js")) if f.parent.name != "lib")
    names = [k for k in head if re.search(r"""["'`]%s["'`]""" % re.escape(k), code)]
    out, kept = {}, bytearray()
    for k in names:
        e = dict(head[k])
        for part, size in (("pos", 2), ("col", 1), ("idx", 2), ("gidx", 2)):
            if part in e:
                off, n = e[part]
                e[part] = [len(kept), n]
                kept += data[off:off + n * size]
                kept += bytes(-len(kept) % 4)
        out[k] = e
    return out, bytes(kept)


def arrays(head):
    """[offset, length, bytes per number, numbers per corner] of every array in a pack."""
    for e in (head["parts"] if "parts" in head else head).values():
        for part, size, step in (("pos", 2, 3), ("nrm", 1, 3), ("uv", 2, 2), ("col", 1, 3), ("si", 1, 4), ("sw", 1, 4), ("idx", 2, 1), ("gidx", 2, 1)):
            if part in e:
                yield [e[part][0], e[part][1], 4 if part == "idx" and e.get("idx32") else size, step]


def planes(values, size):
    return b"".join(bytes((x >> (8 * b)) & 255 for x in values) for b in range(size))


def squeeze(data, runs):
    """The arrays one after the other; the size of each table is added to its run."""
    out = bytearray()
    for run in runs:
        off, n, size, step = run
        v = struct.unpack_from("<%d%s" % (n, {1: "B", 2: "H", 4: "I"}[size]), data, off)
        table, back = {}, []
        for i in range(0, n, step):
            row = v[i:i + step]
            if step > 1 and row in table:
                back.append(len(table) - table[row])
            else:
                table[row if step > 1 else i] = len(table)
                back.append(0)
        rows = list(table) if step > 1 else [(x,) for x in v]
        run.append(len(rows))
        if step > 1:
            out += planes(back, 2)
        out += planes([(r[c] - (rows[i - 1][c] if i else 0)) & (256 ** size - 1) for c in range(step) for i, r in enumerate(rows)], size)
    return bytes(out)


files, body = [], b""
for name, path, pick in (("emma", "film/emma.bin", None), ("props", "film/props.bin", keep_named)):
    head, data = read(path)
    if pick:
        head, data = pick(head, data)
        print(len(head), "models")
    text = json.dumps(head, separators=(",", ":")).encode()
    text += b" " * (-(4 + len(text)) % 4)
    runs = list(arrays(head))
    body += squeeze(data, runs)
    files.append({"name": name, "head": text.decode(), "size": len(data), "runs": runs})
top = json.dumps(files, separators=(",", ":")).encode()
raw = struct.pack("<I", len(top)) + top + body
Path(ROOT / "world/world.pack").write_bytes(gzip.compress(raw, 9, mtime=0))
print("world.pack", (ROOT / "world/world.pack").stat().st_size, "bytes, unpacked", len(raw))
