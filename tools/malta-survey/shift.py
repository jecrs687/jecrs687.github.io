"""Measures how far the satellite outlines have to move to lie on the roofs.

The satellite pictures were not taken from straight above, so whole towns are a few metres off. Every
shift up to 10 m is tried in blocks of 500 m. The best one puts the most outline on raised roofs.
"""
import pickle

import numpy as np

from known import SHIFT_BLOCK
from squares import MARGIN, SIDE, Square, game_frame

FURTHEST = 10                   # metres in each direction
FEWEST_PIXELS = 600             # square metres of outlines that a block needs for a measurement
FLAT = 1.2                      # metres; an outline on ground lower than this counts against a shift
FLAT_PRICE = .6
NEIGHBOUR_WEIGHT = .5           # blocks around a block help to decide
COUNTRY_WEIGHT = .002           # and so does the whole country, where the blocks have few houses


def load_shifts(cache, measure):
    """The shift in metres of every block, and of the whole country as `all`. Kept in shifts.pkl.

    `measure` returns the scores of all squares. It must be all of them: the shift of the country also
    serves every block with too few houses of its own.
    """
    kept = cache/'shifts.pkl'
    if not kept.exists():
        kept.write_bytes(pickle.dumps(best_shifts(measure())))
    return pickle.loads(kept.read_bytes())


def score_blocks(cache, known, place):
    """The scores of all shifts, by rows south and columns east, and the pixels used, for every block of a square.

    Blocks are named like squares, by their south-west corner in UTM metres.
    """
    square = Square(cache, place)
    near = [known.houses[i] for i in known.house_index.query(square.whole)]
    detected = [house.outline for house in near if not house.mapped]
    if not detected:
        return {}
    outlines = (square.draw(detected) > 0).astype(np.float32)
    taken = square.draw([house.outline for house in near if house.mapped]) > 0
    roofs = (square.roofs & ~taken).astype(np.float32)
    roofs -= FLAT_PRICE*(~square.roofs & (square.rise < FLAT))
    blocks = {}
    for top in range(MARGIN, MARGIN+SIDE, SHIFT_BLOCK):
        for left in range(MARGIN, MARGIN+SIDE, SHIFT_BLOCK):
            part = outlines[top:top+SHIFT_BLOCK, left:left+SHIFT_BLOCK]
            if part.sum() < FEWEST_PIXELS:
                continue
            corner = place[0] + left-MARGIN, place[1] + MARGIN+SIDE - top-SHIFT_BLOCK
            blocks[corner] = score_shifts(part, roofs, top, left), float(part.sum())
    return blocks


def score_shifts(part, roofs, top, left):
    reach = range(-FURTHEST, FURTHEST+1)
    return np.array([[(part*roofs[top+south:top+south+SHIFT_BLOCK, left+east:left+east+SHIFT_BLOCK]).sum()
                      for east in reach] for south in reach])


def best_shifts(squares):
    """The best shift for the country and for every block."""
    scores, pixels = {}, 0
    for blocks in squares:
        for block, (score, used) in blocks.items():
            scores[block] = score.astype(float)
            pixels += used
    country = sum(scores.values())
    shifts = {'all': shift_in_metres(country)}
    steps = -SHIFT_BLOCK, 0, SHIFT_BLOCK
    for east, north in scores:
        beside = [(east+a, north+b) for a in steps for b in steps if a or b]
        around = sum(scores[block] for block in beside if block in scores)
        shifts[east, north] = shift_in_metres(scores[east, north] + around*NEIGHBOUR_WEIGHT + country*COUNTRY_WEIGHT)
    unmoved = country[FURTHEST, FURTHEST]
    print(f'{len(scores)} blocks. The country moves by %.1f m in x and %.1f m in z' % shifts['all'],
          f'and then {100*country.max()/pixels:.0f} % fit instead of {100*unmoved/pixels:.0f} %')
    return shifts


def shift_in_metres(scores):
    south, east = (int(k)-FURTHEST for k in np.unravel_index(scores.argmax(), scores.shape))
    frame = game_frame(440000, 3980000, 1.)         # the direction of north is the same all over Malta
    return frame.a*east + frame.b*south, frame.d*east + frame.e*south
