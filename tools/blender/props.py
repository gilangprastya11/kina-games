"""Things the games play with: bushes, baskets, hats, the violin, the hippo…

    blender -b -P tools/blender/props.py -- <out.glb> [preview.png] garden|toys|name,name…

White pieces ("petals", "basket") get their colour in the game.
"""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np

import garden
import ship
import studio
from clay import *

NONE = lambda p: np.zeros((len(p), 3), np.float32)
_m = {}


def look(name):
    if name not in _m:
        rough = dict(skin=0.55, leaf=0.6, cloth=0.85, plush=0.9, vinyl=0.4, shiny=0.2, metal=0.3)[name]
        _m[name] = garden.leafy('leaf', rough) if name == 'leaf' else studio.material(name, rough)
    return _m[name]


def join(name, *objects):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects:
        o.select_set(True)
        o.data.attributes.active_color = o.data.color_attributes['Color']
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.join()
    objects[0].name = objects[0].data.name = name
    return objects[0]


def around(p):
    return np.arctan2(p[:, 0], p[:, 2])


# ---- Garden ------------------------------------------------------------------


def leaves(blobs, count, size, dark, light, seed=0, floor=None):
    """Pointed leaves all over a few round blobs."""
    rng = np.random.default_rng(seed)
    total = sum(r * r for _, r in blobs)
    pts, nor, tone = [], [], []
    for c, r in blobs:
        n = int(count * r * r / total)
        d = rng.normal(0, 1, (n, 3))
        d /= np.linalg.norm(d, axis=1, keepdims=True)
        p = np.float32(c) + d * r * rng.uniform(0.93, 1.07, n)[:, None]
        ok = np.all([np.linalg.norm(p - np.float32(b), axis=1) > q * 0.9 for b, q in blobs], axis=0)
        if floor is not None:
            ok &= p[:, 1] > floor
        pts.append(p[ok])
        nor.append(d[ok])
        tone.append((0.5 + 0.5 * d[ok][:, 1]) * rng.uniform(0.5, 1.2, ok.sum()))
    p, d, k = np.concatenate(pts), np.concatenate(nor), np.concatenate(tone)[:, None]
    n = len(p)
    out = d
    d = d + rng.normal(0, 0.4, (n, 3))
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    u = np.cross(d, rng.normal(0, 1, (n, 3)))
    u /= np.linalg.norm(u, axis=1, keepdims=True)
    w = np.cross(u, d)  # leaves face outwards
    L = size * rng.uniform(0.75, 1.25, n)[:, None]
    lift = d * L * 0.16
    v = np.stack([p - u * L, p - u * L * 0.1 + w * L * 0.52 + lift, p + u * L, p - u * L * 0.1 - w * L * 0.52 + lift], 1).reshape(-1, 3)
    colour = np.repeat(rgb(dark) * (1 - k) + rgb(light) * k, 4, 0)
    o = garden.fast_mesh('leaves', v, np.arange(n * 4).reshape(-1, 4), colour, look('leaf'))
    # Shade like the round blob, not like loose paper.
    o.data.normals_split_custom_set_from_vertices(to_blender(np.repeat(out, 4, 0).astype(np.float32)).tolist())
    return o


def leafy_blob(name, blobs, count, size, dark, light, floor=None, extra=None, seed=0):
    inner = melt(0.2, *[egg(c, r * 0.9, dark) for c, r in blobs])
    if floor is not None:
        inner = keep(0.05, inner, lambda p: (floor - p[:, 1], NONE(p)))
    if extra:
        inner = melt(0.03, inner, extra, paint=0.01)
    lo = np.min([np.float32(c) - r for c, r in blobs], 0) - 0.2
    hi = np.max([np.float32(c) + r for c, r in blobs], 0) + 0.2
    if extra:
        lo[1] = min(lo[1], -0.1)
    a = build('inner', inner, tuple(lo), tuple(hi), 0.06, 1400, look('leaf'))
    return join(name, a, leaves(blobs, count, size, dark, light, seed, floor))


def bush():
    blobs = [((0, 0.42, 0), 0.72), ((-0.62, 0.24, 0.05), 0.54), ((0.64, 0.27, 0.05), 0.55), ((0.27, 0.78, 0.0), 0.42), ((-0.28, 0.72, 0.02), 0.42), ((0.05, 0.2, 0.38), 0.48)]
    return leafy_blob('bush', blobs, 2900, 0.082, '#1f6a24', '#86d04a', -0.33)


def tree():
    blobs = [((0, 1.55, 0), 0.72), ((-0.5, 1.3, 0.1), 0.48), ((0.5, 1.32, 0.1), 0.5), ((0.12, 2.0, 0), 0.46), ((-0.2, 1.3, 0.4), 0.4)]
    trunk = melt(0.08, limb((0, 0, 0), (0.02, 1.2, 0), 0.19, 0.13, '#84553a'), *[limb((0, 0.06, 0), (np.cos(a) * 0.3, -0.03, np.sin(a) * 0.3), 0.1, 0.05, '#74482f') for a in (0.4, 2.3, 4.4)])
    return leafy_blob('tree', blobs, 1900, 0.1, '#1f6a24', '#8fd450', None, trunk, 1)


