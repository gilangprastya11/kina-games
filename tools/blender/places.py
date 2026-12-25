"""The painted worlds behind the games.

    blender -b -P tools/blender/places.py -- <place> <out.png> [width] [samples]
"""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np

import garden
import rooms
import studio
from clay import *

SHAPE = 1.6  # width / height of every world


def meadow():
    """Sunny hills: the menu, hugs, eggs, elephants and most outdoor games."""
    rng = np.random.default_rng(1)

    def hills(x, z):
        far = smoothstep(-2, -40, z)
        return far * (garden.noise(x, z, 2) * 2.2 + 1.2) + smoothstep(-45, -90, z) * 9 * (0.6 + 0.4 * np.sin(x * 0.09 + 1)) + 0.06 * garden.noise(x * 3, z * 3)

    grass = garden.leafy('grass')
    cloth = studio.material('soft', 0.9)
    garden.land(hills, material=cloth, dark='#3d8426', light='#6fb23a')
    # Dense and fine close by, thinner further away.
    for count, near, far, h, w, seed in ((260000, 11.6, 1, 0.3, 0.035, 1), (200000, 1, -14, 0.36, 0.05, 2), (150000, -14, -45, 0.6, 0.12, 3)):
        z = rng.uniform(far, near, count)
        x = rng.uniform(-1, 1, count) * (6 + (11 - z) * 0.85)
        roots = np.stack([x, hills(x, z), z], 1)
        patch = 0.75 + 0.35 * garden.noise(x * 2.2, z * 2.2, 9)
        garden.blades('grass', roots, h * patch, w, '#2f7a1f', '#a5da4e', grass, seed)
    bark = studio.material('bark', 0.9)
    for i, (x, z, s) in enumerate([(-7.6, -8, 1.3), (8.3, -10, 1.5), (-13, -24, 1.7), (14, -28, 1.9), (-5, -38, 1.7), (6, -44, 1.8), (25, -44, 2.6), (-27, -42, 2.6)]):
        garden.tree((x, hills(np.float32([x]), np.float32([z]))[0] - 0.1, z), s, grass, bark, i, leaves=9000 if z > -15 else 4000)
    petals = [('#ffffff', '#ffc62e'), ('#ff8fb6', '#ffd84d'), ('#ffd23f', '#ff9a3c'), ('#c9a2ff', '#ffe27a')]
    for i in range(150):
        z = 9.4 - 16 * rng.random() ** 0.8
        x = rng.uniform(-1, 1) * (4 + (11 - z) * 0.7)
        if abs(x) < 3 and z > 0 and rng.random() < 0.6:
            continue  # leave room for the players
        p = petals[rng.integers(4)]
        garden.daisy((x, hills(np.float32([x]), np.float32([z]))[0], z), rng.uniform(0.7, 1.05), *p, grass, 0.42, i)
    sky_clouds([(-15, 13, -60, 1.9), (3, 15.5, -66, 2.3), (19, 12, -62, 1.7), (-34, 14, -70, 2.2)], shade=('#b9cdf0', '#ffffff'))
    garden.gradient_sky('#3b9cf2', '#c4e8ff', 1.0, high=0.3)
    garden.sunshine(4.2)
    garden.backdrop_camera()


def hills_like(seed, tall=9.0, rough=2.2):
    def f(x, z):
        far = smoothstep(-2, -40, z)
        return far * (garden.noise(x, z, seed) * rough + rough * 0.55) + smoothstep(-45, -90, z) * tall * (0.6 + 0.4 * np.sin(x * 0.09 + seed)) + 0.06 * garden.noise(x * 3, z * 3)
    return f


def lawn(height, dark, light, seed=1, land=('#3d8426', '#6fb23a'), tall=1.0):
    """Ground covered in blades: fine and dense close by."""
    rng = np.random.default_rng(seed)
    grass = garden.leafy('grass')
    garden.land(height, material=studio.material('soft', 0.9), dark=land[0], light=land[1])
    for count, near, far, h, w, k in ((230000, 11.6, 1, 0.3, 0.035, 1), (180000, 1, -14, 0.36, 0.05, 2), (130000, -14, -45, 0.6, 0.12, 3)):
        z = rng.uniform(far, near, count)
        x = rng.uniform(-1, 1, count) * (6 + (11 - z) * 0.85)
        patch = 0.75 + 0.35 * garden.noise(x * 2.2, z * 2.2, 9)
        garden.blades('grass', np.stack([x, height(x, z), z], 1), h * patch * tall, w, dark, light, grass, seed * 10 + k)
    return grass


