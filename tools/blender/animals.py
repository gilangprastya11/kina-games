"""The animals. Each has a head, a body and legs, so they can nod and hop.

    blender -b -P tools/blender/animals.py -- <name> <out.glb> [preview.png]

Heads and bodies are shaped around their own middle and then put in place.
"""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np

import ship
import studio
from clay import *

TAU = 2 * np.pi


def pair(fn):
    """Left and right copies."""
    return [fn(-1), fn(1)]


def dots(count, seed=0):
    """Points spread evenly over a ball."""
    k = np.arange(count) + 0.5
    y, a = 1 - 2 * k / count, k * 2.39996 + seed
    r = np.sqrt(1 - y * y)
    return np.float32(np.stack([np.cos(a) * r, y, np.sin(a) * r], 1))


def curls(count, size, depth, seed=0):
    """Round woolly bumps for use with bend."""
    d = dots(count, seed)

    def f(p):
        u = p / (np.linalg.norm(p, axis=1, keepdims=True) + 1e-6)
        near = (u @ d.T).max(axis=1)
        a = np.arccos(np.clip(near, -1, 1)) / size
        return depth * np.sqrt(np.clip(1 - a * a, 0, 1))

    return f


def four_legs(w, d, r, colour, foot, top=0.62, foot_y=0.13):
    legs = []
    for x in (-w, w):
        for z in (-d, d):
            leg = melt(0.03, limb((x, r * 0.95, z), (x * 0.9, top, z * 0.9), r, r * 1.12, colour), egg((x, foot_y, z + 0.02), (r * 1.12, foot_y, r * 1.18), foot), paint=0.004)
            legs.append(leg)
    flat = lambda p: (-p[:, 1], np.zeros((len(p), 3), np.float32))
    return keep(0.03, melt(0.02, *legs), flat)


def cheeks(shape, x, y, z, colour='#ff9d9d', r=0.17, k=0.55):
    for s in (-1, 1):
        a = spot((s * x, y, z), r, 1.0)
        shape = tint(shape, colour, lambda p, a=a: a(p) * k)
    return shape


def wings(shape, x, y, z, size, colour, rows=3):
    """Folded wings with feather steps along the lower edge."""
    out = []
    for s in (-1, 1):
        feathers = []
        for i in range(rows):
            t = i / max(1, rows - 1)
            feathers.append(egg((s * x, y - 0.1 * i * size, z - 0.2 * t * size), (0.11 * size, 0.2 * size, (0.44 - 0.07 * i) * size), colour, turn(x=-16 - 7 * i, z=s * 12)))
        out.append(melt(0.018, *feathers))
    return melt(0.03, shape, *out, paint=0.01)