def trunk():
    t = melt(0.12, limb((0, -4.2, 0), (0, 0.9, 0), 0.62, 0.33, '#84553a'), *[limb((0, -4.0, 0), (np.cos(a) * 1.15, -4.4, np.sin(a) * 0.8), 0.34, 0.14, '#74482f') for a in (0.3, 1.4, 2.7, 4.1, 5.3)])
    t = bend(t, lambda p: 0.022 * np.sin(around(p) * 11 + 1.4 * np.sin(p[:, 1] * 3)))
    t = tint(t, '#5c3824', lambda p: 0.6 * smoothstep(0.2, -0.8, np.sin(around(p) * 11 + 1.4 * np.sin(p[:, 1] * 3))))
    return build('trunk', t, (-1.5, -4.6, -1.2), (1.5, 1.3, 1.2), 0.05, 4000, look('plush'))


SPOTS = [(0, 2.75, 0.2), (-0.95, 2.5, 0.3), (0.95, 2.5, 0.3), (-1.75, 1.75, 0.2), (1.75, 1.75, 0.2), (-0.5, 1.75, 0.85), (0.55, 1.8, 0.85), (-1.25, 1.0, 0.75), (1.25, 1.0, 0.75), (0, 0.95, 1.05)]


def broplant():
    pale, green = '#bfe07e', '#8fc650'
    stems = [limb((x * 0.12, -0.2, 0), (x * 0.9, y - 0.75, z * 0.8), 0.3, 0.17, pale) for x, y, z in SPOTS]
    body = melt(0.22, spun([(-4.4, 0.62), (-4.2, 0.66), (-2.4, 0.5), (-0.8, 0.5), (0.1, 0.62), (0.4, 0.4)], pale), *stems)
    body = tint(body, green, lambda p: smoothstep(0.2, 1.4, p[:, 1]))
    body = bend(body, lambda p: 0.018 * np.sin(around(p) * 13) * smoothstep(0.3, -0.4, p[:, 1]))
    out = []
    for i, a in enumerate(np.linspace(0, 2 * np.pi, 9, endpoint=False)):
        way = np.float32([np.cos(a), 0, np.sin(a) * 0.8])
        path = spline([np.float32([0, -3.6 + (i % 3) * 0.8, 0]) + way * 0.4, np.float32([0, -2.7 + (i % 3) * 0.8, 0]) + way * 1.5, np.float32([0, -3.2 + (i % 3) * 0.8, 0]) + way * 2.6], 14)
        out.append((path, 0.5 * np.sin(np.linspace(0.3, 2.95, 14)) ** 0.75, (0, 1, 0.01)))
    leaf = strands('outer', out, [rgb('#4f9d48') * (0.85 + 0.3 * (i % 3) / 2) for i in range(9)], look('leaf'), sides=12, flat=0.1, grooves=0.1)
    return join('broplant', build('core', body, (-2.3, -4.6, -1.0), (2.3, 2.6, 1.5), 0.05, 6000, look('leaf')), leaf)


def petals():
    paths = []
    for i in range(7):
        a = i / 7 * 2 * np.pi
        o = np.float32([np.cos(a), np.sin(a), 0])
        paths.append((spline([o * 0.06 + [0, 0, 0.02], o * 0.22 + [0, 0, 0.055], o * 0.385 + [0, 0, 0.0]], 6), 0.112 * np.sin(np.linspace(0.45, 2.75, 6)) ** 0.7, (0, 0, 1)))
    return strands('petals', paths, ['#ffffff'] * 7, look('cloth'), sides=8, flat=0.28, grooves=0.05)


def heart():
    d = np.float32([(np.cos(i * 2.4) * 0.0128 * i**0.62 * 1.5, np.sin(i * 2.4) * 0.0128 * i**0.62 * 1.5) for i in range(60)])
    bumps = lambda p: 0.012 * np.sqrt(np.clip(1 - (np.linalg.norm(p[:, None, :2] - d[None], axis=2).min(axis=1) / 0.02) ** 2, 0, 1)) * (p[:, 2] > 0.02)
    return build('heart', bend(egg((0, 0, 0.055), (0.13, 0.13, 0.075), '#ffffff'), bumps), (-0.17, -0.17, -0.05), (0.17, 0.17, 0.17), 0.009, 420, look('plush'))


def stem():
    s = melt(0.02, limb((0, 0, 0), (0, 1, 0), 0.035, 0.035, '#5aa83c'))
    return build('stem', s, (-0.1, -0.06, -0.1), (0.1, 1.06, 0.1), 0.014, 300, look('leaf'))


def sprig():
    paths = [(spline([(0, 0, 0), (s * 0.18, 0.13, 0.04), (s * 0.4, 0.15, 0.02)], 8), 0.075 * np.sin(np.linspace(0.3, 3.0, 8)), (0, 0.6, 1)) for s in (-1, 1)]
    return strands('sprig', paths, ['#62b544', '#57a63c'], look('leaf'), sides=8, flat=0.18)


def cloud():
    puffs = [((0, 0, 0), 0.6), ((-0.6, -0.1, 0), 0.46), ((0.62, -0.08, 0), 0.48), ((0.27, 0.32, 0.05), 0.4), ((-0.25, 0.27, 0.05), 0.36), ((-1.0, -0.2, 0), 0.28), ((1.02, -0.2, 0), 0.28), ((0.05, -0.12, 0.3), 0.42)]
    s = keep(0.16, melt(0.1, *[egg(c, r, '#ffffff') for c, r in puffs]), lambda p: (-0.42 - p[:, 1], NONE(p)))
    s = bend(s, lambda p: 0.02 * np.sin(p[:, 0] * 9 + 2 * np.sin(p[:, 1] * 7)) * np.sin(p[:, 1] * 9 + p[:, 2] * 6))
    return build('cloud', s, (-1.5, -0.6, -0.8), (1.5, 0.95, 0.9), 0.035, 3000, look('plush'))