def on(height, x, z):
    return float(height(np.float32([x]), np.float32([z]))[0])


def soft_light(material, below, above, share=0.85):
    """Paint most of the light by hand, so green grass cannot colour a cloud from below."""
    n, l = material.node_tree.nodes, material.node_tree.links
    out = next(x for x in n if x.type == 'OUTPUT_MATERIAL')
    lit = out.inputs['Surface'].links[0].from_socket
    normal = n.new('ShaderNodeNewGeometry')
    dot = n.new('ShaderNodeVectorMath')
    dot.operation = 'DOT_PRODUCT'
    dot.inputs[1].default_value = (-0.38, -0.3, 0.87)  # up, and a little towards the sun
    ramp = n.new('ShaderNodeValToRGB')
    ramp.color_ramp.interpolation = 'EASE'
    first, last = ramp.color_ramp.elements
    first.position, last.position = 0.0, 0.72
    first.color, last.color = (*rgb(below), 1), (*rgb(above), 1)
    glow = n.new('ShaderNodeEmission')
    mix = n.new('ShaderNodeMixShader')
    mix.inputs[0].default_value = share
    l.new(normal.outputs['Normal'], dot.inputs[0])
    l.new(dot.outputs['Value'], ramp.inputs[0])
    l.new(ramp.outputs[0], glow.inputs[0])
    l.new(lit, mix.inputs[1])
    l.new(glow.outputs[0], mix.inputs[2])
    l.new(mix.outputs[0], out.inputs['Surface'])


def sky_clouds(spots, glow=0.35, shade=None):
    white = studio.material('cloud', 1.0, False, (1, 1, 1), skin=0.5, glow=glow)
    if shade:
        soft_light(white, *shade)
    for i, (x, y, z, s) in enumerate(spots):
        garden.cloud((x, y, z), s, white, i)


def barn(x, z, s, y=0.0):
    """Red barn with a round roof and white trim."""
    red, trim = '#d8453a', '#fff6e8'
    rooms.solid((x, y + 1.5 * s, z), (4 * s, 3 * s, 3.6 * s), red, 0.05, rough=0.8)
    for i in np.arange(-1.8, 1.9, 0.4):
        rooms.solid((x + i * s, y + 1.5 * s, z + 1.81 * s), (0.03 * s, 3 * s, 0.04), '#b93228', 0.0)
    roof = [(-2.0, 0), (-1.55, 1.2), (0, 2.0), (1.55, 1.2), (2.0, 0)]
    rooms.flat_shape([(a * s, b * s) for a, b in roof], (x, y + 3 * s, z), 3.6 * s, red, r=0.02, rough=0.8)
    outer = [(-2.35, -0.25), (-1.72, 1.32), (0, 2.25), (1.72, 1.32), (2.35, -0.25), (2.1, -0.25), (1.52, 1.12), (0, 1.98), (-1.52, 1.12), (-2.1, -0.25)]
    rooms.flat_shape([(a * s, b * s) for a, b in outer], (x, y + 3 * s, z), 4.1 * s, '#8d97a8', r=0.03, rough=0.5)
    rooms.solid((x, y + 1.15 * s, z + 1.84 * s), (1.9 * s, 2.3 * s, 0.12), trim, 0.03)
    rooms.solid((x, y + 1.12 * s, z + 1.88 * s), (1.62 * s, 2.05 * s, 0.12), '#b93228', 0.02)
    for a in (-1, 1):
        rooms.solid((x, y + 1.12 * s, z + 1.92 * s), (0.17 * s, 2.5 * s, 0.1), trim, 0.02, (0, 0, a * 38))
    rooms.drum((x, y + 3.85 * s, z + 1.84 * s), 0.52 * s, 0.14, trim, rot=(90, 0, 0))
    rooms.drum((x, y + 3.85 * s, z + 1.9 * s), 0.38 * s, 0.14, '#5b3a34', rot=(90, 0, 0))