def sapi():
    white, brown, pink = '#fff8ee', '#7a4a2e', '#f6b3ab'
    head = melt(0.16, egg((0, 0.04, 0), (0.5, 0.47, 0.44), white), egg((0, -0.2, 0.3), (0.35, 0.24, 0.24), pink), paint=0.03)
    head = carve(0.04, head, *pair(lambda s: egg((s * 0.13, -0.14, 0.55), (0.045, 0.055, 0.06))), colour='#b5655f')
    head = carve(0.012, head, keep(0.01, ring((0, -0.16, 0.42), 0.17, 0.012, rot=turn(x=12)), block((0, -0.36, 0.4), (0.26, 0.2, 0.7), r=0.02)), colour='#a85a55')
    patch = spot((0.27, 0.17, 0.32), (0.27, 0.3, 0.4), 0.2)
    head = tint(head, brown, patch)
    ears = pair(lambda s: carve(0.03, egg((s * 0.6, 0.14, -0.02), (0.25, 0.12, 0.08), brown, turn(z=-s * 14)), egg((s * 0.63, 0.13, 0.08), (0.17, 0.065, 0.06), rot=turn(z=-s * 14)), colour=pink))
    horns = pair(lambda s: limb((s * 0.22, 0.42, 0), (s * 0.33, 0.68, 0.02), 0.085, 0.035, '#ecd6a6'))
    tuft = [limb((x, 0.42, 0.18), (x * 1.6, 0.3 + abs(x) * 0.4, 0.42), 0.075, 0.03, brown) for x in (-0.09, 0.02, 0.12)]
    head = melt(0.05, head, *ears, *horns, melt(0.03, *tuft), paint=0.006)
    head = cheeks(head, 0.38, -0.08, 0.3)
    body = melt(0.2, egg((0, 0, 0), (0.7, 0.6, 0.82), white), egg((0, -0.06, 0.35), (0.6, 0.54, 0.5), white), egg((0, 0.28, 0.52), (0.36, 0.36, 0.34), white))
    for at, r in (((-0.6, 0.2, 0.1), (0.34, 0.36, 0.34)), ((0.6, 0.1, -0.35), (0.36, 0.34, 0.42)), ((0.45, -0.3, 0.6), (0.24, 0.2, 0.24)), ((-0.2, 0.55, -0.5), (0.4, 0.3, 0.3))):
        body = tint(body, brown, spot(at, r, 0.16))
    udder = egg((0, -0.56, -0.2), (0.24, 0.15, 0.24), pink)
    tail = melt(0.05, limb((0.1, 0.3, -0.78), (0.42, 0.02, -0.98), 0.05, 0.04, white), egg((0.48, -0.08, -1.0), (0.09, 0.15, 0.09), brown))
    collar = ring((0, 0.2, 0.62), 0.43, 0.055, '#e2383f', turn(x=-28))
    bell = melt(0.03, spun([(-0.2, 0.15), (-0.17, 0.155), (-0.06, 0.12), (0.03, 0.08)], '#ffc52e', (0, -0.2, 1.0)), egg((0, -0.41, 1.0), 0.045, '#9a6a14'), paint=0.004)
    body = melt(0.02, melt(0.06, body, udder, tail, paint=0.01), collar, bell, paint=0.004)
    return dict(head=head, body=body, legs=four_legs(0.37, 0.43, 0.165, white, '#5a4038'), at=(0, 1.5, 0.72), up=0.85, look='plush')


def kucing():
    fur, cream, dark, pink = '#ff9c3f', '#fff0da', '#d9691c', '#f0677f'
    head = melt(0.12, egg((0, 0, 0), (0.56, 0.47, 0.45), fur), *pair(lambda s: egg((s * 0.32, -0.14, 0.12), (0.25, 0.22, 0.24), fur)))
    ears = []
    for s in (-1, 1):
        ear = limb((s * 0.31, 0.28, 0), (s * 0.43, 0.62, 0), 0.2, 0.045, fur)
        ears.append(carve(0.03, ear, limb((s * 0.33, 0.32, 0.17), (s * 0.42, 0.55, 0.09), 0.11, 0.02), colour='#ffb9bd'))
    head = melt(0.06, head, *ears)
    head = melt(0.06, head, *pair(lambda s: egg((s * 0.09, -0.17, 0.4), (0.125, 0.095, 0.1), cream)), egg((0, -0.27, 0.36), (0.1, 0.07, 0.09), cream), paint=0.02)
    head = melt(0.012, head, egg((0, -0.085, 0.49), (0.055, 0.038, 0.035), pink), paint=0.004)
    for x, w in ((0, 0.045), (-0.16, 0.04), (0.16, 0.04)):
        head = tint(head, dark, spot((x, 0.42, 0.24), (w, 0.2, 0.26), 0.35))
    for s in (-1, 1):
        for y in (-0.02, -0.16):
            head = tint(head, dark, spot((s * 0.56, y, 0.12), (0.17, 0.035, 0.22), 0.4))
    head = cheeks(head, 0.36, -0.12, 0.33, '#ff7f6e', 0.14, 0.5)
    body = melt(0.1, egg((0, -0.04, 0), (0.48, 0.5, 0.5), fur), egg((0, 0.2, 0.1), (0.36, 0.4, 0.36), fur))
    body = tint(body, cream, spot((0, 0.02, 0.5), (0.32, 0.46, 0.3), 0.25))
    for z in (-0.28, -0.05, 0.18):
        for s in (-1, 1):
            body = tint(body, dark, spot((s * 0.5, 0.2, z), (0.22, 0.24, 0.055), 0.4))
    path = spline([(0.25, -0.25, -0.35), (0.6, -0.2, -0.45), (0.8, 0.1, -0.4), (0.72, 0.42, -0.35), (0.84, 0.62, -0.3)], 9)
    tail = melt(0.05, *[limb(path[i], path[i + 1], 0.1, 0.1, dark if i in (3, 5) else cream if i > 6 else fur) for i in range(8)], paint=0.01)
    body = melt(0.05, body, tail, paint=0.006)
    return dict(head=head, body=body, legs=four_legs(0.26, 0.24, 0.135, fur, cream, 0.5, 0.1), at=(0, 1.38, 0.2), up=0.65, look='plush')