def basket():
    """Woven, open at the top. White, so the game can colour it."""
    r, h = 1.65, 0.95
    radius = lambda y: r * (0.74 + 0.26 * np.clip(y / h, 0, 1.1) ** 0.8)

    def wall(p):
        a, y = around(p), p[:, 1]
        row = np.floor(y / 0.13)
        across = (y / 0.13 - row - 0.5) * 2
        weave = 0.035 * np.sin(a * 24 + np.pi * row) + 0.035 * np.sqrt(np.clip(1 - across**2, 0, 1))
        d = np.abs(np.hypot(p[:, 0], p[:, 2]) - radius(y) - weave) - 0.045
        d = np.maximum(d * 0.7, np.abs(y - h / 2) - h / 2)
        return d.astype(np.float32), np.broadcast_to(rgb('#ffffff'), (len(p), 3))

    shade = lambda p: 0.45 * (1 - np.sqrt(np.clip(1 - ((p[:, 1] / 0.13 - np.floor(p[:, 1] / 0.13) - 0.5) * 2) ** 2, 0, 1))) + 0.15 * (0.5 - 0.5 * np.sin(around(p) * 24 + np.pi * np.floor(p[:, 1] / 0.13)))
    body = tint(wall, '#8a7a6a', shade)
    rim = bend(ring((0, h, 0), r + 0.02, 0.1, '#ffffff', turn(x=90)), lambda p: 0.022 * np.sin(around(p) * 36 + 8 * np.arctan2(p[:, 1] - h, np.hypot(p[:, 0], p[:, 2]) - r)))
    base = spun([(-0.03, 0.72 * r), (0.09, 0.74 * r)], '#e9dfd2')
    return build('basket', melt(0.015, body, rim, base), (-1.95, -0.08, -1.95), (1.95, 1.2, 1.95), 0.035, 11000, look('plush'))


def seed():
    """One dandelion parachute: a stalk with a round burst of fluff."""
    stalk = (spline([(0, 0, 0), (0.008, 0.15, 0), (0, 0.3, 0)], 4), np.full(4, 0.011), (0, 0, 1))
    paths, tones = [stalk], ['#d8c08a']
    for i in range(22):
        y, a = 1 - 1.25 * (i + 0.5) / 22, i * 2.39996
        r = np.sqrt(1 - y * y)
        d = np.float32([np.cos(a) * r, y, np.sin(a) * r])
        o = np.float32([0, 0.3, 0])
        paths.append((np.stack([o, o + d * 0.1, o + d * 0.17]), np.float32([0.008, 0.012, 0.03]), (0.01, 0.02, 1)))
        tones.append('#ffffff')
    return strands('seed', paths, tones, look('plush'), sides=5)


def nest():
    rng = np.random.default_rng(3)
    paths, tones = [], []
    for i in range(190):
        a0, span = rng.random() * 6.28, rng.uniform(0.7, 1.7)
        q, y = rng.uniform(0.84, 1.1), rng.uniform(0.0, 0.34)
        a = np.linspace(a0, a0 + span, 9)
        wob = rng.uniform(-0.07, 0.09, 2)
        k = np.linspace(-1, 1, 9)
        rad = q + wob[0] * k + 0.12 * (np.abs(k) ** 4) * rng.random()
        paths.append((np.stack([np.cos(a) * rad, y + wob[1] * k, np.sin(a) * rad], 1), np.full(9, rng.uniform(0.018, 0.032))))
        tones.append(rgb(('#f1c65c', '#d9a23c', '#ffe08c', '#c98f34')[i % 4]) * rng.uniform(0.85, 1.1))
    base = build('straw', ring((0, 0.13, 0), 0.97, 0.15, '#c8963c', turn(x=90)), (-1.3, -0.1, -1.3), (1.3, 0.4, 1.3), 0.05, 900, look('plush'))
    return join('nest', base, strands('nest', paths, tones, look('plush'), sides=5))


def stump():
    wood, bark = '#e9bd85', '#8d5c3c'
    side = spun([(0.0, 1.78), (0.08, 1.75), (0.5, 1.56), (1.4, 1.42), (2.0, 1.42)], bark)
    grooves = lambda p: np.sin(around(p) * 19 + 1.5 * np.sin(p[:, 1] * 2.4 + 1) + 0.8 * np.sin(around(p) * 7))
    side = bend(side, lambda p: 0.045 * grooves(p) * smoothstep(1.98, 1.8, p[:, 1]))
    side = tint(side, '#5b3825', lambda p: 0.75 * smoothstep(0.1, -0.7, grooves(p)))
    rings = lambda p: np.sin(np.hypot(p[:, 0], p[:, 2]) * 34 + 0.8 * np.sin(around(p) * 3))
    side = tint(side, wood, lambda p: smoothstep(1.97, 1.99, p[:, 1]) * smoothstep(1.4, 1.36, np.hypot(p[:, 0], p[:, 2])))
    side = tint(side, '#c98f56', lambda p: 0.5 * smoothstep(0.2, 0.9, rings(p)) * smoothstep(1.97, 1.99, p[:, 1]) * smoothstep(1.36, 1.3, np.hypot(p[:, 0], p[:, 2])))
    roots = [limb((np.cos(a) * 1.2, 0.35, np.sin(a) * 1.2), (np.cos(a) * 2.1, -0.03, np.sin(a) * 2.1), 0.36, 0.13, bark) for a in (0.2, 1.1, 2.1, 3.3, 4.4, 5.5)]
    moss = [egg((np.cos(a) * 1.55, y, np.sin(a) * 1.55), (0.3, 0.16, 0.3), '#7fbf45') for a, y in ((1.2, 0.35), (1.9, 0.22), (0.6, 0.18))]
    return build('stump', melt(0.05, melt(0.25, side, *roots), *moss, paint=0.03), (-2.3, -0.2, -2.3), (2.3, 2.1, 2.3), 0.045, 9000, look('plush'))


