"""Things for the noodle, dinosaur, swing, dress-up, sunrise and donut games.

    blender -b -P tools/blender/fun.py -- <out.glb> [preview.png] fun|name,name…
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np

import props
from clay import *
from props import NONE, around, look


# ---- Noodles ----------------------------------------------------------------


def bowl():
    """A deep red bowl with a cream inside."""
    outside = spun([(-0.95, 0.62), (-0.9, 0.72), (-0.72, 0.74), (-0.6, 1.05), (-0.1, 1.72), (0.3, 1.98), (0.42, 2.02)], '#f2503f')
    band = lambda p: smoothstep(0.03, 0.0, np.abs(p[:, 1] - 0.12) - 0.13)
    outside = tint(outside, '#fff4df', band)
    dots_ = lambda p: smoothstep(0.075, 0.055, np.hypot((around(p) * 14 / (2 * np.pi) % 1 - 0.5) * 0.82, p[:, 1] - 0.12)) * band(p)
    outside = tint(outside, '#f2503f', dots_)
    inside = spun([(-0.6, 0.3), (-0.5, 0.95), (-0.1, 1.52), (0.3, 1.82), (0.6, 1.95)])
    shape = carve(0.04, outside, inside, colour='#fff4df')
    return build('bowl', shape, (-2.2, -1.1, -2.2), (2.2, 0.6, 2.2), 0.036, 7000, look('shiny'))


def noodles():
    """A curly heap of noodles."""
    rng = np.random.default_rng(4)
    paths, tones = [], []
    for i in range(52):
        a, r0 = rng.random() * 6.28, 0.35 + 0.95 * rng.random()
        t = np.linspace(0, 1, 26)
        turn_ = a + t * rng.uniform(2.6, 5.0) * rng.choice([-1, 1])
        r = r0 * (1 + 0.2 * np.sin(t * 7 + a)) * 0.98
        x, z = np.cos(turn_) * r, np.sin(turn_) * r
        y = -0.02 + 0.38 * np.exp(-((r / 0.95) ** 2)) + 0.07 * np.sin(t * 11 + i) + 0.06 * rng.random()
        paths.append((np.stack([x, y, z], 1), np.full(26, 0.075), (0, 1, 0)))
        tones.append(rgb('#ffd565') * rng.uniform(0.86, 1.05))
    return strands('noodles', paths, tones, look('vinyl'), sides=6)


def soup():
    broth = spun([(-0.32, 1.42), (-0.2, 1.56), (-0.07, 1.68)], '#ffb04f')
    return build('soup', broth, (-1.8, -0.5, -1.8), (1.8, 0.1, 1.8), 0.04, 1200, look('shiny'))


def topping():
    """Half an egg, a pink fish cake and spring onion."""
    egg_ = keep(0.03, egg((-0.62, 0.42, 0.55), (0.42, 0.3, 0.34), '#ffffff', turn(x=35)), lambda p: ((p - np.float32([-0.62, 0.5, 0.6])) @ (turn(x=35) @ np.float32([0, 1, 0])), NONE(p)))
    yolk = egg((-0.62, 0.5, 0.6), (0.23, 0.09, 0.23), '#ffab1f', turn(x=35))
    cake = spun([(-0.07, 0.36), (-0.05, 0.39), (0.05, 0.39), (0.07, 0.36)], '#ffffff')

    def swirl(p):
        r, a = np.hypot(p[:, 0], p[:, 2]), np.arctan2(p[:, 0], p[:, 2])
        return smoothstep(0.35, 0.6, np.sin(a + r * 24)) * smoothstep(0.31, 0.28, r)

    # Raised a little, so the colour has points to live on.
    cake = tint(bend(cake, lambda p: 0.02 * swirl(p)), '#ff6f9f', swirl)
    lean, at = turn(x=32, z=-12), np.float32([0.6, 0.44, 0.6])
    placed = lambda p: cake((p - at) @ lean)
    onions = []
    rng = np.random.default_rng(2)
    for i in range(12):
        a, r = rng.random() * 6.28, rng.random() ** 0.5 * 0.85
        c = (np.cos(a) * r, 0.5 - 0.2 * r, np.sin(a) * r * 0.7 - 0.15)
        onions.append(ring(c, 0.065, 0.026, '#58b947' if i % 2 else '#8bd46a', turn(x=70 + rng.random() * 40, y=rng.random() * 90)))
    return build('topping', melt(0.008, egg_, yolk, placed, *onions, paint=0.004), (-1.3, 0.0, -1.1), (1.3, 1.0, 1.3), 0.02, 5000, look('vinyl'))


def chopstick():
    """One wooden stick, thick end up, 3 units long, standing on its tip."""
    stick = limb((0, 0.06, 0), (0, 2.94, 0), 0.06, 0.115, '#f0bd7c')
    stick = tint(stick, '#d9924f', lambda p: 0.35 * (0.5 + 0.5 * np.sin(p[:, 0] * 60 + np.sin(p[:, 1] * 4) * 2)))
    stick = tint(stick, '#f2503f', lambda p: smoothstep(2.3, 2.34, p[:, 1]) * smoothstep(2.62, 2.58, p[:, 1]))
    return build('chopstick', stick, (-0.2, -0.1, -0.2), (0.2, 3.2, 0.2), 0.02, 1200, look('vinyl'))


# ---- Dinosaur ride ----------------------------------------------------------


def ride():
    """The round stage of the ride, with a slot for coins in front."""
    base = spun([(0.0, 2.35), (0.06, 2.45), (0.5, 2.4), (0.62, 2.3), (0.66, 2.1)], '#ff6f91')
    base = tint(base, '#ffd23f', lambda p: smoothstep(0.03, 0.0, np.abs(p[:, 1] - 0.32) - 0.16) * (np.sin(around(p) * 14) > 0))
    base = tint(base, '#fff4df', lambda p: smoothstep(0.6, 0.63, p[:, 1]))
    pole = limb((0, 0.6, 0), (0, 1.6, 0), 0.24, 0.24, '#ffd23f')
    box = block((0, 0.62, 2.5), (1.5, 1.24, 0.7), '#5ec1f2', 0.18)
    face = block((0, 0.66, 2.83), (1.14, 0.9, 0.12), '#fff4df', 0.05)
    slot = block((0, 0.66, 2.95), (0.13, 0.62, 0.3), r=0.04)
    box = carve(0.02, melt(0.02, box, face, paint=0.004), slot, colour='#5a3a4a')
    return build('ride', melt(0.02, base, pole, box, paint=0.004), (-2.6, -0.05, -2.6), (2.6, 1.7, 3.1), 0.036, 9000, look('vinyl'))


def coin():
    """A golden coin that smiles."""
    disc = spun([(-0.09, 0.44), (-0.06, 0.48), (0.06, 0.48), (0.09, 0.44)], '#ffc62e')
    flat = lambda p: disc(np.stack([p[:, 0], p[:, 2], p[:, 1]], 1))
    rim = ring((0, 0, 0.075), 0.42, 0.045, '#ffb01f')
    ink = '#8a4a16'
    eyes = [egg((s * 0.14, 0.09, 0.09), (0.05, 0.075, 0.035), ink) for s in (1, -1)]
    smile = keep(0.01, ring((0, 0.02, 0.092), 0.2, 0.026, ink), lambda p: (p[:, 1] + 0.05, NONE(p)))
    blush = [egg((s * 0.26, -0.05, 0.085), (0.06, 0.04, 0.015), '#ff8a5c') for s in (1, -1)]
    return build('coin', melt(0.008, flat, rim, *eyes, smile, *blush, paint=0.003), (-0.6, -0.6, -0.2), (0.6, 0.6, 0.2), 0.0125, 2600, look('shiny'))


# ---- Swing ------------------------------------------------------------------


def bucket():
    """A safe toddler swing seat, with the legs of a child already in it."""
    seat = spun([(-0.36, 0.42), (-0.32, 0.56), (0.0, 0.68), (0.32, 0.72), (0.4, 0.7)], '#ffffff', squash=0.84)
    seat = carve(0.05, seat, spun([(-0.2, 0.4), (0.0, 0.54), (0.32, 0.6), (0.6, 0.6)], squash=0.84))
    seat = bend(seat, lambda p: 0.02 * smoothstep(0.05, 0.0, np.abs(p[:, 1] - 0.33)))
    return build('bucket', seat, (-0.85, -0.45, -0.75), (0.85, 0.5, 0.75), 0.02, 3500, look('vinyl'))


def feet():
    """Two legs that stick out of the swing, with pink shoes."""
    parts = []
    for s in (1, -1):
        parts.append(limb((s * 0.25, -0.12, 0.3), (s * 0.27, -0.2, 0.95), 0.15, 0.14, '#f6bd97'))
        parts.append(ring((s * 0.27, -0.2, 0.97), 0.13, 0.05, '#fff6ea', turn(x=6)))
        parts.append(melt(0.02, egg((s * 0.27, -0.08, 1.14), (0.17, 0.25, 0.17), '#ff6f91'), egg((s * 0.27, -0.07, 1.27), (0.175, 0.26, 0.07), '#ffc2d0'), paint=0.004))
    return build('feet', melt(0.02, *parts, paint=0.005), (-0.6, -0.5, 0.1), (0.6, 0.35, 1.5), 0.016, 2600, look('cloth'))


# ---- Dress-up ---------------------------------------------------------------


def dress_clay():
    """A dress with a bib for the small ones, on a body of height 1.18."""
    h = 1.18
    whole = spun([(0.36, 0.65), (0.4, 0.68), (0.55, 0.66), (0.85, 0.55), (h - 0.22, 0.45), (h - 0.08, 0.38), (h + 0.03, 0.26)], '#ffffff', squash=0.88)
    whole = bend(whole, lambda p: 0.03 * smoothstep(1.0, 0.36, p[:, 1]) * np.sin(around(p) * 9 + 1.2 * np.sin(around(p) * 2)) + 0.012)
    whole = carve(0.02, whole, spun([(0.2, 0.58), (0.38, 0.585), (0.55, 0.58), (0.85, 0.47), (h, 0.36), (h + 0.1, 0.3)], squash=0.86))

    def region(p):
        waist = p[:, 1] - 0.76
        bib = np.maximum(np.abs(p[:, 0]) - 0.27, np.maximum(p[:, 1] - 0.99, -p[:, 2]))
        return np.minimum(waist, bib), NONE(p)

    whole = keep(0.025, whole, region)
    seam = lambda p: np.maximum(smoothstep(0.012, 0.0, np.abs(p[:, 1] - 0.72)), smoothstep(0.012, 0.0, np.abs(p[:, 1] - 0.45 - 0.02 * np.sin(around(p) * 9))))
    whole = tint(whole, '#c9d4e6', seam)
    return whole


def pinafore():
    """White, coloured in the game."""
    return build('pinafore', dress_clay(), (-0.9, 0.3, -0.8), (0.9, 1.1, 0.9), 0.0145, 9000, look('cloth'))


def pocket():
    """A heart that lies on the front of the dress."""
    whole = dress_clay()
    front = lambda p: (np.maximum(heart_line(p[:, 0] / 0.15, (p[:, 1] - 0.585) / 0.15) * 0.1, 0.1 - p[:, 2]), NONE(p))
    puffed = lambda p: (whole(p)[0] - 0.022, np.broadcast_to(rgb('#ffffff'), (len(p), 3)))
    return build('pocket', keep(0.02, puffed, front), (-0.3, 0.35, 0.2), (0.3, 0.85, 0.9), 0.0085, 1200, look('cloth'))


def heart_line(x, y):
    x = np.abs(x)
    y = y - np.sqrt(x + 0.02) * 0.62 + 0.1
    return np.hypot(x, y) - 0.9


def knob():
    """A round button with a smile."""
    b = egg((0, 0, 0), (0.1, 0.1, 0.045), '#ffc62e')
    b = melt(0.01, b, ring((0, 0, 0.022), 0.072, 0.014, '#ffab1f'), paint=0.004)
    holes = [egg((s * 0.028, 0.0, 0.05), (0.013, 0.02, 0.03), '#8a4a16') for s in (1, -1)]
    return build('knob', melt(0.003, b, *holes, paint=0.002), (-0.14, -0.14, -0.08), (0.14, 0.14, 0.1), 0.006, 900, look('shiny'))


def clasp():
    """The metal loop at the end of a strap."""
    loop = melt(0.02, ring((0, -0.02, 0), 0.125, 0.026, '#f3f5fa'), block((0, 0.13, 0), (0.24, 0.09, 0.07), '#f3f5fa', 0.03))
    return build('clasp', loop, (-0.2, -0.2, -0.08), (0.2, 0.22, 0.08), 0.0085, 900, look('metal'))


# ---- Sunrise and donuts -----------------------------------------------------


def sun():
    ball = egg((0, 0, 0), (1, 0.97, 0.8), '#ffcb2e')
    ball = tint(ball, '#ffe36b', spot((-0.3, 0.5, 0.6), (0.9, 0.8, 0.8), 1))
    ball = tint(ball, '#ff9d2e', lambda p: 0.5 * smoothstep(-0.2, -1.0, p[:, 1]))
    return build('sun', ball, (-1.1, -1.1, -0.95), (1.1, 1.1, 0.95), 0.035, 3500, look('vinyl'))


def ray():
    drop = melt(0.05, egg((0, 0, 0), (0.15, 0.16, 0.12), '#ffab1f'), limb((0, 0.02, 0), (0, 0.34, 0), 0.13, 0.035, '#ffc62e'), paint=0.2)
    return build('ray', drop, (-0.25, -0.25, -0.2), (0.25, 0.5, 0.2), 0.016, 500, look('vinyl'))


def dough():
    ring_ = ring((0, 0, 0), 0.62, 0.36, '#e2a055')
    ring_ = tint(ring_, '#f9dca4', lambda p: smoothstep(0.1, 0.0, np.abs(p[:, 2] + 0.05)) * 0.85)
    return build('dough', ring_, (-1.05, -1.05, -0.42), (1.05, 1.05, 0.42), 0.028, 3600, look('plush'))


def icing():
    """White, so every donut can have its own flavour."""
    drip = lambda p: 0.075 * np.sin(np.arctan2(p[:, 1], p[:, 0]) * 7) + 0.035 * np.sin(np.arctan2(p[:, 1], p[:, 0]) * 11 + 1)
    shape = keep(0.06, ring((0, 0, 0.03), 0.62, 0.375, '#ffffff'), lambda p: (0.02 + drip(p) - p[:, 2], NONE(p)))
    return build('icing', shape, (-1.1, -1.1, -0.2), (1.1, 1.1, 0.5), 0.024, 5000, look('shiny'))


def tray():
    """A wooden tray for the sprinkles."""
    shape = block((0, 0, 0), (5.6, 0.5, 2.9), '#d8955a', 0.2)
    shape = carve(0.08, shape, block((0, 0.32, 0), (5.1, 0.6, 2.4), r=0.2), colour='#f3c48d')
    handles = [block((s * 2.95, 0.12, 0), (0.5, 0.22, 1.1), '#d8955a', 0.1) for s in (1, -1)]
    holes = [block((s * 3.0, 0.12, 0), (0.18, 0.6, 0.66), r=0.08) for s in (1, -1)]
    shape = carve(0.03, melt(0.08, shape, *handles), *holes)
    shape = tint(shape, '#b87440', lambda p: 0.22 * (0.5 + 0.5 * np.sin(p[:, 2] * 22 + np.sin(p[:, 0] * 1.6) * 1.5)))
    return build('tray', shape, (-3.4, -0.35, -1.6), (3.4, 0.4, 1.6), 0.036, 5000, look('vinyl'))


def pointer():
    """The helper hand: a white cartoon glove with one finger out. The fingertip is near 0."""
    white = '#ffffff'
    palm = melt(0.12, egg((0.16, -0.98, 0), (0.37, 0.34, 0.2), white), egg((0.16, -1.2, 0), (0.27, 0.2, 0.17), white))
    index = limb((-0.06, -0.85, 0.02), (0, -0.1, 0.02), 0.14, 0.125, white)
    folded = [
        limb((x, y - 0.12, 0.05), (x, y, 0.1), 0.115, 0.115, white)
        for x, y in ((0.17, -0.68), (0.35, -0.75), (0.5, -0.87))
    ]
    thumb = melt(0.03, limb((-0.12, -1.02, 0.08), (-0.3, -0.78, 0.1), 0.115, 0.1, white))
    return build('pointer', melt(0.022, melt(0.05, palm, index), *folded, thumb), (-0.6, -1.6, -0.4), (0.8, 0.15, 0.45), 0.018, 5000, look('vinyl'))


def cuff():
    band = lambda p: (np.hypot(np.hypot((p[:, 0] - 0.16) / 0.27, p[:, 2] / 0.17) - 1, 0) * 0.17 - 0.0, NONE(p))
    ring_ = lambda p: (np.hypot(band(p)[0], np.maximum(np.abs(p[:, 1] + 1.4) - 0.05, 0)) - 0.055, np.broadcast_to(rgb('#ffffff'), (len(p), 3)))
    return build('cuff', ring_, (-0.35, -1.6, -0.4), (0.65, -1.2, 0.4), 0.018, 1500, look('vinyl'))


FUN = [pointer, cuff, bowl, soup, noodles, topping, chopstick, ride, coin, bucket, feet, pinafore, pocket, knob, clasp, sun, ray, dough, icing, tray]

if __name__ == '__main__':
    props.main({'fun': FUN})
