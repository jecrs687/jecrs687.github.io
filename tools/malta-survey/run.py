"""Brings the map of Malta in line with the aerial photo and the laser survey of 2018.

steps, in this order:
  download   the photo, the heights and the OpenStreetMap extract into the cache (6.5 GB)
  compare    every building of the map with them, square by square
  build      the seven map files of the game from the results

The first two only do what is not in the cache yet. README.md beside this file explains the rest.
"""
import argparse
from pathlib import Path
import sys

from build import build
from compare import compare
from download import download
from original import PROJECT


def square(text):
    east, north = text.split('-')
    return int(east), int(north)


def arguments():
    shared = argparse.ArgumentParser(add_help=False)
    shared.add_argument('--cache', type=Path, default=Path.home()/'.cache/malta-survey', metavar='FOLDER',
                        help='where downloads and results are kept (default: ~/.cache/malta-survey)')
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    steps = parser.add_subparsers(dest='step', required=True, metavar='step')
    steps.add_parser('download', parents=[shared], help='fetch what is missing in the cache')
    step = steps.add_parser('compare', parents=[shared], help='compare the map with the survey')
    step.add_argument('--processes', type=int, default=4, metavar='N', help='squares at the same time (default: 4)')
    step.add_argument('squares', type=square, nargs='*', metavar='EAST-NORTH',
                      help='compare only these again, such as 455000-3971000')
    step = steps.add_parser('build', parents=[shared], help='write the map files')
    step.add_argument('--out', type=Path, default=PROJECT/'public/world/malta', metavar='FOLDER',
                      help='where the files go (default: public/world/malta of the project)')
    return parser.parse_args()


def main():
    given = arguments()
    sys.stdout.reconfigure(line_buffering=True)     # so that messages stay in order with those of the street fitter
    if given.step == 'download':
        download(given.cache)
    elif given.step == 'compare':
        compare(given.cache, given.processes, given.squares)
    else:
        build(given.cache, given.out)


if __name__ == '__main__':
    main()