# ---- Hats (radius near 1, resting on y = 0) --------------------------------------


def hat_ember():
    denim, cream = '#79abe0', '#f3e6d0'
    crown = spun([(0.0, 1.03), (0.1, 1.02), (0.45, 0.95), (0.66, 0.84), (0.76, 0.62)], denim)
    crown = carve(0.03, crown, spun([(-0.2, 0.97), (0.1, 0.96), (0.42, 0.89), (0.62, 0.74)], cream))
    brim_y = lambda p: 0.03 - 0.62 * (np.hypot(p[:, 0], p[:, 2]) - 1.0) + 0.02 * np.sin(around(p) * 5 + 0.6)

    def brim(p):
        q = np.hypot(p[:, 0], p[:, 2])
        d = np.hypot(np.maximum(np.abs(q - 1.18) - 0.17, 0), (p[:, 1] - brim_y(p)) * 0.85) - 0.048
        return d.astype(np.float32), np.broadcast_to(rgb(cream), (len(p), 3))

    blue = melt(0.03, crown, bend(lambda p: (brim(p)[0], np.broadcast_to(rgb(denim), (len(p), 3))), lambda p: 0 * p[:, 0]))
    under = lambda p: (brim(p - np.float32([0, -0.045, 0]))[0] - 0.008, np.broadcast_to(rgb(cream), (len(p), 3)))
    band = keep(0.02, spun([(0.0, 1.055), (0.2, 1.045)], cream), block((0, 0.13, 0), (3, 0.09, 3), r=0.03))
    band = carve(0.01, band, spun([(-0.2, 0.98), (0.4, 0.96)]))
    box = (-1.5, -0.35, -1.5), (1.5, 0.95, 1.5)
    a, at = 0.5, np.float32([0.47, 0.4, 0.83])
    petals = [egg(at + np.float32([np.cos(t) * 0.1, np.sin(t) * 0.1, 0]) @ turn(y=-30), (0.075, 0.075, 0.045), '#ff8a4c') for t in np.arange(5) * 1.2566]
    bloom = melt(0.012, *petals, egg(at + [0.02, 0, 0.045], 0.055, '#ffd84d'), paint=0.004)
    return join(
        'hat_ember',
        build('blue', blue, *box, 0.022, 9000, look('cloth')),
        build('under', under, *box, 0.022, 5000, look('cloth')),
        build('band', band, *box, 0.02, 2200, look('cloth')),
        build('bloom', bloom, (0.1, 0.1, 0.5), (0.8, 0.7, 1.1), 0.012, 1400, look('cloth')),
    )


def hat_pesta():
    body = spun([(0.18, 0.74), (0.22, 0.73), (1.0, 0.36), (1.62, 0.07), (1.68, 0.02)], '#8d63ea')
    dots = []
    for i in range(30):
        y = 0.38 + 1.08 * (i / 30)
        r = np.interp(y, [0.22, 1.0, 1.62], [0.73, 0.36, 0.07])
        a = i * 2.4
        dots.append(egg((np.sin(a) * r, y, np.cos(a) * r), 0.075, ('#ff7fb0', '#ffd23f', '#5ec8ff')[i % 3]))
    body = melt(0.01, body, *dots, paint=0.003)
    frill = bend(ring((0, 0.2, 0), 0.74, 0.085, '#ffffff', turn(x=90)), lambda p: 0.035 * np.sin(around(p) * 26))
    d = np.float32([(np.cos(i * 2.4) * np.sqrt(1 - (1 - 2 * (i + 0.5) / 70) ** 2), 1 - 2 * (i + 0.5) / 70, np.sin(i * 2.4) * np.sqrt(1 - (1 - 2 * (i + 0.5) / 70) ** 2)) for i in range(70)])
    tuft = lambda p: 0.06 * np.clip(1 - np.arccos(np.clip(((p - [0, 1.72, 0]) / (np.linalg.norm(p - [0, 1.72, 0], axis=1, keepdims=True) + 1e-6) @ d.T).max(1), -1, 1)) / 0.24, 0, 1)
    pom = bend(egg((0, 1.72, 0), 0.17, '#ffd23f'), tuft)
    return build('hat_pesta', melt(0.012, body, frill, pom, paint=0.004), (-1, 0.02, -1), (1, 2.05, 1), 0.02, 6000, look('plush'))