def fence(height, z, x0, x1, colour='#fff8ec'):
    for x in np.arange(x0, x1, 0.95):
        y = on(height, x, z)
        rooms.solid((x, y + 0.6, z), (0.24, 1.3, 0.12), colour, 0.05, rough=0.8)
    for lift in (0.4, 0.88):
        xs = np.arange(x0, x1, 0.95)
        for a, b in zip(xs[:-1], xs[1:]):
            ya, yb = on(height, a, z), on(height, b, z)
            rooms.solid(((a + b) / 2, (ya + yb) / 2 + lift, z - 0.07), (1.0, 0.15, 0.08), colour, 0.03, (0, 0, -np.degrees(np.arctan2(yb - ya, 0.95))), rough=0.8)


def sunflower(at, s, leaf):
    x, y, z = at
    garden.daisy(at, s, '#ffc31f', '#6b3a1c', leaf, 1.5, int(abs(x * 31 + z * 7)), 15)


def farm():
    """A barn, a white fence and hay: animals, eggs and vegetables."""
    h = hills_like(5)
    leaf = lawn(h, '#3f8a22', '#b9dd55', 4)
    barn(-7.2, -18, 1.2, on(h, -7.2, -18) - 0.2)
    fence(h, -7.2, -14, 14.5)
    hay = studio.material('hay', 0.95)
    rng = np.random.default_rng(3)
    for x, z, r in ((6.1, -10.5, 1.15), (8.6, -12, 1.25), (-3.4, -11.5, 0.9)):
        y = on(h, x, z) + r * 0.95
        rooms.drum((x, y, z), r, r * 1.5, '#e9bd55', 0.08, rot=(90, 18, 0), rough=0.95)
        paths = [(np.stack([x + np.cos(a) * r * q * np.linspace(1, 0.98, 4), y + np.sin(a) * r * q * np.linspace(1, 1.02, 4), z + np.linspace(0.6, 0.86, 4) * r], 1), np.full(4, 0.02)) for a, q in zip(rng.uniform(0, 6.28, 260), rng.uniform(0.1, 1, 260) ** 0.6)]
        strands('hay', paths, [rgb('#ffdf86') * rng.uniform(0.7, 1.1) for _ in paths], hay, sides=4)
    for i in range(20):
        x = rng.uniform(4.6, 9.5) * (1 if i % 3 else -1)
        z = rng.uniform(-5.8, 0.8)
        sunflower((x, on(h, x, z), z), rng.uniform(1.0, 1.25), leaf)
    for i in range(36):
        z = 9.2 - 9 * rng.random()
        x = rng.uniform(-1, 1) * (4 + (11 - z) * 0.6)
        garden.daisy((x, on(h, x, z), z), rng.uniform(0.6, 0.85), '#ffffff', '#ffc62e', leaf, 0.42, i)
    bark = studio.material('bark', 0.9)
    for i, (x, z, s) in enumerate([(10.5, -21, 1.8), (-17, -26, 2.0), (3, -36, 1.8), (17, -40, 2.2)]):
        garden.tree((x, on(h, x, z) - 0.1, z), s, leaf, bark, i + 20, leaves=5000)
    sky_clouds([(-9, 14, -60, 2.0), (8, 12, -64, 1.8), (21, 15.5, -66, 2.2)], shade=('#b9cdf0', '#ffffff'))
    garden.gradient_sky('#4aa6f2', '#dff2ff', 1.0, high=0.3)
    garden.sunshine(4.2)
    garden.backdrop_camera()


