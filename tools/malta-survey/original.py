"""The map before the survey: OpenStreetMap and satellite outlines as git has them.

The published files no longer hold the original outlines, so the survey always starts from these.
"""
from pathlib import Path
import shutil
import subprocess
import sys

import numpy as np

import files

COMMIT = 'db20098'              # the last one with the map before the survey
NAMES = ('islands.bin.gz', 'streets.bin.gz', 'districts.json.gz')
PROJECT = Path(__file__).resolve().parents[2]
STREET_FITTER = PROJECT/'tools/fit-malta-streets.py'


def original_maps(cache):
    """Folders with the original map and with the same map after its streets were fitted. Made when missing."""
    original, fitted = cache/'original', cache/'fitted'
    if not original.exists():
        take_from_git(original)
    if not fitted.exists():
        unfinished = cache/'fitted.part'
        shutil.copytree(original, unfinished, dirs_exist_ok=True)
        fit_streets(unfinished)
        unfinished.rename(fitted)
    return original, fitted


def take_from_git(folder):
    unfinished = folder.with_name(folder.name + '.part')
    unfinished.mkdir(parents=True, exist_ok=True)
    for name in NAMES:
        shown = subprocess.run(['git', 'show', f'{COMMIT}:public/world/malta/{name}'],
                               cwd=PROJECT, stdout=subprocess.PIPE, check=True)
        (unfinished/name).write_bytes(shown.stdout)
    for name in ('islands.bin.gz', 'streets.bin.gz'):
        data = files.unpack(unfinished/name)
        first_record = files.coast_tiles(data)[1] if name == 'islands.bin.gz' else 0
        store_steps(data, first_record)
        files.pack(unfinished/name, data)
    unfinished.rename(folder)


def store_steps(data, first_record):
    """In that commit every point still counts from the corner of its tile. Now it counts from the point before."""
    for _, _, at, end in files.tiles(data, first_record):
        while at < end:
            count = int.from_bytes(data[at+3:at+5], 'little')
            points = np.frombuffer(data, '<i2', 2*count, at+5).reshape(-1, 2)
            points[1:] = np.diff(points, axis=0)
            at += 5 + 4*count


def fit_streets(folder):
    subprocess.run([sys.executable, str(STREET_FITTER), str(folder)], check=True)