def hat_mahkota():
    gold = '#ffbe2e'

    def band(p):
        a = around(p)
        saw = np.abs(((a / (2 * np.pi) * 8) % 1) - 0.5) * 2
        top = 0.5 + 0.55 * saw**1.3
        r = 0.9 + 0.07 * (p[:, 1] - 0.15)
        d = np.maximum(np.abs(np.hypot(p[:, 0], p[:, 2]) - r) - 0.035, np.maximum(0.12 - p[:, 1], (p[:, 1] - top) * 0.5))
        return (d - 0.02).astype(np.float32), np.broadcast_to(rgb(gold), (len(p), 3))

    parts = [ring((0, 0.16, 0), 0.92, 0.065, gold, turn(x=90)), ring((0, 0.5, 0), 0.935, 0.035, gold, turn(x=90))]
    for i in range(8):
        a, b = (i + 0.5) / 8 * 2 * np.pi, i / 8 * 2 * np.pi
        parts.append(egg((np.sin(a) * 0.95, 0.33, np.cos(a) * 0.95), (0.1, 0.12, 0.1), ('#f0375f', '#2f9cf0', '#3cc46a')[i % 3]))
        parts.append(egg((np.sin(b) * 0.97, 1.13, np.cos(b) * 0.97), 0.085, '#fff4d8'))
    return build('hat_mahkota', melt(0.012, band, *parts, paint=0.004), (-1.15, 0.02, -1.15), (1.15, 1.3, 1.15), 0.021, 7000, look('metal'))


def hat_koki():
    white = '#ffffff'
    band = spun([(0.1, 0.92), (0.14, 0.94), (0.75, 0.92), (0.8, 0.86)], white)
    band = bend(band, lambda p: 0.018 * np.cos(around(p) * 22) * smoothstep(0.2, 0.3, p[:, 1]))
    puffs = [egg((np.cos(a) * 0.55, 1.12 + 0.05 * (i % 2), np.sin(a) * 0.55), (0.55, 0.45, 0.55), white) for i, a in enumerate(np.arange(7) * 0.8976)]
    top = melt(0.07, egg((0, 1.28, 0), (0.62, 0.42, 0.62), white), *puffs)
    top = bend(top, lambda p: 0.02 * np.cos(around(p) * 22) * smoothstep(1.2, 0.85, p[:, 1]))
    return build('hat_koki', melt(0.03, band, top), (-1.25, 0.02, -1.25), (1.25, 1.85, 1.25), 0.025, 6000, look('cloth'))


# ---- Big toys --------------------------------------------------------------------


def violin():
    wood, dark, ebony = '#d0621f', '#8a3410', '#2b1a18'

    def outline(p):
        x, y = np.abs(p[:, 0]), p[:, 1]
        c = lambda cx, cy, r, sy=1.0: np.hypot(x - cx, (y - cy) / sy) - r
        d1, d2 = c(0, -0.47, 0.8, 0.88), c(0, 0.48, 0.62, 0.9)
        h = np.clip(0.5 + 0.5 * (d2 - d1) / 0.3, 0, 1)
        d = d2 * (1 - h) + d1 * h - 0.3 * h * (1 - h)
        return -np.minimum(-d, c(0.86, 0.09, 0.4, 0.8)) if False else np.maximum(d, -c(0.84, 0.09, 0.37, 0.75))

    def body(p):
        d = outline(p)
        belly = 0.2 + 0.09 * np.clip(-d / 0.5, 0, 1) ** 0.5
        q = np.stack([np.maximum(d + 0.05, 0), np.maximum(np.abs(p[:, 2] - 0.11) - belly + 0.05, 0)], 1)
        out = np.linalg.norm(q, axis=1) + np.minimum(np.maximum(d, np.abs(p[:, 2] - 0.11) - belly) + 0.05, 0) - 0.05
        return out.astype(np.float32), np.broadcast_to(rgb(wood), (len(p), 3))

    b = tint(body, '#ff9a3e', lambda p: 0.75 * smoothstep(-0.12, -0.6, outline(p)) * (p[:, 2] > 0.1))
    b = tint(b, dark, lambda p: 0.9 * smoothstep(0.018, 0.006, np.abs(outline(p) + 0.09)) * (p[:, 2] > 0.2))
    b = tint(b, dark, lambda p: 0.22 * np.clip(np.sin(p[:, 0] * 46 + 1.5 * np.sin(p[:, 1] * 3)), 0, 1))
    b = tint(b, dark, lambda p: smoothstep(0.2, 0.12, p[:, 2]) * 0.6)
    neck = limb((0, 0.9, 0.22), (0, 2.25, 0.26), 0.13, 0.11, wood)
    board = block((0, 1.28, 0.44), (0.27, 2.0, 0.1), ebony, 0.045, turn(x=-1.5))
    head = melt(0.05, block((0, 2.35, 0.27), (0.24, 0.55, 0.24), wood, 0.07), *[ring((0, 2.68, 0.3), 0.12 - 0.0 * i, 0.055, wood, turn(y=90)) for i in range(1)], egg((0, 2.68, 0.3), (0.17, 0.06, 0.06), dark))
    bridge = carve(0.02, block((0, -0.22, 0.48), (0.52, 0.06, 0.26), '#f3d9a4', 0.02), egg((0, -0.22, 0.36), (0.12, 0.2, 0.08)))
    tail = limb((0, -1.05, 0.44), (0, -0.62, 0.52), 0.07, 0.13, ebony)
    chin = egg((-0.36, -1.0, 0.4), (0.3, 0.2, 0.07), ebony)
    pegs = [limb((s * 0.1, y, 0.27), (s * 0.33, y, 0.27), 0.028, 0.06, ebony) for s, y in ((-1, 2.2), (1, 2.28), (-1, 2.4), (1, 2.48))]
    whole = melt(0.02, b, neck, board, head, bridge, tail, chin, *pegs, paint=0.004)
    v = build('violin', whole, (-1.0, -1.4, -0.2), (1.0, 2.95, 0.75), 0.021, 14000, look('shiny'))
    lines = [(np.float32([(x * 1.5, -0.62, 0.62), (x * 1.6, -0.22, 0.63), (x, 1.0, 0.56), (x * 0.8, 2.22, 0.47)]), np.full(4, 0.0095)) for x in (-0.075, -0.025, 0.025, 0.075)]
    holes = []
    for s in (-1, 1):  # the curly sound holes
        t = np.linspace(0, 1, 15)
        x = s * (0.36 - 0.075 * np.sin((t - 0.5) * 5.4))
        wide = 0.02 + 0.022 * np.abs(2 * t - 1) ** 4
        holes.append((np.float32(np.stack([x, 0.16 - 0.6 * t, np.full(15, 0.378)], 1)), np.float32(wide)))
    return join('violin', v, strands('strings', lines, ['#ffffff'] * 4, look('shiny'), sides=5),
                strands('holes', holes, [ebony] * 2, look('shiny'), sides=8))