def ayam():
    white, red, orange = '#fffdf6', '#e8303a', '#ffa41c'
    head = melt(0.1, egg((0, 0.02, 0), (0.36, 0.37, 0.35), white), egg((0, -0.3, -0.06), (0.32, 0.26, 0.32), white))
    comb = melt(0.05, *[egg((0, y, z), (0.065, h, 0.12), red) for y, z, h in ((0.4, 0.17, 0.14), (0.47, 0.0, 0.18), (0.4, -0.17, 0.15))])
    beak = melt(0.02, limb((0, -0.01, 0.3), (0, -0.045, 0.52), 0.1, 0.025, orange), limb((0, -0.08, 0.3), (0, -0.09, 0.44), 0.07, 0.025, '#ee8a12'))
    wattle = melt(0.02, *pair(lambda s: egg((s * 0.05, -0.23, 0.34), (0.055, 0.12, 0.05), red)))
    head = cheeks(melt(0.02, head, comb, beak, wattle, paint=0.004), 0.25, -0.05, 0.25, '#ff8f7a', 0.11, 0.7)
    body = melt(0.2, egg((0, -0.02, 0), (0.68, 0.6, 0.68), white), egg((0, 0.3, 0.2), (0.4, 0.42, 0.38), white), egg((0, 0.3, -0.55), (0.32, 0.3, 0.3), white))
    tail = [egg((x, 0.62 - abs(x) * 0.5, -0.82), (0.11, 0.36, 0.16), white, turn(x=-34, z=-x * 90)) for x in (-0.26, 0, 0.26)]
    body = melt(0.035, wings(body, 0.62, 0.08, 0.02, 0.95, '#f3e6d2'), *tail)
    frill = curls(90, 0.2, 0.012)
    body = bend(body, lambda p: frill(p) * smoothstep(0.1, -0.3, p[:, 1]))
    feet = []
    for s in (-1, 1):
        feet.append(limb((s * 0.2, 0.05, 0.05), (s * 0.2, 0.3, 0), 0.05, 0.055, orange))
        for a in (-0.5, 0, 0.5):
            feet.append(limb((s * 0.2, 0.045, 0.06), (s * 0.2 + np.sin(a) * 0.18, 0.04, 0.06 + np.cos(a) * 0.2), 0.045, 0.038, orange))
    return dict(head=head, body=body, legs=melt(0.02, *feet), at=(0, 1.5, 0.28), up=0.72, look='plush')


def anakAyam():
    y, deep, orange = '#ffd43a', '#ffb91c', '#ff8a1c'
    head = melt(0.05, egg((0, 0, 0), (0.35, 0.33, 0.33), y), *[limb((0, 0.3, 0), (x, 0.44, z), 0.035, 0.018, y) for x, z in ((-0.07, 0), (0.01, 0.04), (0.08, -0.02))])
    beak = melt(0.012, limb((0, 0.0, 0.29), (0, -0.02, 0.43), 0.07, 0.02, orange), limb((0, -0.045, 0.28), (0, -0.055, 0.37), 0.05, 0.02, '#ea7410'))
    head = cheeks(melt(0.015, head, beak, paint=0.004), 0.22, -0.05, 0.24, '#ff7d55', 0.09, 0.8)
    body = melt(0.1, egg((0, 0, 0), (0.37, 0.32, 0.36), y), limb((0, 0.06, -0.3), (0, 0.17, -0.42), 0.09, 0.04, y))
    body = wings(body, 0.34, 0.02, 0.02, 0.5, deep, 2)
    feet = []
    for s in (-1, 1):
        feet.append(limb((s * 0.12, 0.03, 0.03), (s * 0.12, 0.16, 0), 0.03, 0.035, orange))
        feet += [limb((s * 0.12, 0.028, 0.04), (s * 0.12 + np.sin(a) * 0.1, 0.026, 0.04 + np.cos(a) * 0.12), 0.028, 0.022, orange) for a in (-0.5, 0, 0.5)]
    return dict(head=head, body=body, legs=melt(0.012, *feet), at=(0, 0.82, 0.08), up=0.38, look='plush', fine=0.6)


