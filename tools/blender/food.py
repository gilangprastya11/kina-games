"""All the food, in one file with a piece for each.

    blender -b -P tools/blender/food.py -- <out.glb> [preview.png]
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


def move(shape, at):
    at = np.float32(at)
    return lambda p: shape(p - at)


def around(p):
    return np.arctan2(p[:, 0], p[:, 2])


def leaf(at, way, long, wide, colour, thick=0.022):
    """A leaf with a fold along the middle."""
    way = np.float32(way) / np.linalg.norm(way)
    side = np.cross(way, [0, 1, 0.01])
    side /= np.linalg.norm(side)
    rot = np.float32(np.stack([way, np.cross(side, way), side], 1))
    at = np.float32(at)
    middle = at + way * long / 2
    body = egg(middle, (long / 2, thick, wide / 2), colour, rot)

    def fold(p):
        q = (p - middle) @ rot
        return -0.02 * np.exp(-((q[:, 2] / 0.02) ** 2)) + 0.12 * np.abs(q[:, 2]) * 0
    return bend(body, fold)


def apel():
    red = '#e3222f'
    body = melt(0.3, egg((0, 0.07, 0), (0.45, 0.34, 0.45), red), egg((0, -0.12, 0), (0.33, 0.31, 0.33), red))
    # Five soft feet, only at the bottom.
    body = bend(body, lambda p: 0.018 * np.cos(around(p) * 5) * smoothstep(-0.18, -0.4, p[:, 1]))
    body = carve(0.16, body, egg((0, 0.47, 0), (0.09, 0.15, 0.09)), egg((0, -0.5, 0), (0.09, 0.12, 0.09)))
    body = tint(body, '#ffb53a', lambda p: 0.75 * smoothstep(0.24, 0.42, p[:, 1]) * smoothstep(0.28, 0.05, np.hypot(p[:, 0], p[:, 2])))
    body = tint(body, '#ff8a4a', lambda p: 0.2 * np.clip(np.sin(around(p) * 23) * np.sin(around(p) * 9 + 1), 0, 1) * smoothstep(-0.3, 0.2, p[:, 1]))
    stem = limb((0, 0.28, 0), (0.05, 0.56, 0), 0.03, 0.04, '#6b4022')
    return melt(0.012, body, stem, leaf((0.04, 0.46, 0), (1, 0.45, 0.3), 0.36, 0.2, '#4fae3c'), paint=0.004)


def pisang():
    path = spline([(-0.5, 0.36, 0), (-0.38, 0.02, 0), (-0.05, -0.2, 0), (0.3, -0.12, 0), (0.52, 0.2, 0)], 15)
    r = 0.155 * np.float32([0.34, 0.5, 0.72, 0.88, 0.97, 1, 1, 1, 1, 0.98, 0.93, 0.84, 0.68, 0.46, 0.28])
    body = melt(0.05, *[limb(path[i], path[i + 1], r[i], r[i + 1], '#ffd12b') for i in range(14)])
    # Five soft edges along the fruit.
    def edges(p):
        i = np.linalg.norm(p[:, None] - path[None], axis=2).argmin(axis=1)
        q = p - path[i]
        up = path[i] * [1, 1, 0]
        up = up / (np.linalg.norm(up, axis=1, keepdims=True) + 1e-6)
        a = np.arctan2(q[:, 2], (q * up).sum(1))
        return 0.009 * np.cos(a * 5)
    body = bend(body, edges)
    body = tint(body, '#a7c23a', lambda p: 0.6 * smoothstep(-0.36, -0.46, p[:, 0]))
    ends = [limb(path[0], path[0] + np.float32([-0.02, 0.12, 0]), 0.05, 0.055, '#8a6a26'), egg(path[-1] + np.float32([0.02, 0.03, 0]), 0.05, '#5a4020')]
    return melt(0.02, body, *ends, paint=0.012)


def wortel():
    body = spun([(-0.62, 0.012), (-0.56, 0.05), (-0.35, 0.11), (0.0, 0.18), (0.26, 0.235), (0.38, 0.2), (0.43, 0.09)], '#ff7a1a')
    rng = np.random.default_rng(1)
    for y in np.linspace(-0.45, 0.32, 11):
        a = rng.random() * 6
        cut = lambda p, y=y, a=a: 0.016 * np.exp(-(((p[:, 1] - y) / 0.014) ** 2)) * smoothstep(-0.2, 0.7, np.cos(around(p) - a))
        body = bend(body, lambda p, cut=cut: -cut(p))
        body = tint(body, '#c94f08', lambda p, cut=cut: cut(p) * 32)
    top = []
    for i, a in enumerate(np.linspace(0, 6.28, 6, endpoint=False)):
        tip = np.float32([np.cos(a) * 0.2, 0.78 + 0.1 * (i % 2), np.sin(a) * 0.14])
        top.append(limb((0, 0.4, 0), tip * [0.6, 0.8, 0.6], 0.035, 0.028, '#4ba83a'))
        top += [egg(tip * [k, 0.7 + 0.3 * k, k], (0.075, 0.07, 0.07), '#5fc04a') for k in (0.6, 0.85, 1.05)]
    return melt(0.02, body, melt(0.02, *top), paint=0.006)


def florets(r, seed=0):
    k = np.arange(46) + 0.5
    y, a = 1 - 1.35 * k / 46, k * 2.39996 + seed
    s = np.sqrt(np.clip(1 - y * y, 0, 1))
    d = np.float32(np.stack([np.cos(a) * s, y, np.sin(a) * s], 1))

    def f(p):
        u = p / (np.linalg.norm(p, axis=1, keepdims=True) + 1e-6)
        x = np.arccos(np.clip((u @ d.T).max(axis=1), -1, 1)) / 0.31
        return r * 0.17 * np.sqrt(np.clip(1 - x * x, 0, 1))

    ball = bend(egg((0, 0, 0), (r * 0.88, r * 0.8, r * 0.88), '#3f9a3a'), f)
    return tint(ball, '#1f5e24', lambda p: 0.75 * (1 - f(p) / (r * 0.17)) ** 1.5)


def brokoli():
    stem = melt(0.06, limb((0, -0.45, 0), (0, 0.05, 0), 0.15, 0.13, '#a6d465'), *[limb((0, -0.1, 0), (np.cos(a) * 0.24, 0.12, np.sin(a) * 0.2), 0.08, 0.08, '#a6d465') for a in np.arange(5) * 1.2566])
    tops = [move(florets(r, i), at) for i, (at, r) in enumerate([((0, 0.32, 0), 0.28), ((-0.27, 0.15, 0.03), 0.22), ((0.27, 0.15, 0.02), 0.22), ((0.02, 0.13, 0.24), 0.22), ((0, 0.14, -0.22), 0.21)])]
    return melt(0.015, stem, *tops, paint=0.004)


def stroberi():
    red = '#ee2440'
    body = melt(0.06, spun([(-0.43, 0.05), (-0.38, 0.12), (-0.2, 0.25), (0.04, 0.35), (0.2, 0.35), (0.3, 0.24), (0.33, 0.1)], red))
    k = np.arange(74) + 0.5
    y = 0.27 - 0.62 * k / 74
    a = k * 2.39996
    r = np.interp(y, [-0.43, -0.38, -0.2, 0.04, 0.2, 0.3], [0.05, 0.12, 0.25, 0.35, 0.35, 0.24])
    seeds = np.float32(np.stack([np.sin(a) * r, y, np.cos(a) * r], 1))
    near = lambda p: np.linalg.norm((p[:, None] - seeds[None]) * np.float32([1, 0.65, 1]), axis=2).min(axis=1)
    body = bend(body, lambda p: -0.022 * smoothstep(0.05, 0.015, near(p)))
    body = tint(body, '#ffd873', lambda p: smoothstep(0.022, 0.013, near(p)))
    body = tint(body, '#ff8f7d', lambda p: 0.5 * smoothstep(0.24, 0.33, p[:, 1]))
    crown = [leaf((0, 0.33, 0), (np.cos(b), -0.12, np.sin(b)), 0.31, 0.15, '#4fb044') for b in np.arange(7) * 0.8976]
    return melt(0.012, body, *crown, limb((0, 0.33, 0), (0.04, 0.5, 0), 0.03, 0.035, '#6cc257'), paint=0.004)


def donat():
    base = ring((0, 0, 0), 0.32, 0.175, '#dd9a4e')
    base = tint(base, '#f6d49a', lambda p: smoothstep(0.05, 0.0, np.abs(p[:, 2] + 0.02)) * 0.8)
    drip = lambda p: 0.035 * np.sin(np.arctan2(p[:, 1], p[:, 0]) * 7) + 0.018 * np.sin(np.arctan2(p[:, 1], p[:, 0]) * 11 + 1)
    icing = keep(0.03, ring((0, 0, 0.012), 0.32, 0.185, '#ff6fa6'), lambda p: (0.03 + drip(p) - p[:, 2], np.zeros((len(p), 3), np.float32)))
    rng = np.random.default_rng(4)
    bits = []
    for i in range(34):
        a, q = i * 2.39996, rng.uniform(-0.11, 0.11)
        c = np.float32([np.cos(a) * (0.32 + q), np.sin(a) * (0.32 + q), 0.012 + np.sqrt(0.185**2 - q * q)])
        t = rng.random() * 6.28
        d = np.float32([np.cos(t), np.sin(t), 0]) * 0.028
        bits.append(limb(c - d, c + d, 0.015, 0.015, ('#ffffff', '#ffd02e', '#4cc0ff', '#6fd84a', '#a97bff')[i % 5]))
    return melt(0.006, base, icing, *bits, paint=0.003)


def esKrim():
    cone = spun([(-0.62, 0.03), (-0.58, 0.05), (0.0, 0.25), (0.04, 0.255)], '#dd9a4c')
    grid = lambda p: np.maximum(np.cos(around(p) * 8 + p[:, 1] * 22), np.cos(around(p) * 8 - p[:, 1] * 22))
    cone = bend(cone, lambda p: 0.012 * smoothstep(0.6, 0.98, grid(p)))
    cone = tint(cone, '#a8642a', lambda p: 0.7 * smoothstep(0.7, 0.2, grid(p)))
    rng = np.random.default_rng(7)
    ruffle = lambda y, r, c: melt(0.05, egg((0, y, 0), r, c), *[egg((np.cos(a) * r * 0.86, y - r * 0.42 + rng.normal(0, 0.012), np.sin(a) * r * 0.86), r * 0.26, c) for a in np.linspace(0, 6.28, 11, endpoint=False)])
    pink = bend(ruffle(0.2, 0.29, '#ff8db8'), lambda p: 0.006 * np.sin(p[:, 0] * 40 + 3 * np.sin(p[:, 1] * 30)))
    cream = bend(ruffle(0.51, 0.235, '#fff0c4'), lambda p: 0.006 * np.sin(p[:, 0] * 40 + 3 * np.sin(p[:, 1] * 30)))
    cherry = melt(0.01, egg((0, 0.79, 0), 0.085, '#e0142f'), limb((0, 0.84, 0), (0.07, 1.0, 0), 0.013, 0.013, '#5a8a2c'), paint=0.003)
    return melt(0.012, cone, pink, cream, cherry, paint=0.004)


def telur():
    white = melt(0.14, egg((0, 0, 0), (0.4, 0.36, 0.075), '#ffffff'), egg((0.27, -0.2, 0), (0.22, 0.16, 0.065), '#ffffff'), egg((-0.27, 0.16, 0), (0.2, 0.2, 0.065), '#ffffff'), egg((-0.18, -0.24, 0), (0.22, 0.17, 0.06), '#ffffff'))
    plain = white
    white = tint(plain, '#f0b765', lambda p: smoothstep(0.035, 0.0, -plain(p * np.float32([1, 1, 0]))[0] - 0.005) * 0.8)
    return melt(0.02, white, egg((-0.02, 0.03, 0.06), (0.2, 0.2, 0.14), '#ffab16'), paint=0.006)


def nasi():
    tri = [(0, 0.34), (-0.31, -0.22), (0.31, -0.22)]
    body = melt(0.3, *[egg((x, y, 0), (0.19, 0.19, 0.19), '#fffefa') for x, y in tri], egg((0, -0.02, 0), (0.34, 0.33, 0.2), '#fffefa'), limb((-0.28, -0.24, 0), (0.28, -0.24, 0), 0.17, 0.17, '#fffefa'))
    def rice(p):
        """Short grains, one in every cell of a loose grid."""
        cell = np.float32([0.072, 0.05])
        side = np.sign(p[:, 2] + 1e-6) * 7
        uv = p[:, :2] / cell
        best = np.full(len(p), 9.0, np.float32)
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                c = np.floor(uv) + [dx, dy]
                h = np.sin(c[:, 0] * 127.1 + c[:, 1] * 311.7 + side) * 43758.5
                a, b, w = h % 1, (h * 7.3) % 1, (h * 3.1) % 1 * np.pi
                q = p[:, :2] - (c + np.stack([0.2 + 0.6 * a, 0.2 + 0.6 * b], 1)) * cell
                along, across = q[:, 0] * np.cos(w) + q[:, 1] * np.sin(w), q[:, 1] * np.cos(w) - q[:, 0] * np.sin(w)
                best = np.minimum(best, np.hypot(along / 0.042, across / 0.02))
        return 0.014 * np.sqrt(np.clip(1 - best * best, 0, 1))

    body = bend(body, rice)
    nori = keep(0.015, bend(melt(0.3, limb((-0.28, -0.24, 0), (0.28, -0.24, 0), 0.17, 0.17), egg((0, -0.02, 0), (0.34, 0.33, 0.2))), lambda p: 0.028), block((0, -0.35, 0), (0.36, 0.42, 0.7), r=0.02))
    nori = tint(nori, '#1f3a2a', lambda p: np.ones(len(p)))
    face = [egg((s * 0.13, 0.08, 0.2), (0.036, 0.046, 0.03), '#2a1c20') for s in (-1, 1)]
    face += [egg((s * 0.22, 0.0, 0.18), (0.05, 0.034, 0.03), '#ff9aa6') for s in (-1, 1)]
    face += [limb((-0.035, 0.02, 0.218), (0, 0.004, 0.222), 0.011, 0.011, '#2a1c20'), limb((0, 0.004, 0.222), (0.035, 0.02, 0.218), 0.011, 0.011, '#2a1c20')]
    return melt(0.006, body, nori, *face, paint=0.003)


def keju():
    yellow = '#ffc62a'

    def wedge(p):
        x, y, z = p[:, 0], p[:, 1], np.abs(p[:, 2])
        slope = (y + 0.22 - (x + 0.5) * 0.52) / np.hypot(1, 0.52)
        d = np.maximum(np.maximum(slope, -y - 0.22), np.maximum(x - 0.5, z - 0.22))
        return d.astype(np.float32), np.broadcast_to(rgb(yellow), (len(p), 3))

    holes = [egg((0.3, -0.02, 0.23), 0.085), egg((0.06, -0.1, 0.24), 0.06), egg((0.38, 0.17, 0.23), 0.045), egg((-0.18, -0.15, 0.23), 0.035), egg((0.18, 0.15, 0.02), 0.09), egg((0.5, 0.04, 0.0), 0.1), egg((-0.12, 0.0, -0.05), 0.06)]
    return carve(0.02, lambda p: (wedge(p)[0] - 0.02, wedge(p)[1]), *holes, colour='#f09c12')


def susu():
    glass = spun([(-0.45, 0.2), (-0.43, 0.235), (-0.38, 0.25), (0.06, 0.25), (0.2, 0.2), (0.3, 0.135), (0.42, 0.135)], '#fffdf8')
    label = keep(0.01, spun([(-0.45, 0.262), (0.2, 0.262)], '#59b7f7'), block((0, -0.14, 0), (1, 0.32, 1), r=0.01))
    label = tint(label, '#ffffff', lambda p: np.maximum(smoothstep(0.012, 0.0, np.abs(np.abs(p[:, 1] + 0.14) - 0.125)), 0))
    heart = [egg((s * 0.042, -0.115, 0.26), (0.06, 0.07, 0.02), '#ff5f86', turn(z=s * 38)) for s in (-1, 1)]
    cap = keep(0.02, bend(spun([(0.4, 0.172), (0.56, 0.165)], '#2e8fe6'), lambda p: 0.006 * np.sin(around(p) * 22)), block((0, 0.48, 0), (0.5, 0.17, 0.5), r=0.03))
    return melt(0.008, glass, label, *heart, cap, paint=0.003)


def floret():
    return melt(0.02, limb((0, -0.24, 0), (0, 0, 0), 0.075, 0.1, '#a6d465'), florets(0.25, 3), paint=0.004)


FOOD = dict(apel=apel, pisang=pisang, wortel=wortel, brokoli=brokoli, stroberi=stroberi, donat=donat, esKrim=esKrim, telur=telur, nasi=nasi, keju=keju, susu=susu, floret=floret)

# ---- Watermelon: a whole slice that comes apart in bites ----
R, COLUMNS, ROWS = 1.6, 7, 3


def watermelon(material):
    r = R * 0.86
    flat = lambda p: (p[:, 1], np.zeros((len(p), 3), np.float32))
    disc = lambda big: lambda p: (np.maximum(np.hypot(p[:, 0], p[:, 1]) - big, np.abs(p[:, 2]) - 0.17), np.broadcast_to(rgb('#ffffff'), (len(p), 3)))
    ang = lambda p: np.arctan2(p[:, 1], p[:, 0])
    rind = keep(0.03, carve(0.02, disc(R), disc(r * 1.0)), flat)
    rad = lambda p: np.hypot(p[:, 0], p[:, 1])
    stripes = lambda p: smoothstep(0.1, 0.45, np.sin(ang(p) * 21 + 1.2 * np.sin(p[:, 2] * 18 + ang(p) * 5)))
    rind = tint(tint(rind, '#2f8a37', lambda p: np.ones(len(p))), '#1b5c27', lambda p: stripes(p) * smoothstep(R - 0.06, R - 0.02, rad(p)))
    rind = tint(rind, '#eaf7c6', lambda p: smoothstep(R - 0.07, R - 0.12, rad(p)))
    objects = [build('melon_rind', rind, (-R - 0.05, -R - 0.05, -0.25), (R + 0.05, 0.05, 0.25), 0.022, 4500, material)]
    objects[0]['at'] = (0, 0, 0)
    w = 2 * r / COLUMNS
    seeds = []
    rng = np.random.default_rng(3)
    for row, count in ((0.42, 5), (0.68, 9)):
        for a in np.linspace(-0.25, -np.pi + 0.25, count):
            for z in (-0.16, 0.16):
                seeds.append((np.cos(a) * r * row, np.sin(a) * r * row, z, a + rng.normal(0, 0.2)))
    for col in range(COLUMNS):
        x = -r + w * (col + 0.5)
        depth = np.sqrt(max(0, r * r - x * x))
        for row in range(ROWS):
            if depth / ROWS < 0.1:
                continue
            at = np.float32([x, -(row + 0.5) * depth / ROWS, 0])

            def cell(p, col=col, row=row):
                d = np.sqrt(np.maximum(r * r - p[:, 0] ** 2, 0.02)) / ROWS
                side = np.abs(p[:, 0] - x) - w / 2
                up = np.maximum(p[:, 1] + row * d, -(row + 1) * d - p[:, 1])
                return np.maximum(np.maximum(side, up), rad(p) - r + 0.004) + 0.004, np.zeros((len(p), 3), np.float32)

            red = lambda p: (np.abs(p[:, 2]) - 0.165 + 0.005 * np.sin(p[:, 0] * 31) * np.sin(p[:, 1] * 27), np.broadcast_to(rgb('#f5324a'), (len(p), 3)))
            flesh = tint(keep(0.02, red, cell), '#ff9a90', lambda p: smoothstep(r - 0.16, r - 0.02, rad(p)))
            mine = [egg((sx, sy, sz), (0.062, 0.036, 0.022), '#2a1418', turn(z=np.degrees(a))) for sx, sy, sz, a in seeds if abs(sx - x) < w / 2 - 0.06 and cell(np.float32([[sx, sy, 0]]))[0][0] < -0.045]
            if mine:
                flesh = melt(0.006, flesh, *mine, paint=0.002)
            o = build(f'melon_{row}_{col}', move(flesh, -at), (-w * 0.62, -0.42, -0.21), (w * 0.62, 0.42, 0.21), 0.02, 700, material)
            o['at'] = tuple(float(v) for v in at)
            objects.append(o)
    return objects


def main():
    out = sys.argv[sys.argv.index('--') + 1]
    t = time.time()
    studio.fresh()
    m = studio.material('vinyl', 0.38, skin=0.12)
    objects = []
    for i, (name, make) in enumerate(FOOD.items()):
        start = time.time()
        o = build(name, make(), (-0.75, -0.8, -0.5), (0.75, 1.08, 0.5), 0.0145, 3600, m)
        # Side by side while the shadows are baked, so they don't shade each other.
        o.location = to_blender(np.float32([[(i % 6) * 1.6 - 4, 2.1 - 1.9 * (i // 6), 0]]))[0]
        objects.append(o)
        if time.time() - start > 3:
            print('BUILD slow:', name, round(time.time() - start, 1))
    print('BUILD food shapes', round(time.time() - t, 1))
    melon = watermelon(m)
    print('BUILD melon', round(time.time() - t, 1))
    for o in melon:
        x, y, z = o['at']
        o.location = to_blender(np.float32([[x, y - 1.4, z]]))[0]
    bpy.context.view_layer.update()
    ship.shade(objects + melon, reach=0.5)
    if sys.argv[-1].endswith('.png'):
        studio.portrait()
        studio.camera((0, 1.0, 16), (0, 0.35, 0), 36)
        studio.shoot(sys.argv[-1], 1000, 620, 32)
        print('SHOT food')
    for o in objects:
        o.location = (0, 0, 0)
    for o in melon:
        o.location = to_blender(np.float32([o['at']]))[0]
    bpy.context.view_layer.update()
    ship.export(objects + melon, out)
    print('BUILD food', round(time.time() - t, 1), 's', sum(len(o.data.loop_triangles) for o in objects + melon), 'triangles')


if __name__ == '__main__':
    main()
