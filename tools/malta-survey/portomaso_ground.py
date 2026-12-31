"""Writes the measured ground of Portomaso: the forecourt, Church Street, the hotel garden and the slopes to the marina.

The heights of the whole country have a point every 16 m and mix the forecourt, 18 m above the sea, with the quays.
This file has a point every 2 m, in the same format as valletta-ground.bin.gz (see valletta_ground.py).

    /tmp/malta-tools/bin/python tools/malta-survey/portomaso_ground.py --cache ~/.cache/malta-survey

The survey is from 2018. The edges of the quays are not in the file: they are exact outlines in
public/world/malta/st-julians/portomaso.js.
"""
import argparse
import pathlib

from scipy import ndimage

import download
import valletta_ground as measured

EDGES = 40760, 41160, 19600, 20050                      # game metres: west, east, north, south
SURVEY = 454000, 454560, 3975040, 3975660               # the same place in UTM zone 33: west, east, south, north
OUT = pathlib.Path(__file__).parents[2]/'public/world/malta/portomaso-ground.bin.gz'


def main():
    parser = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    parser.add_argument('--cache', type=pathlib.Path, default=pathlib.Path.home()/'.cache/malta-survey')
    parser.add_argument('--out', type=pathlib.Path, default=OUT)
    options = parser.parse_args()
    raster = measured.survey(options.cache, download.GROUND, 'portomaso', SURVEY)
    ground = ndimage.median_filter(measured.game_grid(raster, 1, EDGES), 3)
    fine = measured.smoothed(measured.smoothed(measured.without_shafts(ground)))
    measured.pack(options.out, EDGES[0], EDGES[2], fine[::measured.STEP, ::measured.STEP])


if __name__ == '__main__':
    main()