def bebek():
    y, deep, orange = '#ffcf2e', '#ffb514', '#ff8420'
    head = melt(0.05, egg((0, 0, 0), (0.42, 0.41, 0.41), y), *[limb((0, 0.36, -0.02), (x, 0.54, z), 0.05, 0.025, y) for x, z in ((-0.05, -0.05), (0.06, 0.0))])
    bill = melt(0.05, egg((0, -0.07, 0.42), (0.2, 0.07, 0.19), orange), egg((0, -0.055, 0.56), (0.16, 0.045, 0.11), orange))
    under = egg((0, -0.14, 0.42), (0.15, 0.045, 0.17), '#e76a10')
    head = cheeks(melt(0.015, head, bill, under, paint=0.004), 0.3, -0.06, 0.28, '#ff7d45', 0.12, 0.7)
    body = melt(0.16, egg((0, -0.03, 0.02), (0.6, 0.45, 0.72), y), egg((0, 0.28, 0.24), (0.32, 0.34, 0.32), y), limb((0, 0.12, -0.55), (0, 0.42, -0.88), 0.24, 0.06, y))
    body = wings(body, 0.54, 0.06, 0.02, 0.95, deep)
    feet = []
    for s in (-1, 1):
        feet.append(limb((s * 0.22, 0.05, 0.02), (s * 0.22, 0.22, 0), 0.05, 0.06, orange))
        feet += [limb((s * 0.22, 0.045, 0.06), (s * 0.22 + np.sin(a) * 0.17, 0.04, 0.06 + np.cos(a) * 0.24), 0.05, 0.045, orange) for a in (-0.5, 0, 0.5)]
    return dict(head=head, body=body, legs=melt(0.06, *feet), at=(0, 1.25, 0.3), up=0.55, look='vinyl')


def domba():
    wool, face, pink = '#fff6e6', '#5a463f', '#ee8f98'
    head = melt(0.08, egg((0, 0.02, 0), (0.33, 0.36, 0.32), face), egg((0, -0.18, 0.13), (0.23, 0.2, 0.22), face))
    head = melt(0.03, head, *pair(lambda s: carve(0.02, egg((s * 0.44, 0.06, 0), (0.2, 0.1, 0.07), face, turn(z=-s * 24)), egg((s * 0.46, 0.05, 0.07), (0.13, 0.05, 0.05), rot=turn(z=-s * 24)), colour=pink)))
    head = tint(head, '#ffffff', lambda p: np.maximum(spot((-0.145, 0.05, 0.3), (0.135, 0.15, 0.2), 0.12)(p), spot((0.145, 0.05, 0.3), (0.135, 0.15, 0.2), 0.12)(p)))
    head = melt(0.012, head, egg((0, -0.13, 0.35), (0.06, 0.04, 0.03), pink), paint=0.004)
    cap = curls(60, 0.3, 0.07, 1)
    top = bend(egg((0, 0, 0), (0.33, 0.2, 0.28), wool), cap)
    head = melt(0.02, head, lambda p: top(p - np.float32([0, 0.33, 0.02])), paint=0.004)
    fluff = curls(120, 0.21, 0.1)
    body = bend(egg((0, 0, 0), (0.62, 0.55, 0.68), wool), fluff)
    # Deeper cream between the curls.
    body = tint(body, '#dcc4a0', lambda p: 0.6 * (1 - fluff(p) / 0.1) ** 2)
    return dict(head=head, body=body, legs=four_legs(0.28, 0.28, 0.105, face, '#392b28', 0.6, 0.09), at=(0, 1.3, 0.62), up=0.85, look='plush')