def sunset():
    """Golden evening: the violin and the cotton plants."""
    h = hills_like(8, 7, 1.8)
    leaf = lawn(h, '#5f8a2a', '#e6d56a', 6, ('#6f8f30', '#c9b84a'), 1.15)
    bark = studio.material('bark', 0.9)
    for i, (x, z, s) in enumerate([(-8.6, -11, 1.6), (9.4, -15, 1.7), (-4, -40, 1.8), (15, -42, 2.2)]):
        garden.tree((x, on(h, x, z) - 0.1, z), s, leaf, bark, i + 40, '#a65a22', '#ffc455', 8000 if z > -20 else 4500)
    rng = np.random.default_rng(6)
    for i in range(80):
        z = 9.3 - 13 * rng.random() ** 0.8
        x = rng.uniform(-1, 1) * (4 + (11 - z) * 0.65)
        garden.daisy((x, on(h, x, z), z), rng.uniform(0.6, 0.95), ('#fff3dc', '#ff8f5c', '#ffd23f', '#f4728f')[i % 4], '#c9641f', leaf, 0.45, i)
    rooms.ball((5.2, 9.2, -84), 3.6, '#fff0b0', glow=3.0)
    sky_clouds([(-13, 13, -60, 2.0), (3, 15.5, -66, 1.9), (18, 12, -62, 1.7)], 0.12, shade=('#e8a493', '#fff0dc'))
    garden.gradient_sky('#f79a8a', '#ffe9b8', 0.95, high=0.32)
    garden.sunshine(4.0, (1, 0.84, 0.62), 5, (-7, 5, 5))
    garden.backdrop_camera()


def palm(x, z, s, lean):
    bark = studio.material('bark', 0.9)
    path = spline([(x, -0.3, z), (x + lean * 0.35, 2.2 * s, z), (x + lean, 4.6 * s, z)], 16)
    trunk = melt(0.05, *[limb(path[i], path[i + 1], 0.27 * s * (1 - i * 0.03), 0.23 * s * (1 - i * 0.03), '#b98552' if i % 2 else '#a5734a') for i in range(15)])
    build('palm', trunk, (min(x, x + lean) - 0.7 * s, -0.4, z - 0.6 * s), (max(x, x + lean) + 0.7 * s, 5 * s, z + 0.6 * s), 0.07, 4000, bark)
    leaf, rng, top = garden.leafy('palm'), np.random.default_rng(3), path[-1]
    paths, tones = [], []
    for i in range(11):
        a = i * 0.571 + 0.2
        out = np.float32([np.cos(a), 0, np.sin(a) * 0.8])
        mid = spline([top, top + out * 1.2 * s + [0, 0.55 * s, 0], top + out * 2.6 * s + [0, -0.7 * s, 0]], 22)
        paths.append((mid, np.full(22, 0.04 * s), (0, 1, 0)))
        tones.append('#5f9a34')
        side = np.cross(out, [0, 1, 0])
        for j in range(3, 22):
            for q in (-1, 1):
                long = 0.95 * s * np.sin(np.pi * (0.15 + 0.8 * j / 22))
                tip = mid[j] + (side * q * 0.85 + out * 0.45) * long + np.float32([0, -0.3 * long, 0])
                paths.append((spline([mid[j], (mid[j] + tip) / 2 + [0, 0.05, 0], tip], 5), 0.075 * s * np.float32([0.5, 1, 0.9, 0.6, 0.15]), (0, 1, 0)))
                tones.append(rgb('#4ca640') * rng.uniform(0.75, 1.3))
    strands('palm', paths, tones, leaf, sides=6, flat=0.2)
    for a in (0.4, 2.2, 4.3):
        rooms.ball((top[0] + np.cos(a) * 0.3 * s, top[1] - 0.28 * s, z + np.sin(a) * 0.3 * s), 0.24 * s, '#8a5a34')