def bow():
    stick = melt(0.02, limb((0, 2.1, 0.0), (0, -2.0, 0.0), 0.05, 0.06, '#8a4320'), limb((0, 2.1, 0), (0, 2.2, -0.16), 0.055, 0.05, '#8a4320'), block((0, -1.72, -0.11), (0.1, 0.32, 0.2), '#2b1a18', 0.03), limb((0, -2.0, 0), (0, -2.16, 0), 0.065, 0.065, '#e8e8ee'))
    hair = keep(0.004, block((0, 0.22, -0.17), (0.075, 3.9, 0.022), '#fffaf0', 0.01), block((0, 0, 0), (9, 9, 9)))
    return build('bow', melt(0.006, stick, hair, paint=0.003), (-0.2, -2.3, -0.3), (0.2, 2.35, 0.15), 0.02, 2600, look('shiny'))


def scooter():
    """Side view: drives to the right."""
    y, cream, dark = '#ffc21f', '#fff5df', '#3b2b2b'
    rear = melt(0.12, egg((-0.62, 0.78, 0), (0.62, 0.42, 0.36), y), egg((-0.5, 0.95, 0), (0.45, 0.32, 0.3), y))
    floor = block((0.2, 0.46, 0), (1.35, 0.17, 0.6), y, 0.07)
    path = spline([(0.72, 0.5, 0), (0.92, 0.95, 0), (0.86, 1.62, 0)], 8)
    shield = melt(0.1, *[egg((x + 0.0, yy, 0), (0.11, 0.24, 0.36 - 0.05 * abs(i - 3) / 3), y) for i, (x, yy, _) in enumerate(path)])
    fender = keep(0.04, egg((1.18, 0.42, 0), (0.46, 0.44, 0.24), y), lambda p: (0.4 - p[:, 1], NONE(p)))
    body = melt(0.1, rear, floor, shield, fender)
    body = tint(body, cream, lambda p: smoothstep(0.03, 0.0, np.abs(p[:, 1] - 0.74 - 0.12 * np.sin(p[:, 0] * 2.6))) * (p[:, 0] < 0.1))
    body = tint(body, cream, spot((0.98, 1.12, 0), (0.2, 0.36, 0.16), 0.15))
    seat = melt(0.08, egg((-0.75, 1.27, 0), (0.38, 0.13, 0.29), dark), egg((-0.3, 1.22, 0), (0.32, 0.1, 0.24), dark))
    neck = limb((0.86, 1.6, 0), (0.8, 1.9, 0), 0.09, 0.08, y)
    lampcup = egg((0.93, 1.82, 0), (0.2, 0.18, 0.2), y)
    lamp = egg((1.03, 1.82, 0), (0.13, 0.14, 0.16), '#fff6cf')
    bars = [limb((0.78, 1.93, 0), (0.66, 2.03, s * 0.42), 0.045, 0.045, '#c9ced8') for s in (-1, 1)]
    grips = [limb((0.67, 2.02, s * 0.4), (0.62, 2.04, s * 0.56), 0.075, 0.075, dark) for s in (-1, 1)]
    mirrors = [melt(0.01, limb((0.72, 2.0, s * 0.3), (0.76, 2.32, s * 0.36), 0.022, 0.022, '#c9ced8'), egg((0.76, 2.38, s * 0.36), (0.04, 0.12, 0.12), dark), paint=0.004) for s in (-1, 1)]
    fork = [limb((0.95, 0.9, s * 0.17), (1.15, 0.36, s * 0.17), 0.05, 0.05, '#c9ced8') for s in (-1, 1)]
    pipe = limb((-0.5, 0.3, 0.3), (-1.2, 0.4, 0.3), 0.06, 0.09, '#c9ced8')
    light = egg((-1.2, 0.85, 0), (0.08, 0.1, 0.16), '#ff4a4a')
    rack = [limb((-1.05, 1.18, z), (-1.4, 1.2, z), 0.03, 0.03, '#c9ced8') for z in (-0.2, 0.0, 0.2)]
    whole = melt(0.014, body, seat, neck, lampcup, lamp, *bars, *grips, *mirrors, *fork, pipe, light, *rack, paint=0.004)
    return build('scooter', whole, (-1.6, 0.1, -0.7), (1.75, 2.6, 0.7), 0.024, 12000, look('shiny'))