def gajah():
    grey, deep, pink = '#86aede', '#5f87bd', '#ffb3c4'
    path = spline([(0, 0.0, 0.42), (0, -0.2, 0.68), (0, -0.46, 0.76), (0, -0.63, 0.92), (0, -0.5, 1.1)], 13)
    r = np.linspace(0.21, 0.115, 13)
    trunk = melt(0.05, *[limb(path[i], path[i + 1], r[i], r[i + 1], grey) for i in range(12)])
    along = lambda p: np.linalg.norm(p[:, None] - path[None], axis=2).argmin(axis=1)
    trunk = carve(0.03, trunk, limb(path[-1], path[-1] + np.float32([0, 0.1, 0.1]), 0.05, 0.06), colour=deep)
    head = melt(0.12, egg((0, 0.02, 0), (0.62, 0.6, 0.58), grey), egg((0, 0.3, 0.08), (0.42, 0.34, 0.42), grey), *pair(lambda s: egg((s * 0.32, -0.2, 0.26), (0.25, 0.24, 0.24), grey)), trunk)
    head = bend(head, lambda p: -0.012 * smoothstep(0.55, 0.7, p[:, 2]) * (0.5 + 0.5 * np.cos((p[:, 1] - p[:, 2] * 0.6) * 62)) ** 3)
    head = carve(0.012, head, keep(0.01, ring((0, -0.12, 0.5), 0.3, 0.014, rot=turn(x=20)), block((0, -0.44, 0.5), (0.5, 0.18, 0.7), r=0.02)), colour=deep)
    head = cheeks(head, 0.42, -0.1, 0.42, '#ff8fae', 0.17, 0.8)
    head = melt(0.03, head, *[limb((x, 0.6, 0.08), (x * 2.2, 0.75, 0.12), 0.035, 0.015, deep) for x in (-0.06, 0.02, 0.09)], paint=0.02)

    def ear(s):
        flap = melt(0.12, egg((s * 0.34, 0.06, 0), (0.42, 0.44, 0.09), grey), egg((s * 0.28, -0.26, 0), (0.28, 0.28, 0.085), grey))
        inner = melt(0.12, egg((s * 0.37, 0.05, 0.11), (0.32, 0.33, 0.08)), egg((s * 0.3, -0.24, 0.11), (0.19, 0.19, 0.07)))
        return carve(0.04, flap, inner, colour=pink)

    body = melt(0.2, egg((0, 0, 0), (0.8, 0.74, 0.9), grey), egg((0, 0.24, 0.45), (0.5, 0.5, 0.46), grey))
    body = tint(body, '#b9d3f2', spot((0, -0.35, 0.55), (0.6, 0.6, 0.6), 0.9))
    tail = melt(0.03, limb((0.05, 0.25, -0.86), (0.2, -0.12, -1.02), 0.05, 0.03, grey), egg((0.22, -0.2, -1.03), (0.06, 0.11, 0.06), deep))
    legs = four_legs(0.44, 0.44, 0.235, grey, grey, 0.75, 0.15)
    for x in (-0.44, 0.44):
        for z in (-0.44, 0.44):
            for a in (-0.6, 0, 0.6):
                legs = tint(legs, '#fff3e4', spot((x + np.sin(a) * 0.25, 0.08, z + 0.02 + np.cos(a) * 0.26), (0.085, 0.09, 0.09), 0.25))
    return dict(head=head, body=melt(0.03, body, tail), legs=legs, ear_l=ear(-1), ear_r=ear(1), ear_at=(0.46, 0.08, -0.05), at=(0, 1.75, 0.72), up=0.98, look='vinyl')