def beach():
    """Warm sand and a turquoise sea: watermelon time."""
    rng = np.random.default_rng(2)
    sand = lambda x, z: 0.12 * garden.noise(x * 1.6, z * 2.2, 3) + 0.03 * np.sin(x * 5 + 3 * np.sin(z * 2)) - 0.9 * smoothstep(-6.5, -13, z)
    m = studio.material('sand', 0.95)
    garden.land(sand, (-26, 26), (-16, 13), 0.1, '#eebf78', '#ffe3ae', m)
    sea = garden.land(lambda x, z: -0.42 + 0.07 * np.sin(z * 1.9 + 0.7 * np.sin(x * 0.5)) + 0.04 * np.sin(x * 1.7 + z), (-90, 90), (-120, -6), 0.45, '#1fb6cf', '#4fd8dc', studio.material('sea', 0.08, coat=0.4))
    xs = np.linspace(-26, 26, 420)
    for z0, r in ((-8.9, 0.2), (-10.6, 0.13), (-13.2, 0.12)):
        zs = z0 + 0.5 * np.sin(xs * 0.55 + z0) + 0.16 * np.sin(xs * 2.1)
        strands('foam', [(np.stack([xs, np.full(420, -0.37), zs], 1), r * (1 + 0.45 * np.sin(xs * 3.1 + z0)), (0, 1, 0))], ['#ffffff'], rooms.paint('#ffffff', 0.7, 0.15), sides=8, flat=0.4)
    palm(-7.0, -5.0, 1.0, 1.2)
    # Umbrella, towel, bucket and a sandcastle
    rooms.drum((6.2, 1.6, -4.2), 0.06, 3.6, '#fff6e8', rot=(0, 0, 8))
    n = 12
    for i in range(n):
        a = np.arange(9) / 8 * np.pi / 2
        t0, t1 = i / n * 2 * np.pi, (i + 1) / n * 2 * np.pi
        v = np.concatenate([np.stack([np.sin(a) * 2.1 * np.cos(t), np.cos(a) * 0.95 - 0.06 * (a > 1.5), np.sin(a) * 2.1 * np.sin(t)], 1) for t in (t0, t1)])
        q = [[k, k + 1, k + 10, k + 9] for k in range(8)]
        garden.fast_mesh('umbrella', v + np.float32([5.95, 2.9, -4.2]), q, None, rooms.paint(('#ff6b6b', '#fffaf0')[i % 2], 0.8))
    rooms.solid((5.4, 0.12, -2.2), (1.7, 0.06, 2.9), '#59b7e8', 0.02, (0, -14, 0), rough=0.95)
    castle = '#e8b86e'
    for dx, dz, r, hgt in ((0, 0, 0.55, 0.8), (-0.75, 0.25, 0.36, 0.95), (0.75, 0.25, 0.36, 0.95), (0, -0.2, 0.33, 1.5)):
        rooms.drum((-4.4 + dx, hgt / 2, -1.8 + dz), r, hgt, castle, 0.05, rough=0.95)
        for a in np.arange(6) * 1.047:
            rooms.solid((-4.4 + dx + np.cos(a) * r * 0.82, hgt + 0.05, -1.8 + dz + np.sin(a) * r * 0.82), (0.14, 0.17, 0.14), castle, 0.03, (0, -np.degrees(a), 0), rough=0.95)
    rooms.drum((-4.4, 1.95, -2.0), 0.02, 0.8, '#fff6e8')
    rooms.flat_shape([(0, 0.17), (0.42, 0), (0, -0.17)], (-4.38, 2.2, -2.0), 0.03, '#ff5f7f')
    rooms.drum((-2.6, 0.32, -0.9), 0.24, 0.56, '#ff7a6b', 0.04, top=0.33, rough=0.3)
    rooms.ball((3.2, 0.5, -1.0), 0.5, '#ffffff', rough=0.25)
    for i, c in enumerate(('#ff5f7f', '#ffc94a', '#49b8f0')):
        rooms.ball((3.2 + np.cos(i * 2.1) * 0.1, 0.5 + np.sin(i * 2.1) * 0.1, -0.95 + 0.0), 0.475, c, rough=0.25)
    for i in range(26):
        x, z = rng.uniform(-6, 6), rng.uniform(-1, 7)
        rooms.ball((x, sand(np.float32([x]), np.float32([z]))[0] + 0.02, z), (0.09, 0.04, 0.07), ('#ffd9cf', '#fff3e2', '#f6b7a6')[i % 3])
    sky_clouds([(-13, 9.5, -70, 1.9), (3, 13, -74, 2.2), (17, 9, -70, 1.6)])
    garden.gradient_sky('#38a4f0', '#d4f3ff', 1.0, high=0.3)
    garden.sunshine(3.9)
    garden.backdrop_camera(pitch=-4.5, eye=3.0, back=10.5, fov=46, focus=11)