def wheel():
    tyre = bend(ring((0, 0, 0), 0.27, 0.105, '#2f2a30'), lambda p: 0.008 * np.sign(np.sin(np.arctan2(p[:, 1], p[:, 0]) * 24)) * (np.hypot(p[:, 0], p[:, 1]) > 0.3))
    white = ring((0, 0, 0), 0.215, 0.075, '#fff5df')
    hub = [egg((0, 0, 0), (0.085, 0.085, 0.09), '#dfe3ea')] + [limb((0, 0, 0), (np.cos(a) * 0.2, np.sin(a) * 0.2, 0), 0.026, 0.026, '#dfe3ea') for a in np.arange(5) * 1.2566]
    return build('wheel', melt(0.01, tyre, white, *hub, paint=0.004), (-0.45, -0.45, -0.18), (0.45, 0.45, 0.18), 0.02, 2200, look('vinyl'))


def hippo():
    """A head with a mouth that fills the screen. Eyes and teeth come from the game."""
    skin, deep, pink = '#a98ae6', '#7f5fc4', '#ff9fbd'
    head = melt(0.7, egg((0, 1.6, -2.2), (2.75, 2.5, 1.8), skin), egg((0, -1.4, -2.1), (3.1, 2.2, 1.6), skin))
    upper = melt(0.5, *[egg((s * 1.35, 2.35, -1.05), (1.65, 1.1, 1.25), skin) for s in (-1, 1)], egg((0, 2.3, -1.0), (1.8, 0.9, 1.2), skin))
    lower = melt(0.5, *[egg((s * 1.3, -2.75, -1.0), (1.75, 0.95, 1.25), skin) for s in (-1, 1)], egg((0, -2.8, -0.95), (1.8, 0.85, 1.25), skin))
    sides = [limb((s * 2.75, 1.6, -1.5), (s * 2.85, -2.1, -1.5), 0.62, 0.66, skin) for s in (-1, 1)]
    bumps = [egg((s * 1.5, 3.7, -1.35), (0.75, 0.74, 0.7), skin) for s in (-1, 1)]
    head = melt(0.3, head, upper, lower, *sides, *bumps)
    mouth = melt(0.3, egg((0, -0.18, -0.6), (2.62, 1.95, 1.75)), egg((0, -0.18, 0.4), (2.7, 1.98, 1.2)))
    head = carve(0.12, head, mouth, colour='#8c2443')
    ears = [carve(0.06, egg((s * 2.35, 3.95, -2.0), (0.42, 0.52, 0.26), skin, turn(z=-s * 32)), egg((s * 2.38, 3.98, -1.76), (0.24, 0.32, 0.16), rot=turn(z=-s * 32)), colour=pink) for s in (-1, 1)]
    gums = [melt(0.2, *[egg((x, y + (0.1 if up else -0.1) * -abs(x), -0.45 - abs(x) * 0.14), (0.5, 0.34, 0.42), '#ff8da6') for x in np.linspace(-1.9, 1.9, 5)]) for y, up in ((1.72, True), (-2.02, False))]
    tongue = carve(0.1, melt(0.3, egg((0, -1.75, -1.1), (1.45, 0.55, 1.0), '#ff7d97'), egg((0, -1.55, -1.7), (1.3, 0.6, 0.9), '#ff7d97')), limb((0, -1.15, -0.4), (0, -1.0, -1.9), 0.06, 0.1))
    head = melt(0.05, head, *ears, *gums, tongue, paint=0.02)
    head = carve(0.08, head, *[egg((s * 0.78, 2.95, 0.1), (0.26, 0.19, 0.3), rot=turn(z=s * 20)) for s in (-1, 1)], colour=deep)
    for s in (-1, 1):
        head = tint(head, pink, lambda p, s=s: 0.85 * spot((s * 2.3, 1.95, -0.3), (0.62, 0.42, 0.8), 0.7)(p))
    head = tint(head, '#d9c8fa', lambda p: 0.7 * spot((0, -3.6, -0.2), (2.2, 0.9, 1.6), 1)(p))
    return build('hippo', head, (-3.7, -4.0, -4.1), (3.7, 4.7, 0.6), 0.075, 14000, look('vinyl'))


def sponge():
    """Pink bath sponge with a blue scrubbing side and a cap of foam."""
    rng = np.random.default_rng(1)
    s = tint(block((0, 0, 0), (1.25, 0.8, 0.55), '#ff8fb8', 0.16), '#4fb7ea', lambda p: smoothstep(-0.17, -0.19, p[:, 1]))
    holes = []
    for i in range(90):
        f = rng.integers(3)
        at = rng.uniform((-0.55, -0.12, -0.27), (0.55, 0.33, 0.27))
        at[f] = np.sign(at[f]) * (0.63, 0.41, 0.285)[f]
        if at[1] > -0.12:
            holes.append(egg(at, rng.uniform(0.018, 0.045)))
    foam = [
        egg((rng.uniform(-0.52, 0.4), 0.42 + rng.uniform(0, 0.1), rng.uniform(-0.16, 0.2)), rng.uniform(0.1, 0.2), '#ffffff')
        for _ in range(16)
    ]
    whole = melt(0.02, carve(0.015, s, *holes, colour='#e0608f'), melt(0.03, *foam), paint=0.004)
    return build('sponge', whole, (-0.78, -0.5, -0.45), (0.78, 0.8, 0.45), 0.016, 6500, look('plush'))