def jago():
    """The rooster who wakes the sun: golden brown with a grand tail."""
    gold, red, orange, deep = '#ffb347', '#e8303a', '#ffa41c', '#c9572b'
    head = melt(0.1, egg((0, 0.02, 0), (0.36, 0.38, 0.35), gold), egg((0, -0.32, -0.06), (0.36, 0.28, 0.34), '#ff8f3a'))
    comb = melt(0.05, *[egg((0, y, z), (0.07, h, 0.13), red) for y, z, h in ((0.42, 0.2, 0.17), (0.52, 0.02, 0.23), (0.44, -0.18, 0.18))])
    beak = melt(0.02, limb((0, -0.01, 0.3), (0, -0.045, 0.52), 0.1, 0.025, '#ffd23f'), limb((0, -0.08, 0.3), (0, -0.09, 0.44), 0.07, 0.025, orange))
    wattle = melt(0.02, *pair(lambda s: egg((s * 0.06, -0.25, 0.34), (0.065, 0.15, 0.055), red)))
    head = cheeks(melt(0.02, head, comb, beak, wattle, paint=0.004), 0.25, -0.05, 0.25, '#ff6f5a', 0.11, 0.7)
    body = melt(0.2, egg((0, -0.02, 0), (0.64, 0.6, 0.66), deep), egg((0, 0.32, 0.2), (0.42, 0.42, 0.4), '#ff8f3a'), egg((0, 0.28, -0.5), (0.3, 0.3, 0.3), deep), paint=0.16)
    feathers = []
    for x, lift, colour in ((-0.34, 0.0, '#2f9e8f'), (-0.17, 0.16, '#3f6fd0'), (0.0, 0.24, '#2f9e8f'), (0.17, 0.16, '#7a55c9'), (0.34, 0.0, '#3f6fd0')):
        path = spline([(x * 0.4, 0.2, -0.6), (x * 0.9, 0.75 + lift, -0.82), (x * 1.6, 1.0 + lift, -1.1), (x * 2.0, 0.72 + lift * 0.8, -1.28)], 8)
        r = (0.09, 0.13, 0.15, 0.15, 0.14, 0.12, 0.09, 0.05)
        feathers.append(melt(0.02, *[limb(path[i], path[i + 1], r[i], r[i + 1], colour) for i in range(7)]))
    body = melt(0.03, wings(body, 0.58, 0.08, 0.02, 0.95, '#8f3b1f'), *feathers, paint=0.01)
    feet = []
    for s in (-1, 1):
        feet.append(limb((s * 0.2, 0.05, 0.05), (s * 0.2, 0.3, 0), 0.055, 0.06, '#ffd23f'))
        for a in (-0.5, 0, 0.5):
            feet.append(limb((s * 0.2, 0.045, 0.06), (s * 0.2 + np.sin(a) * 0.18, 0.04, 0.06 + np.cos(a) * 0.2), 0.05, 0.042, '#ffd23f'))
    return dict(head=head, body=body, legs=melt(0.02, *feet), at=(0, 1.5, 0.28), up=0.72, look='plush')


