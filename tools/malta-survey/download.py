"""Downloads the aerial photo and the laser heights of 2018, and the OpenStreetMap extract."""
import subprocess

import files
from original import original_maps
from squares import GROUND, HEIGHTS, PHOTO, SIDE, square_path, squares_with_land

SERVICE = 'https://malta.coverage.wetransform.eu'
OPENSTREETMAP = 'https://download.geofabrik.de/europe/malta-latest.osm.pbf'
SURVEYED_EAST = 425918, 461960          # the survey ends here, in metres of UTM zone 33
SURVEYED_NORTH = 3959780, 3993820
SCALES = {                              # the originals have a pixel every 0.15 m
    HEIGHTS: '0.15000160800',           # one every metre
    GROUND: '0.15000160800',
    PHOTO: '0.3',                       # one every half metre
}
SMALLEST_SQUARE = 500_000               # bytes; a smaller file is an error message
LONGEST_WAIT = 240                      # seconds for one file
ATTEMPTS = 3


def download(cache):
    """Fetch what is missing in the cache, one file at a time to go easy on the server."""
    cache.mkdir(parents=True, exist_ok=True)
    if not (cache/'malta.pbf').exists():
        fetch(OPENSTREETMAP, cache/'malta.pbf')
    _, fitted = original_maps(cache)
    squares = squares_with_land(files.Islands(fitted/'islands.bin.gz'))
    print(len(squares), 'squares')
    for layer in SCALES:
        (cache/layer).mkdir(exist_ok=True)
        for square in squares:
            path = square_path(cache, layer, square)
            if not path.exists():
                fetch(coverage_url(layer, *square), path, SMALLEST_SQUARE)


def coverage_url(layer, east, north):
    west_edge, east_edge = max(east, SURVEYED_EAST[0]), min(east+SIDE, SURVEYED_EAST[1])
    south_edge, north_edge = max(north, SURVEYED_NORTH[0]), min(north+SIDE, SURVEYED_NORTH[1])
    return (f'{SERVICE}/{layer}/ows?SERVICE=WCS&VERSION=2.0.1&REQUEST=GetCoverage&COVERAGEID={layer}'
            f'&SUBSET=E({west_edge},{east_edge})&SUBSET=N({south_edge},{north_edge})'
            f'&SCALEFACTOR={SCALES[layer]}&FORMAT=image/tiff')


def fetch(url, path, smallest=0):
    """Save a file. It gets its name only when it is complete, so a broken download is never used."""
    unfinished = path.with_name(path.name + '.part')
    command = ['curl', '-fsSL', '--compressed', '-A', 'map-check/1.0', '-m', str(LONGEST_WAIT),
               url, '-o', str(unfinished)]
    for _ in range(ATTEMPTS):
        done = subprocess.run(command, capture_output=True, text=True)
        if done.returncode == 0 and unfinished.stat().st_size >= smallest:
            unfinished.rename(path)
            print(path.parent.name, path.name, path.stat().st_size, 'bytes')
            return
        print('again:', path.name, done.stderr.strip()[:200] or 'the answer is too small')
    print('not downloaded:', path.name)