def mud():
    rng = np.random.default_rng(6)
    blobs = [egg((np.cos(a) * r, np.sin(a) * r * 0.85, 0), (q, q * 0.9, 0.2), '#7a4a28') for a, r, q in zip(np.arange(9) * 0.7, rng.uniform(0.6, 1.0, 9), rng.uniform(0.22, 0.45, 9))]
    m = melt(0.22, egg((0, 0, 0), (0.85, 0.75, 0.34), '#7a4a28'), *blobs, egg((1.25, 0.5, 0), (0.13, 0.13, 0.1), '#7a4a28'), egg((-1.1, -0.85, 0), (0.12, 0.12, 0.09), '#7a4a28'))
    m = bend(m, lambda p: 0.025 * np.sin(p[:, 0] * 8 + 2 * np.sin(p[:, 1] * 6)))
    m = tint(m, '#a56c3e', lambda p: 0.6 * smoothstep(0.18, 0.36, p[:, 2]))
    return build('mud', m, (-1.6, -1.4, -0.45), (1.6, 1.4, 0.45), 0.04, 1500, look('shiny'))


def germ():
    g = melt(0.08, egg((0, 0, 0), (0.2, 0.19, 0.17), '#ffffff'), *[limb((np.cos(a) * 0.15, np.sin(a) * 0.15, 0), (np.cos(a) * 0.29, np.sin(a) * 0.29, 0.02), 0.035, 0.055, '#ffffff') for a in np.arange(7) * 0.8976 + 0.3])
    g = carve(0.012, g, keep(0.01, ring((0, -0.01, 0.16), 0.075, 0.018), block((0, -0.09, 0.2), (0.2, 0.09, 0.3), r=0.01)), colour='#5a2030')
    return build('germ', g, (-0.4, -0.4, -0.22), (0.4, 0.4, 0.24), 0.014, 1400, look('vinyl'))


def toothbrush():
    blue = '#2f98f0'
    handle = melt(0.12, limb((0, -2.3, 0), (0, -1.2, 0.03), 0.17, 0.2, blue), limb((0, -1.2, 0.03), (0, -0.2, 0), 0.2, 0.1, blue), block((0, 0.45, 0), (0.44, 1.08, 0.24), blue, 0.12))
    handle = tint(handle, '#ffffff', lambda p: smoothstep(0.3, 0.6, np.sin(p[:, 1] * 16)) * smoothstep(-0.95, -1.05, p[:, 1]) * smoothstep(-2.05, -1.95, p[:, 1]))
    tufts = []
    for i in range(6):
        for j, x in enumerate((-0.12, 0, 0.12)):
            tufts.append(limb((x, 0.02 + i * 0.17, -0.1), (x * 1.08, 0.02 + i * 0.17, -0.42), 0.05, 0.058, ('#ffffff', '#ff8fb8')[(i + j) % 2]))
    bristle = bend(melt(0.006, *tufts, paint=0.003), lambda p: 0.006 * np.sin(p[:, 0] * 160) * np.sin(p[:, 1] * 160) * (p[:, 2] < -0.15))
    return build('toothbrush', melt(0.01, handle, bristle, paint=0.004), (-0.35, -2.6, -0.56), (0.35, 1.12, 0.32), 0.021, 6000, look('vinyl'))


GARDEN = [bush, tree, trunk, broplant, petals, heart, stem, sprig, cloud, basket, nest, stump, seed]
TOYS = [
    hat_ember, hat_pesta, hat_mahkota, hat_koki, violin, bow, scooter, wheel,
    hippo, sponge, mud, germ, toothbrush,
]
GROUPS = {'garden': GARDEN, 'toys': TOYS}


def main(groups=GROUPS):
    args = sys.argv[sys.argv.index('--') + 1 :]
    # Last word: a group such as 'garden', or a few names to try out.
    what = args[-1]
    chosen = groups.get(what) or [f for group in groups.values() for f in group if f.__name__ in what.split(',')]
    t = time.time()
    studio.fresh()
    objects = []
    x = 0.0
    for make in chosen:
        start = time.time()
        o = make()
        o.name = make.__name__
        # In a long row while the shadows are baked, so nothing shades its neighbour.
        half = max(abs(v[0]) for v in o.bound_box)
        x += half + 0.6
        o.location = (x, 0, 0)
        x += half + 0.6
        objects.append(o)
        print('BUILD', make.__name__, round(time.time() - start, 1), 's', sum(len(p.vertices) - 2 for p in o.data.polygons))
    bpy.context.view_layer.update()
    ship.shade(objects, reach=0.8)
    for o in objects:
        o.location = (0, 0, 0)
    bpy.context.view_layer.update()
    ship.export(objects, args[0])
    print('BUILD props', round(time.time() - t, 1), 's')
    if len(args) > 1 and args[1].endswith('.png'):
        studio.sky((0.85, 0.92, 1.0), 0.8)
        studio.area((-20, 30, 40), (0, 0, 0), 14, 30000, (1, 0.94, 0.86))
        columns = 5
        for i, o in enumerate(objects):
            size = max(o.dimensions)
            k = 3.4 / size
            mid = sum((np.array(v) for v in o.bound_box), np.zeros(3)) / 8
            o.scale = (k, k, k)
            o.location = np.array([(i % columns - (columns - 1) / 2) * 4, 0, -(i // columns) * 4.0]) - mid * k
        rows = (len(objects) - 1) // columns + 1
        studio.camera((0, -(rows - 1) * 2 + 2, 60), (0, -(rows - 1) * 2, 0), 19.5)
        studio.shoot(args[1], 1000, int(1000 * rows / columns), 32)
        print('SHOT props')


if __name__ == '__main__':
    main()
