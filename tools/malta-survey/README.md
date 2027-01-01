# Malta survey

The map of Malta in the game comes from OpenStreetMap and from outlines that a computer found in satellite pictures. These tools compare every building with the official aerial photo and laser survey of 2018 and write better map files:

- Blocks that were one outline are cut into their houses, each with its own height, roof colour and solar panels.
- Satellite outlines move onto the real houses. Outlines with nothing under them go.
- Houses that the map did not have are added, and so are pools, gardens and trees.
- The ground gets measured heights and colours.
- What the game has built by hand stays as it is.

## Sources

| Data | From | Licence |
| --- | --- | --- |
| [Aerial photo 2018](https://portal.data.gov.mt/dataset/orthoimagery-2018) | Planning Authority, Malta | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Ground heights 2018](https://portal.data.gov.mt/dataset/digital-terrain-model-2018) | Planning Authority, Malta | CC BY 4.0 |
| [Surface heights 2018](https://portal.data.gov.mt/dataset/digital-surface-model-2018), with roofs and trees | Planning Authority, Malta | CC BY 4.0 |
| [OpenStreetMap extract](https://download.geofabrik.de/europe/malta.html) | OpenStreetMap contributors, by Geofabrik | [ODbL](https://opendatacommons.org/licenses/odbl/) |
| The map before the survey | commit `db20098` of this repository | see [credits.txt](../../public/world/malta/credits.txt) |

Name the Planning Authority and OpenStreetMap in `credits.txt` as long as the game uses these files.

Geofabrik makes a new extract every day. The files in the game come from the one of 29 December 2026.

## Steps

You need Python 3.10 or newer, git, curl and 7 GB of disk space. Run this from the root of the project:

```sh
python3 -m venv /tmp/malta-tools
/tmp/malta-tools/bin/pip install numpy scipy shapely rasterio osmium pillow
/tmp/malta-tools/bin/python tools/malta-survey/run.py download
/tmp/malta-tools/bin/python tools/malta-survey/run.py compare
/tmp/malta-tools/bin/python tools/malta-survey/run.py build
```

| Step | What it does | Time |
| --- | --- | --- |
| `download` | Fetches the photo and the heights in 120 squares of 2 km, one file at a time, and the OpenStreetMap extract. A second run only fetches what is missing. | about an hour, 6.5 GB |
| `compare` | Measures how far the satellite outlines are off, then compares every building. It stops if a square is missing, because the measurement is only right for the whole country. | 4 minutes with 3 processes |
| `build` | Writes the seven files and runs [fit-malta-streets.py](../fit-malta-streets.py) on them, which fits the streets between the new houses. | 1 minute, and half a minute more the first time |

`run.py --help` and `run.py compare --help` list the options. `--cache` sets the folder for downloads and results (`~/.cache/malta-survey`), `build --out` writes to another folder than `public/world/malta`. To compare single squares again, name them: `run.py compare 455000-3971000`.

`compare` also needs `hand-made.json`, which only the running game can make. [hand-made.js](hand-made.js) says how.

After `build`, raise the `?v=` numbers of the files in `MALTA_FILES` in `index.html`.

### The ground around City Gate

`valletta_ground.py` writes `valletta-ground.bin.gz`, with a height every two metres for the bastions, the ditch, Triton Square and the lawns of Floriana. It has its own small download and does not need the other steps:

```sh
/tmp/malta-tools/bin/python tools/malta-survey/valletta_ground.py --cache ~/.cache/malta-survey
```

Shafts and stairwells are closed, and so are the open yards in its list `YARDS`, because people would fall into them in the game.

### The ground of Portomaso

`portomaso_ground.py` writes `portomaso-ground.bin.gz` in the same way, from Church Street to the breakwater:

```sh
/tmp/malta-tools/bin/python tools/malta-survey/portomaso_ground.py --cache ~/.cache/malta-survey
```

### What is in the cache

To have a file made again, delete it and what is made from it.

| File | Made by | Holds |
| --- | --- | --- |
| `ortho_2018/`, `dtm_1m_2018/`, `dsm_1m_2018/` | `download` | photo with 0.5 m, ground and surface heights with 1 m between two pixels, a file for each square |
| `malta.pbf` | `download` | the OpenStreetMap extract |
| `original/` | every step, from git | the map before the survey |
| `fitted/` | every step, with `fit-malta-streets.py` | the same map with its streets fitted. The comparison starts here |
| `hand-made.json` | `hand-made.js` in the browser | the footprints that hand-made code uses, and the places of the guide |
| `openstreetmap.pkl` | `compare`, from `malta.pbf` | buildings and pools of OpenStreetMap |
| `matches.pkl` | `compare`, from `openstreetmap.pkl` and `fitted/` | for every building: is it in OpenStreetMap, the year of the last edit, storeys |
| `shifts.pkl` | `compare`, from all squares | how far the satellite outlines have to move, for every block of 500 m |
| `compared/` | `compare` | the result of each square, see [compare.py](compare.py) |

### The modules

| Module | Task |
| --- | --- |
| `run.py` | the command line |
| `files.py` | reads and writes every map file |
| `original.py` | takes the map before the survey from git |
| `download.py`, `squares.py` | fetch the squares, and read one with its margin |
| `openstreetmap.py`, `known.py` | what OpenStreetMap and the old map know |
| `shift.py`, `houses.py`, `surroundings.py`, `compare.py` | the measurement: shift of the outlines, cutting of blocks, pools and plants, all of a square |
| `build.py` | decides what goes into the map files |
| `hand_made.py`, `hand-made.js` | places built by hand, which stay |

## File formats

All numbers are little-endian. The `.gz` files are gzip. Places are game metres, x to the east and z to the south: `x = 10000 + (longitude - 14.15) * 90200`, `z = (36.1 - latitude) * 111000`.

`islands`, `streets` and `canopy` are lists of tiles of 1024 m: `int16` column, `int16` row, `uint32` size in bytes, then the content. In `islands` and `streets` the content is a list of records: `uint8` kind, `uint16` value, `uint16` number of points, then the points as pairs of `int16` in decimetres. The first point counts from the corner of the tile and every other one from the point before it. A sum beyond 16 bits wraps around.

| File | Content |
| --- | --- |
| `start.bin.gz` | The first part of the map, made by `tools/split-malta.py` from the four files below it: islands, streets, roofs, canopy, each with its length in front as `uint32`. |
| `islands.bin.gz` (version 4) | `uint16` rows and columns, then that many empty bytes, where the ground used to be. `uint16` number of coast tiles, then those tiles: distance to the shore in metres as 257 × 257 `int8`, one every 4 m, or nothing where all is land. Then the tiles with records: buildings (kinds 0 to 11, value: height in decimetres, 0 = see `roofs`), roads (100, value: width in decimetres) and trees (101). Houses that the survey added have tiles of their own behind the old ones. Tiles with a negative column hold the land use (102 to 105). |
| `roofs.bin.gz` | `uint32` size of the unpacked `islands`, sixteen colours of three bytes, then for every measured building: 3 bytes for the distance from the last building to this one in `islands`, `uint8` metres (0 = the map knows better), `uint8` look: colour number in the lower four bits, plus 16 for some and 48 for many solar panels. |
| `ground.bin.gz` | `uint16` rows and columns, then for every point the step from its western neighbour as `int8`, in half metres. Points are 16 m apart from x 9216, z -1024. Each row starts at 0. |
| `land.webp` | Picture of the open ground without houses and trees, one pixel every 12 m, 3840 × 3584, from the same corner. |
| `streets.bin.gz` | Records from [build-malta-streets.py](../build-malta-streets.py) (110 to 120), and from the survey pools (121) and gardens (122). |
| `canopy.bin.gz` (version 2) | Tiles of trees with 5 bytes each: `int16` x and z in decimetres from the corner of the tile, `uint8` height in metres. |
| `districts.json.gz` | Shops and street names from [build-malta-districts.py](../build-malta-districts.py). Only the places of the streets change. |

The byte offset of a record in `islands` is the number of the building in the game and in `roofs`. So a record that is left out stays in its place, with its points set to 0 and one of two kinds: 254 when the survey put other houses there, 255 when `fit-malta-streets.py` left it out.

## Known limits

- The photo and the laser are from 2018. What was built later comes from OpenStreetMap: a building that was edited there in 2018 or later stays although the laser saw nothing, and one that was edited after 2018 keeps its mapped height if that is more than 4.5 m above what the laser saw. A house torn down since 2018 is still there.
- The laser heights are whole metres.
- Houses of the same height and colour behind one wall stay one house.
- Around places that are built by hand the outer walls and the old ground stay, and nothing is added.
- Google Maps and Street View are not used. Their terms forbid tracing.

## Starting from a newer map

The survey starts from the map of commit `db20098`, because the published files no longer hold the original outlines. To start from a newer OpenStreetMap, run `build-malta.py`, `build-malta-streets.py` and `build-malta-districts.py` as [WORLD.md](../../docs/WORLD.md#rebuilding-the-malta-data) and [STREETS.md](../../docs/STREETS.md#rebuilding-the-layer) say. Put their `islands.bin.gz`, `streets.bin.gz` and `districts.json.gz` into `original/` of an empty cache, before the first step. Then follow the steps above. The places in `hand_made.py` and the marks in the game were made for the old map, so check them afterwards.
