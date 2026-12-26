"""Things for the fishing, block tower and flashlight games.

    blender -b -P tools/blender/discover.py -- <out.glb> [preview.png] discover|name,name…

White pieces ("fish", "cube") get their colour in the game.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np

import props
from clay import *
from props import NONE, around, look


# ---- Fishing ------------------------------------------------------------------


def fish():
    """A round fish that swims to the right."""
    body = melt(0.25, egg((0.08, 0, 0), (0.74, 0.56, 0.42), '#ffffff'), egg((-0.6, 0.02, 0), (0.3, 0.2, 0.16), '#ffffff'))
    scales = lambda p: (np.sin(p[:, 0] * 17 + np.where(np.sin(p[:, 1] * 17) > 0, 0, np.pi)) > 0.35) * 1.0
    middle = lambda p: smoothstep(0.32, 0.1, p[:, 0]) * smoothstep(-0.75, -0.5, p[:, 0])
    body = tint(body, '#d8d8d8', lambda p: 0.45 * scales(p) * middle(p))
    lips = melt(0.02, egg((0.82, -0.06, 0), (0.08, 0.05, 0.1), '#ffd9d9'), egg((0.8, -0.15, 0), (0.07, 0.045, 0.09), '#ffd9d9'))
    for s in (-1, 1):
        body = tint(body, '#ffb3b3', spot((0.52, -0.2, s * 0.34), (0.15, 0.11, 0.2), 0.8))
    return build('fish', melt(0.03, body, lips), (-1.0, -0.7, -0.55), (1.0, 0.7, 0.55), 0.022, 4200, look('shiny'))


def fish_fins():
    """Tail, back and side fins, soft and a little wavy."""
    flat = lambda at, r, rot: egg(at, r, '#ffffff', rot)
    tail = melt(0.08, flat((-1.02, 0.25, 0), (0.36, 0.17, 0.06), turn(z=-42)), flat((-1.02, -0.22, 0), (0.36, 0.17, 0.06), turn(z=42)), flat((-0.8, 0.02, 0), (0.16, 0.12, 0.07), None))
    back = melt(0.06, flat((-0.02, 0.56, 0), (0.36, 0.17, 0.06), turn(z=-10)), flat((-0.24, 0.6, 0), (0.18, 0.16, 0.05), turn(z=-30)))
    sides = [flat((0.0, -0.18, s * 0.45), (0.24, 0.13, 0.05), turn(y=s * 24, z=28)) for s in (-1, 1)]
    ribs = lambda p: 0.012 * np.sin(np.arctan2(p[:, 1], p[:, 0] + 0.45) * 26)
    fins = bend(melt(0.02, tail, back, *sides), ribs)
    return build('fish_fins', fins, (-1.5, -0.65, -0.65), (0.6, 0.9, 0.65), 0.022, 3200, look('shiny'))


def boat():
    """A little red wooden boat; the water reaches y = 0."""
    red, cream = '#ee4b4b', '#fff1d6'
    hull = lambda w, h, d: (lambda p: (_hull(p, w, h, d), np.broadcast_to(rgb(red), (len(p), 3))))
    shape = carve(0.06, hull(2.0, 0.85, 1.0), _raise(hull(1.8, 0.8, 0.82), 0.22), colour='#e2a868')
    rim = lambda p: smoothstep(0.17, 0.12, _top(p, 2.0) - p[:, 1])
    shape = tint(shape, cream, rim)
    shape = tint(shape, '#c93838', lambda p: 0.7 * smoothstep(0.03, 0.0, np.abs(p[:, 1] - 0.12) - 0.01))
    seat = block((0, 0.3, 0), (0.5, 0.12, 1.5), '#c98a4e', 0.05)
    return build('boat', melt(0.03, shape, seat, paint=0.005), (-2.3, -0.9, -1.3), (2.3, 0.95, 1.3), 0.028, 9000, look('vinyl'))


def _top(p, w):
    """The upper edge: low in the middle, high at the ends."""
    return 0.55 + 0.28 * (p[:, 0] / w) ** 2


def _hull(p, w, h, d):
    """Half a stretched ball with raised, pointed ends."""
    round_ = (np.sqrt((p[:, 0] / w) ** 2 + ((p[:, 1] - 0.5) / (h * 1.35)) ** 2 + (p[:, 2] / d) ** 2) - 1) * min(h, d) * 0.8
    return np.maximum(round_, p[:, 1] - _top(p, w))


def _raise(shape, y):
    return lambda p: shape(p - np.float32([0, y, 0]))


def rod():
    """A bamboo fishing rod from the hand at 0 to the tip at (1.9, 1.5)."""
    a, b = np.float32([-0.35, -0.28, 0]), np.float32([1.9, 1.5, 0])
    at = lambda t: tuple(a + (b - a) * t)
    pole = limb(at(0), at(1), 0.062, 0.03, '#e9bd62')
    knots = [egg(at(t), 0.075 - 0.03 * t, '#b9812f') for t in (0.3, 0.5, 0.7, 0.88)]
    grip = limb(at(0), at(0.2), 0.092, 0.085, '#8a4f2d')
    reel = melt(0.02, ring(tuple(np.float32(at(0.24)) + np.float32([0.07, -0.1, 0])), 0.1, 0.05, '#ee4b4b'), egg(tuple(np.float32(at(0.24)) + np.float32([0.07, -0.1, 0])), (0.05, 0.05, 0.08), '#ffd23f'))
    end = ring(at(1), 0.05, 0.018, '#ee4b4b')
    return build('rod', melt(0.015, pole, *knots, grip, reel, end, paint=0.006), (-0.55, -0.5, -0.2), (2.1, 1.7, 0.2), 0.014, 3000, look('vinyl'))


# ---- Block tower -----------------------------------------------------------------


def cube():
    """A soft toy block with a round window for a picture on the front and the back."""
    shape = block((0, 0, 0), (1.3, 1.3, 1.3), '#ffffff', 0.2)
    front = lambda p: (np.hypot(np.maximum(np.hypot(p[:, 0], p[:, 1]) - 0.44, 0), np.maximum(0.66 - np.abs(p[:, 2]), 0)) - 0.05, NONE(p))
    shape = carve(0.05, shape, front)
    shape = tint(shape, '#fff6e4', lambda p: smoothstep(0.5, 0.46, np.hypot(p[:, 0], p[:, 1])) * smoothstep(0.45, 0.5, np.abs(p[:, 2])))
    return build('cube', shape, (-0.75, -0.75, -0.75), (0.75, 0.75, 0.75), 0.024, 4200, look('vinyl'))


# ---- Flashlight --------------------------------------------------------------------


def torch():
    """A chunky toy flashlight that shines upwards (+y)."""
    yellow, red, dark = '#ffc62e', '#ee4b4b', '#4b4f63'
    body = spun([(-1.1, -0.05), (-1.09, 0.12), (-1.04, 0.24), (-0.92, 0.31), (0.25, 0.31), (0.42, 0.34)], yellow)
    head = spun([(0.32, 0.3), (0.42, 0.4), (0.8, 0.56), (1.02, 0.58), (1.06, 0.5)], red)
    ribs = lambda p: 0.018 * smoothstep(0.2, 0.6, np.sin(p[:, 1] * 34)) * smoothstep(-0.95, -0.85, p[:, 1]) * smoothstep(-0.25, -0.35, p[:, 1])
    shape = melt(0.03, bend(body, ribs), head, ring((0, -0.02, 0), 0.31, 0.035, dark, turn(x=90)), paint=0.005)
    shape = carve(0.03, shape, spun([(0.86, 0.0), (0.9, 0.4), (1.02, 0.49), (1.2, 0.52)]), colour='#fffbe0')
    button = melt(0.02, egg((0, 0.12, 0.31), (0.1, 0.17, 0.06), red))
    return build('torch', melt(0.015, shape, button, paint=0.004), (-0.65, -1.2, -0.65), (0.65, 1.2, 0.65), 0.02, 4500, look('shiny'))


DISCOVER = [fish, fish_fins, boat, rod, cube, torch]

if __name__ == '__main__':
    props.main({'discover': DISCOVER})