def dino():
    """A round green dinosaur with a saddle, to ride on."""
    green, light, spike = '#6fce5e', '#d6f29a', '#ffb52e'
    head = melt(0.14, egg((0, 0.08, 0), (0.5, 0.48, 0.48), green), egg((0, -0.14, 0.3), (0.46, 0.32, 0.4), green))
    head = tint(head, light, spot((0, -0.42, 0.4), (0.5, 0.24, 0.5), 0.6))
    smile = keep(0.01, ring((0, 0.02, 0.672), 0.27, 0.024, '#2f7a35'), lambda p: (p[:, 1] + 0.13, np.zeros((len(p), 3), np.float32)))
    head = carve(0.012, head, *pair(lambda s: egg((s * 0.13, 0.0, 0.67), (0.03, 0.035, 0.05))), colour='#3d8a3a')
    head = melt(0.006, head, smile, paint=0.003)
    head = melt(0.03, cheeks(head, 0.36, -0.12, 0.44, '#ff8fa0', 0.16, 0.8), egg((0, 0.56, -0.02), (0.07, 0.17, 0.17), spike, turn(x=-20)), egg((0, 0.4, -0.38), (0.07, 0.16, 0.17), spike, turn(x=-60)), paint=0.006)
    neck = limb((0, 0.2, 0.45), (0, 0.8, 0.74), 0.42, 0.34, green)
    path = spline([(0, -0.05, -0.6), (0, -0.12, -1.0), (0.05, 0.1, -1.3), (0.1, 0.45, -1.36)], 8)
    r = np.linspace(0.42, 0.08, 8)
    tail = melt(0.05, *[limb(path[i], path[i + 1], r[i], r[i + 1], green) for i in range(7)])
    body = melt(0.18, egg((0, 0, 0), (0.7, 0.64, 0.88), green), neck, tail)
    body = tint(body, light, lambda p: smoothstep(-0.12, -0.4, p[:, 1]) * smoothstep(0.62, 0.35, np.abs(p[:, 0])))
    for x, y, z, k in ((0.62, 0.16, -0.42, 0.13), (-0.62, 0.16, -0.42, 0.13), (0.5, 0.36, 0.52, 0.1), (-0.5, 0.36, 0.52, 0.1), (0.3, 0.3, -0.86, 0.09)):
        body = tint(body, '#4fae48', spot((x, y, z), k, 0.25))
    saddle = keep(0.05, bend(egg((0, 0, 0), (0.7, 0.64, 0.88), '#ff6f91'), lambda p: 0.07), lambda p: (np.maximum(np.abs(p[:, 2] + 0.08) - 0.36, -0.02 - p[:, 1]), np.zeros((len(p), 3), np.float32)))
    saddle = tint(saddle, '#ffd23f', lambda p: smoothstep(0.02, 0.0, np.abs(np.abs(p[:, 2] + 0.08) - 0.27) - 0.03))
    body = melt(0.015, body, saddle, *[egg((0.02, y, z), (0.07, 0.15, 0.15), spike, turn(x=a)) for y, z, a in ((0.52, -0.72, -40), (0.2, -1.06, -70))], paint=0.005)
    legs = four_legs(0.4, 0.42, 0.23, green, '#ffd23f', 0.72, 0.12)
    return dict(head=head, body=body, legs=legs, at=(0, 2.05, 0.86), up=0.92, look='vinyl')


ANIMALS = dict(jago=jago, dino=dino, sapi=sapi, kucing=kucing, ayam=ayam, anakAyam=anakAyam, bebek=bebek, domba=domba, gajah=gajah)


def make(name):
    a = ANIMALS[name]()
    m = studio.material(a['look'], 0.75 if a['look'] == 'plush' else 0.4, skin=0.1)
    v = 0.02 * a.get('fine', 1)
    place = {'head': a['at'], 'body': (0, a['up'], 0), 'legs': (0, 0, 0)}
    big = 1.35
    objects = [
        build('head', a['head'], (-1.0, -0.9, -0.75), (1.0, 0.95, 1.35), v, 6500, m),
        build('body', a['body'], (-big, -0.85, -big - 0.1), (big, 1.4, big), v * 1.15, 6500, m),
        build('legs', a['legs'], (-0.9, -0.02, -0.9), (0.9, 1.0, 0.9), v, 3000, m),
    ]
    for side in ('l', 'r'):
        if 'ear_' + side in a:
            s = -1 if side == 'l' else 1
            objects.append(build('ear_' + side, a['ear_' + side], (-0.95, -0.7, -0.25), (0.95, 0.7, 0.25), v, 1600, m))
            x, y, z = a['ear_at']
            place['ear_' + side] = tuple(np.float32(a['at']) + np.float32([s * x, y, z]))
    for o in objects:
        o.location = to_blender(np.float32([place[o.name.split('.')[0]]]))[0]
    bpy.context.view_layer.update()
    return objects


def main():
    name, out = sys.argv[sys.argv.index('--') + 1 :][:2]
    t = time.time()
    studio.fresh()
    objects = make(name)
    ship.shade(objects)
    ship.export(objects, out)
    print('BUILD', name, round(time.time() - t, 1), 's', sum(len(o.data.loop_triangles) for o in objects), 'triangles')
    if sys.argv[-1].endswith('.png'):
        studio.portrait()
        high = 1.5 if name == 'anakAyam' else 2.7
        studio.camera((high * 0.75, high * 0.72, high * 3), (0, high * 0.44, 0), 26)
        studio.shoot(sys.argv[-1], 480, 480, 32)
        print('SHOT', name)


if __name__ == '__main__':
    main()