def clouds():
    """High above everything, with a rainbow: balloons and numbers."""
    spots = [(-7.5, -1.2, -6, 1.5), (0.5, -2.0, -4, 1.7), (8, -1.3, -7, 1.6), (-14, 0.2, -20, 2.4), (-3, -0.8, -18, 2.4), (9, -0.4, -20, 2.6), (20, 0.4, -24, 2.6), (-24, 1.0, -40, 3.6), (-7, 0.2, -42, 3.4), (12, 0.4, -44, 3.8), (30, 1.4, -46, 3.6), (-15, 10.5, -58, 1.7), (15, 12.5, -60, 1.9)]
    sky_clouds(spots, 0.12)
    t = np.linspace(0, np.pi, 90)
    for i, c in enumerate(('#ff6b7a', '#ffa24a', '#ffe05a', '#7fdc7a', '#5cc0f5', '#a98cf0')):
        r = 17 - i * 0.62
        strands('rainbow', [(np.stack([np.cos(t) * r + 1, np.sin(t) * r * 0.82 - 3, np.full(90, -52.0)], 1), np.full(90, 0.36), (0, 0, 1))], [c], rooms.paint(c, 0.6, 0.5), sides=10, flat=0.5)
    garden.gradient_sky('#4aa3f3', '#dff1ff', 1.0, high=0.32)
    garden.sunshine(3.4)
    garden.backdrop_camera(pitch=1.5, eye=2.6)


def house(x, z, w, h, wall, roof, door):
    rooms.solid((x, h / 2, z), (w, h, 3), wall, 0.05, rough=0.85)
    rooms.flat_shape([(-w / 2 - 0.35, 0), (0, w * 0.42), (w / 2 + 0.35, 0)], (x, h, z), 3.6, roof, r=0.05, rough=0.75)
    front = z + 1.5
    rooms.solid((x, 0.85, front + 0.02), (0.95, 1.75, 0.1), '#fffaf0', 0.03)
    rooms.solid((x, 0.82, front + 0.06), (0.75, 1.6, 0.1), door, 0.03)
    rooms.ball((x + 0.24, 0.8, front + 0.14), 0.05, '#ffd55c')
    for s in (-1, 1):
        for y in np.arange(1.35, h - 0.5, 1.7):
            if abs(s * w * 0.3) < 0.75 and y < 1.9:
                continue
            rooms.solid((x + s * w * 0.3, y, front + 0.02), (0.92, 1.08, 0.1), '#fffaf0', 0.03)
            rooms.solid((x + s * w * 0.3, y, front + 0.05), (0.74, 0.9, 0.1), '#8fd0f2', 0.01, rough=0.12)
            rooms.solid((x + s * w * 0.3, y, front + 0.11), (0.05, 0.9, 0.04), '#fffaf0', 0.0)
            rooms.solid((x + s * w * 0.3, y - 0.62, front + 0.2), (1.0, 0.2, 0.3), '#c9784f', 0.03)
            for q in range(5):
                rooms.ball((x + s * w * 0.3 - 0.4 + q * 0.2, y - 0.47, front + 0.24), 0.13, ('#ff7a8f', '#ffd24a', '#6fc05a')[q % 3], rough=0.8)


def street():
    """A friendly row of houses: food delivery."""
    rooms.solid((0, -0.2, -2.4), (40, 0.5, 4.4), '#f1dcc0', 0.08, rough=0.9)
    for x in np.arange(-13, 13, 1.05):
        for z in (-1.1, -2.15):
            rooms.solid((x, 0.06, z), (1.0, 0.04, 1.0), ('#ecd3b2', '#f5e4cc')[int(round(x / 1.05 + z)) % 2], 0.02, rough=0.9)
    rooms.solid((0, -0.3, 5.5), (40, 0.3, 11.5), '#7d8597', 0.0, rough=0.9)
    for x in np.arange(-12, 13, 2.6):
        rooms.solid((x, -0.145, 3.6), (1.4, 0.02, 0.2), '#fff6e0', 0.0)
    for x, w, h, a, b, c in ((-10.6, 3.8, 3.9, '#ffd98f', '#e0694f', '#4aa39a'), (-6.6, 3.7, 4.7, '#f7a9b0', '#7f6bc0', '#ffffff'), (-2.5, 4.0, 4.1, '#a8dcd2', '#e58a4a', '#e0694f'), (1.7, 3.9, 5.0, '#ffe7a6', '#5f93cc', '#7ccb6b'), (5.9, 4.0, 4.2, '#c9b6f0', '#d9657c', '#ffc94a'), (10.2, 4.0, 4.8, '#ffc49b', '#4aa39a', '#7f6bc0')):
        house(x, -6.0, w, h, a, b, c)
    leaf, bark = garden.leafy('leaf'), studio.material('bark', 0.9)
    for i, x in enumerate((-8.6, 8.2)):
        garden.tree((x, 0, -3.0), 0.85, leaf, bark, i + 60, leaves=7000)
    for x in (-4.4, 4.0):
        rooms.drum((x, 1.7, -1.0), 0.06, 3.4, '#3f4a63')
        rooms.ball((x, 3.55, -1.0), 0.27, '#fff0c0', glow=1.6)
        rooms.drum((x, 3.82, -1.0), 0.24, 0.14, '#3f4a63', top=0.08)
    sky_clouds([(-10, 14, -50, 1.7), (9, 13, -54, 1.9)])
    garden.gradient_sky('#5db0f4', '#e3f4ff', 1.0, high=0.35)
    garden.sunshine(3.6, at=(-5, 8, 9))
    garden.backdrop_camera(pitch=-3.5, eye=3.0, back=10, fov=50, focus=9.5, fstop=0.42)


def space():
    """Stars and soft coloured clouds."""
    w = bpy.data.worlds.new('space')
    w.use_nodes = True
    n, l = w.node_tree.nodes, w.node_tree.links
    co = n.new('ShaderNodeTexCoord')

    def cloud(scale, seed, low, high, colour):
        tex = n.new('ShaderNodeTexNoise')
        tex.noise_dimensions = '4D'
        tex.inputs['Scale'].default_value, tex.inputs['W'].default_value = scale, seed
        tex.inputs['Detail'].default_value, tex.inputs['Distortion'].default_value = 7, 0.6
        ramp = n.new('ShaderNodeValToRGB')
        ramp.color_ramp.interpolation = 'EASE'
        ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[1].position = low, high
        ramp.color_ramp.elements[0].color, ramp.color_ramp.elements[1].color = (0, 0, 0, 1), (*rgb(colour), 1)
        l.new(co.outputs['Generated'], tex.inputs['Vector'])
        l.new(tex.outputs[0], ramp.inputs[0])
        return ramp.outputs[0]

    layers = [cloud(2.6, 1, 0.46, 0.8, '#7a4be0'), cloud(3.4, 5, 0.52, 0.85, '#e2569f'), cloud(2.2, 9, 0.5, 0.85, '#2f86e6')]
    total = None
    for x in layers:
        if total is None:
            total = x
            continue
        add = n.new('ShaderNodeVectorMath')
        l.new(total, add.inputs[0])
        l.new(x, add.inputs[1])
        total = add.outputs[0]
    base = n.new('ShaderNodeVectorMath')
    base.inputs[1].default_value = tuple(float(v) for v in rgb('#17164a'))
    l.new(total, base.inputs[0])
    l.new(base.outputs[0], n['Background'].inputs[0])
    n['Background'].inputs[1].default_value = 0.8
    bpy.context.scene.world = w
    rng = np.random.default_rng(4)
    for i in range(420):
        r = rng.random() ** 5 * 0.1 + 0.022
        rooms.ball((rng.uniform(-24, 24), rng.uniform(-13, 19), -40), r, ('#ffffff', '#ffe9b8', '#c9dcff')[i % 3], glow=5)
    garden.backdrop_camera(pitch=0, eye=2.6)


OUTSIDE = dict(meadow=meadow, farm=farm, sunset=sunset, beach=beach, clouds=clouds, street=street, space=space)
INSIDE = {k: getattr(rooms, k) for k in ('nursery', 'kitchen', 'salon', 'bath', 'party', 'bedroom', 'night')}

if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1 :]
    name, out = args[:2]
    width = int(args[2]) if len(args) > 2 else 1920
    samples = int(args[3]) if len(args) > 3 else 64
    t = time.time()
    studio.fresh()
    {**OUTSIDE, **INSIDE}[name]()
    print('BUILD', name, round(time.time() - t, 1), 's')
    bpy.context.scene.view_settings.view_transform = 'Khronos PBR Neutral'
    studio.shoot(os.path.abspath(out), width, int(width / SHAPE), samples)
    print('SHOT', name, round(time.time() - t, 1), 's')
