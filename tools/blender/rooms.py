"""Rooms for the indoor games: nursery, kitchen, salon, bathroom, party, bedroom.

Numbers are in game axes. The back wall stands at z = -4, the floor is y = 0.
"""
import bpy
import numpy as np
from mathutils import Matrix

import garden
import studio
from clay import *

WALL = -4.0
_mats = {}


def paint(colour, rough=0.55, glow=0.0, metal=0.0, coat=0.0):
    key = (colour, rough, glow, metal, coat)
    if key not in _mats:
        m = studio.material('m', rough, False, tuple(float(v) for v in rgb(colour)), glow=glow, coat=coat)
        m.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = metal
        _mats[key] = m
    return _mats[key]


def _add(o, at, colour, rot=(0, 0, 0), bevel=0.0, **look):
    x, y, z = at
    o.location = (x, -z, y)
    o.rotation_euler = (np.radians(rot[0]), np.radians(-rot[2]), np.radians(rot[1]))
    o.data.materials.append(colour if not isinstance(colour, str) else paint(colour, **look))
    o.data.shade_smooth()
    if bevel:
        b = o.modifiers.new('b', 'BEVEL')
        b.width, b.segments, b.limit_method = bevel, 4, 'ANGLE'
        b.harden_normals = True
    return o


def solid(at, size, colour, r=0.05, rot=(0, 0, 0), **look):
    bpy.ops.mesh.primitive_cube_add(size=1)
    o = bpy.context.object
    w, h, d = size
    o.data.transform(Matrix.Diagonal((w, d, h, 1)))
    return _add(o, at, colour, rot, min(r, min(size) * 0.49), **look)


def ball(at, r, colour, **look):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=24, radius=1)
    o = bpy.context.object
    rx, ry, rz = np.broadcast_to(r, 3)
    o.data.transform(Matrix.Diagonal((rx, rz, ry, 1)))
    return _add(o, at, colour, **look)


def drum(at, r, h, colour, bevel=0.03, top=None, rot=(0, 0, 0), **look):
    bpy.ops.mesh.primitive_cone_add(vertices=56, radius1=r, radius2=r if top is None else top, depth=h)
    return _add(bpy.context.object, at, colour, rot, min(bevel, h * 0.45), **look)


def hoop(at, r, thick, colour, rot=(90, 0, 0), **look):
    bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=thick, major_segments=64, minor_segments=14)
    return _add(bpy.context.object, at, colour, rot, **look)


def flat_shape(points, at, depth, colour, rot=(0, 0, 0), r=0.02, **look):
    """An outline in x and y, given some thickness."""
    n = len(points)
    v = [(x, -d, y) for d in (depth / 2, -depth / 2) for x, y in points]
    f = [list(range(n)), list(range(2 * n - 1, n - 1, -1))] + [[i, i + n, (i + 1) % n + n, (i + 1) % n] for i in range(n)]
    me = bpy.data.meshes.new('flat')
    me.from_pydata(v, [], f)
    me.update()
    o = bpy.data.objects.new('flat', me)
    bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    o.select_set(False)
    return _add(o, at, colour, rot, r, **look)


def star_points(r, n=5, inner=0.52):
    a = np.arange(2 * n) * np.pi / n
    k = np.where(np.arange(2 * n) % 2, r * inner, r)
    return list(zip(np.sin(a) * k, np.cos(a) * k))


def heart_points(r):
    t = np.linspace(0, 2 * np.pi, 40, endpoint=False)
    return list(zip(r * np.sin(t) ** 3, r * (13 * np.cos(t) - 5 * np.cos(2 * t) - 2 * np.cos(3 * t) - np.cos(4 * t)) / 16))


# ---- Building blocks ---------------------------------------------------------


def shell(upper, lower=None, rail='#fffaf0', rail_y=1.55, floor=('#d9a066', '#c98c52', '#e3b07a'), skirting=True):
    solid((0, 4, WALL - 0.15), (26, 9, 0.3), upper, 0.0, rough=0.85)
    if lower:
        solid((0, rail_y / 2, WALL + 0.02), (26, rail_y, 0.08), lower, 0.0, rough=0.7)
        for x in np.arange(-10, 10.1, 0.62):
            solid((x, rail_y / 2, WALL + 0.07), (0.035, rail_y, 0.05), lower, 0.012, rough=0.7)
        solid((0, rail_y, WALL + 0.09), (26, 0.11, 0.16), rail, 0.04)
    if skirting:
        solid((0, 0.14, WALL + 0.11), (26, 0.28, 0.12), rail, 0.04)
    rng = np.random.default_rng(5)
    if floor:
        for i, z in enumerate(np.arange(WALL, 9, 0.62)):
            x = -13 - rng.random() * 3
            while x < 13:
                w = rng.uniform(2.4, 4.2)
                solid((x + w / 2, -0.1, z + 0.31), (w - 0.02, 0.2, 0.6), floor[rng.integers(len(floor))], 0.018, rough=0.42)
                x += w


def lighting(warm=1.0, key='#fff0d8', fill='#dcebff', ambient=0.55, side=-1):
    studio.sky(tuple(float(v) for v in rgb('#fff3e6')), ambient * warm)
    studio.area((side * 7, 7.5, 5), (0, 1.5, -2), 3.5, 900 * warm, tuple(float(v) for v in rgb(key)))
    studio.area((-side * 8, 4, 6), (0, 1.5, -2), 5, 180 * warm, tuple(float(v) for v in rgb(fill)))


def eye():
    garden.backdrop_camera(pitch=-8, eye=3.2, back=9, fov=52, focus=8.2, fstop=0.42)


def window(x, y, w, h, frame='#fffdf7', curtain='#ff9fb5', sky=('#8fd0ff', '#dff3ff'), glow=1.3):
    solid((x, y, WALL + 0.01), (w, h, 0.04), sky[0], 0.0, glow=glow)
    for k, (lift, c) in enumerate(((0.3, '#96dd6c'), (0.2, '#7fcf5e'))):
        xs = np.linspace(-w / 2, w / 2, 24)
        top = -h / 2 + h * (lift + 0.09 * np.sin(xs / w * 6 + k * 2.6))
        flat_shape([(-w / 2, -h / 2), *zip(xs, top), (w / 2, -h / 2)], (x, y, WALL + 0.035 + 0.012 * k), 0.01, c, r=0.0, glow=0.55)
    for px, py, s in ((-0.2, 0.18, 0.13), (-0.08, 0.22, 0.17), (0.06, 0.18, 0.12)):
        ball((x + w * px, y + h * py, WALL + 0.03), (w * s, w * s * 0.62, 0.03), '#ffffff', glow=1.0)
    for dx in (-0.5, 0, 0.5):
        solid((x + dx * w, y, WALL + 0.12), (0.13 if dx else 0.075, h + 0.13, 0.16), frame, 0.03)
    for dy in (-0.5, 0, 0.5):
        solid((x, y + dy * h, WALL + 0.12), (w + 0.13, 0.13 if dy else 0.075, 0.16), frame, 0.03)
    solid((x, y - h / 2 - 0.1, WALL + 0.18), (w + 0.3, 0.11, 0.3), frame, 0.04)
    if curtain:
        drum((x, y + h / 2 + 0.3, WALL + 0.35), 0.045, w + 1.5, '#b98552', rot=(0, 0, 90))
        for s in (-1, 1):
            for i in range(6):
                drum((x + s * (w / 2 + 0.52 - i * 0.13), y - 0.05, WALL + 0.33 + 0.05 * (i % 2)), 0.1, h + 0.7, curtain, 0.05, rot=(0, 0, 0), rough=0.9)
            hoop((x + s * (w / 2 + 0.2), y - h * 0.22, WALL + 0.36), 0.36, 0.045, '#ffd55c', rot=(0, 0, 0))


def shelf(x, y, w, colour='#e8b27c'):
    solid((x, y, WALL + 0.4), (w, 0.1, 0.62), colour, 0.04)
    for s in (-1, 1):
        solid((x + s * w * 0.36, y - 0.16, WALL + 0.3), (0.08, 0.26, 0.34), colour, 0.03)


def books(x, y, count, seed=0, palette=('#ff7a6b', '#ffc94a', '#59b7e8', '#7ccb6b', '#b28cf0', '#fff2df')):
    rng = np.random.default_rng(seed)
    for i in range(count):
        w, h = rng.uniform(0.09, 0.17), rng.uniform(0.42, 0.62)
        lean = -11 if i == count - 1 else 0
        solid((x + w / 2 + (0.05 if lean else 0), y + h / 2, WALL + 0.42), (w, h, 0.42), palette[rng.integers(len(palette))], 0.02, (0, 0, lean))
        x += w + 0.012


def picture(x, y, size, colour, back='#fffaf0', frame='#e8b27c', shape='star'):
    solid((x, y, WALL + 0.05), (size, size, 0.09), frame, 0.03)
    solid((x, y, WALL + 0.08), (size * 0.8, size * 0.8, 0.09), back, 0.01, rough=0.9)
    pts = heart_points(size * 0.25) if shape == 'heart' else star_points(size * 0.27)
    flat_shape(pts, (x, y, WALL + 0.15), 0.05, colour)


def bunting(y, sag, colours, x0=-7.5, x1=7.5, count=17, z=WALL + 0.35, size=0.42):
    xs = np.linspace(x0, x1, count)
    ys = y - sag * (1 - ((xs - (x0 + x1) / 2) / ((x1 - x0) / 2)) ** 2)
    strands('cord', [(np.stack([xs, ys, np.full(count, z)], 1), np.full(count, 0.02))], ['#fff6e6'], paint('#fff6e6'), sides=6)
    for i in range(count - 1):
        x, yy = (xs[i] + xs[i + 1]) / 2, (ys[i] + ys[i + 1]) / 2
        slope = np.degrees(np.arctan2(ys[i + 1] - ys[i], xs[i + 1] - xs[i]))
        s = size
        flat_shape([(-s / 2, 0), (s / 2, 0), (0, -s * 1.15)], (x, yy, z), 0.03, colours[i % len(colours)], (0, 0, -slope), 0.01, rough=0.9)


def plant(x, z, s=1.0, pot='#ff9d6e', y=0.0, leaves=11, colour='#4ca650'):
    drum((x, y + 0.3 * s, z), 0.27 * s, 0.6 * s, pot, 0.05, top=0.36 * s, rot=(0, 0, 0))
    rng = np.random.default_rng(int(abs(x) * 100))
    m = garden.leafy('plant')
    paths, tones = [], []
    for i in range(leaves):
        a, tall = i * 2.4, rng.uniform(0.7, 1.25) * s
        out = np.float32([np.cos(a), 0, np.sin(a)])
        base = np.float32([x, y + 0.55 * s, z])
        path = spline([base, base + out * 0.16 * s + [0, tall * 0.6, 0], base + out * 0.5 * s + [0, tall * 0.85, 0]], 10)
        paths.append((path, 0.15 * s * np.sin(np.linspace(0.25, 3.05, 10)) ** 0.8, out + np.float32([0, 0.6, 0])))
        tones.append(rgb(colour) * rng.uniform(0.75, 1.35))
    strands('plant', paths, tones, m, sides=8, flat=0.12)


def rug(x, z, r, colours):
    for i, c in enumerate(colours):
        drum((x, 0.015 + i * 0.012, z), r * (1 - i / len(colours)), 0.03, c, 0.012, rough=0.95)


def balloon(at, r, colour):
    x, y, z = at
    build_at = spun([(-1.25, 0.05), (-1.12, 0.12), (-0.6, 0.66), (0, 0.98), (0.5, 0.86), (0.85, 0.5), (0.98, 0.12)], colour)
    o = build('balloon', build_at, (-1.1, -1.35, -1.1), (1.1, 1.1, 1.1), 0.06, 1500, studio.material('balloon', 0.14, skin=0.25))
    o.scale = (r, r, r)
    o.location = (x, -z, y)
    end = (x * 0.96, y - r * 1.25 - 1.7, z)
    strands('string', [(spline([(x, y - r * 1.25, z), (x + 0.08, y - r - 1.0, z), end], 8), np.full(8, 0.012))], ['#ffffff'], paint('#ffffff'), sides=5)


def gift(x, z, s, colour, ribbon):
    solid((x, s * 0.42, z), (s, s * 0.84, s), colour, 0.05)
    solid((x, s * 0.9, z), (s * 1.08, s * 0.2, s * 1.08), colour, 0.04)
    solid((x, s * 0.5, z), (s * 0.2, s * 1.03, s * 1.1), ribbon, 0.02)
    solid((x, s * 0.5, z), (s * 1.1, s * 1.03, s * 0.2), ribbon, 0.02)
    for a in (-1, 1):
        hoop((x + a * s * 0.17, s * 1.14, z), s * 0.15, s * 0.05, ribbon, rot=(90, 0, a * 25))


def lamp(x, y, colour, glow=2.2, r=0.55):
    drum((x, y + 2, WALL + 1.6), 0.02, 4, '#6b5646')
    drum((x, y, WALL + 1.6), r, r * 0.75, colour, 0.04, top=r * 0.4)
    ball((x, y - r * 0.32, WALL + 1.6), r * 0.32, '#ffe9b0', glow=glow)


def blocks(x, z, s=0.5):
    for (dx, dy, dz, c, a) in ((0, 0, 0, '#ff7a6b', 8), (s * 1.12, 0, 0.1, '#59b7e8', -10), (s * 0.55, s, 0.03, '#ffc94a', 14)):
        solid((x + dx, s / 2 + dy, z + dz), (s * 0.96,) * 3, c, 0.06, (0, a, 0))
        flat_shape(star_points(s * 0.27), (x + dx + np.sin(np.radians(a)) * s * 0.49, s / 2 + dy, z + dz + np.cos(np.radians(a)) * s * 0.49), 0.03, '#fffaf0', (0, a, 0), 0.008)


# ---- The rooms -----------------------------------------------------------------


def nursery():
    shell('#ffe6bd', '#a9dcc6')
    window(-3.9, 3.35, 2.1, 2.1, curtain='#ff9aa9')
    shelf(3.9, 2.55, 3.0)
    books(2.6, 2.6, 7, 1)
    ball((4.35, 2.86, WALL + 0.45), 0.26, '#ff7a6b')
    drum((4.95, 2.8, WALL + 0.45), 0.2, 0.4, '#b28cf0', top=0.24)
    shelf(3.9, 3.95, 2.4)
    solid((3.4, 4.22, WALL + 0.45), (0.42, 0.42, 0.42), '#59b7e8', 0.06, (0, 18, 0))
    ball((4.1, 4.2, WALL + 0.45), 0.2, '#ffc94a')
    books(4.4, 4.0, 4, 5)
    picture(-0.95, 3.9, 0.95, '#ffb52e', '#fff7ea')
    picture(0.55, 3.5, 0.95, '#ff7f9c', '#eaf6ff', shape='heart')
    bunting(5.35, 0.55, ('#ff7a6b', '#ffc94a', '#59b7e8', '#7ccb6b', '#b28cf0'))
    rug(0, 0.5, 4.2, ('#fff3df', '#8fc8ee', '#fff3df', '#ffd873'))
    blocks(-5.2, -2.6, 0.62)
    # A little play tent
    bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=1.35, radius2=0.1, depth=2.9)
    _add(bpy.context.object, (5.0, 1.45, -2.7), '#ff9a76', (0, 30, 0), 0.03, rough=0.95)
    flat_shape([(-0.42, 0), (0, 1.75), (0.42, 0)], (4.93, 0.03, -1.5), 0.05, '#7c4a38', (-21, -2, 0))
    for a in range(6):
        t = a * np.pi / 3
        drum((5.0 + np.cos(t) * 0.1, 3.05, -2.7 + np.sin(t) * 0.1), 0.035, 0.6, '#c98c52', rot=(np.sin(t) * 14, 0, -np.cos(t) * 14))
    plant(-6.9, -3, 1.3)
    lighting()
    eye()


def kitchen():
    shell('#ffe9c4', None, skirting=False, floor=('#e6b886', '#dca873', '#eec69a'))
    for i, x in enumerate(np.arange(-7.5, 7.6, 0.42)):
        for j, y in enumerate(np.arange(2.0, 3.2, 0.42)):
            solid((x, y, WALL + 0.03), (0.4, 0.4, 0.07), ('#bfe8e0', '#d6f2ec', '#a9ddd3')[(i * 7 + j * 5) % 3], 0.025, rough=0.18)
    for i, x in enumerate(np.arange(-6.9, 7, 1.38)):
        if 3.4 < x < 5.2:
            continue
        solid((x, 0.85, WALL + 0.6), (1.34, 1.55, 1.1), '#5fbcae', 0.04)
        solid((x, 0.85, WALL + 1.17), (1.12, 1.28, 0.06), '#79cdc0', 0.03)
        ball((x + 0.4, 1.2, WALL + 1.26), 0.065, '#ffd873', metal=0.3)
    solid((0, 1.72, WALL + 0.64), (15, 0.16, 1.3), '#fff6e8', 0.05, rough=0.25)
    solid((4.3, 1.6, WALL + 0.72), (1.5, 3.2, 1.3), '#ff9b8a', 0.18, rough=0.25)  # fridge
    solid((4.3, 2.35, WALL + 1.38), (1.5, 0.03, 0.03), '#d9705f', 0.0)
    for y in (2.0, 2.75):
        drum((3.78, y, WALL + 1.42), 0.035, 0.42, '#fff6e8')
    window(0, 4.25, 2.3, 1.5, curtain='#ffd873')
    for s in (-1, 1):
        shelf(s * 3.4, 4.0, 2.2, '#e0a56a')
    for i, c in enumerate(('#ff7a6b', '#ffc94a', '#7ccb6b', '#59b7e8')):
        drum((-4.15 + i * 0.5, 4.27, WALL + 0.42), 0.18, 0.42, c, 0.05)
        drum((-4.15 + i * 0.5, 4.51, WALL + 0.42), 0.19, 0.08, '#fff6e8', 0.03)
    for i in range(4):
        drum((2.7 + i * 0.12, 4.36, WALL + 0.35), 0.3, 0.05, ('#fff6e8', '#bfe8e0')[i % 2], 0.02, rot=(0, 0, 90))
    ball((3.7, 4.2, WALL + 0.42), (0.3, 0.17, 0.3), '#ffb9a6')
    drum((-2.4, 2.05, WALL + 0.65), 0.42, 0.5, '#ff7a6b', 0.06, coat=0.5)
    hoop((-2.4, 2.27, WALL + 0.65), 0.43, 0.035, '#e0594a', rot=(0, 0, 0))
    ball((-2.4, 2.4, WALL + 0.65), 0.07, '#fff6e8')
    ball((1.7, 1.95, WALL + 0.7), (0.5, 0.2, 0.42), '#e0a56a')
    for dx, dz, c in ((-0.2, 0.05, '#ff5b4d'), (0.1, 0.12, '#ffb52e'), (0.25, -0.08, '#7ccb6b'), (0.0, -0.15, '#ff5b4d')):
        ball((1.7 + dx, 2.18, WALL + 0.7 + dz), 0.17, c, rough=0.25)
    plant(-5.0, WALL + 0.65, 0.65, '#fff6e8', 1.8)
    lamp(-1.9, 4.75, '#ff9b6a')
    lamp(1.9, 4.75, '#ff9b6a')
    lighting()
    eye()


def salon():
    shell('#ffc9d8', '#ffe3ea', floor=('#f3d3b4', '#eac29d', '#f8dfc6'))
    drum((0, 3.45, WALL + 0.12), 1.75, 0.16, '#ffd98a', 0.05, rot=(90, 0, 0), metal=0.4, rough=0.3)
    drum((0, 3.45, WALL + 0.18), 1.58, 0.14, '#e9f4fb', 0.02, rot=(90, 0, 0), rough=0.12)
    for a in np.linspace(0, 2 * np.pi, 16, endpoint=False):
        ball((np.sin(a) * 1.95, 3.45 + np.cos(a) * 1.95, WALL + 0.25), 0.115, '#fff0c4', glow=4)
    solid((0, 1.35, WALL + 0.75), (5.4, 0.16, 1.4), '#fffaf4', 0.06, rough=0.25)
    for s in (-1, 1):
        solid((s * 2.05, 0.66, WALL + 0.7), (1.2, 1.3, 1.2), '#ffa8bf', 0.05)
        for y in (0.4, 0.92):
            solid((s * 2.05, y, WALL + 1.33), (1.02, 0.44, 0.06), '#ffbccd', 0.03)
            ball((s * 2.05, y, WALL + 1.42), 0.06, '#ffd98a')
    rng = np.random.default_rng(2)
    for i, x in enumerate((-2.3, -1.95, -1.6, 1.35, 1.7, 2.35)):
        h = rng.uniform(0.3, 0.6)
        drum((x, 1.43 + h / 2, WALL + 0.8), 0.13, h, ('#ff7fa5', '#b28cf0', '#7fd0e8', '#ffc94a')[i % 4], 0.05, rough=0.2)
        drum((x, 1.47 + h, WALL + 0.8), 0.075, 0.14, '#fffaf4', 0.02)
    plant(3.0, WALL + 0.7, 0.5, '#fffaf4', 1.43, 9, '#ff7fa5')
    for s in (-1, 1):
        for i in range(9):
            drum((s * (7.4 - i * 0.24), 3.0, WALL + 0.4 + 0.08 * (i % 2)), 0.17, 6.2, '#ff8fb0', 0.05, rough=0.9)
        picture(s * 3.35, 3.9, 0.8, '#ff7fa5' if s < 0 else '#b28cf0', shape='heart' if s < 0 else 'star', frame='#ffd98a')
    drum((-3.7, 0.42, -1.9), 0.75, 0.84, '#b99af2', 0.2, rough=0.9)
    rug(0, 0.6, 3.8, ('#ffe3ea', '#ff9fb9', '#ffe3ea'))
    lighting(key='#fff0e8')
    eye()


def bath():
    shell('#d8f1f8', None, skirting=False, floor=None)
    for i, x in enumerate(np.arange(-8.2, 8.3, 0.62)):
        for j, y in enumerate(np.arange(0.3, 2.6, 0.62)):
            solid((x, y, WALL + 0.03), (0.6, 0.6, 0.08), ('#7fcfe2', '#94d9e8', '#a9e2ee')[(i * 5 + j * 3) % 3], 0.03, rough=0.15)
    solid((0, 2.52, WALL + 0.07), (20, 0.14, 0.16), '#ffffff', 0.05)
    for i, x in enumerate(np.arange(-9, 9.1, 0.95)):
        for j, z in enumerate(np.arange(WALL + 0.4, 9, 0.95)):
            solid((x, -0.1, z), (0.93, 0.2, 0.93), '#ffffff' if (i + j) % 2 else '#bfe6f0', 0.02, rough=0.2)
    tub = carve(0.08, melt(0.1, block((0, 0.85, 0), (4.2, 1.3, 1.7), '#ffffff', 0.5), ring((0, 1.45, 0), 0.01, 0.01, '#ffffff')), block((0, 1.35, 0), (3.6, 1.5, 1.15), r=0.4))
    o = build('tub', tub, (-2.3, 0.1, -1.1), (2.3, 1.7, 1.1), 0.05, 6000, studio.material('tub', 0.12, coat=0.5))
    o.location = (-3.7, 2.7, 0)
    rng = np.random.default_rng(1)
    for i in range(60):
        ball((-3.7 + rng.uniform(-1.6, 1.6), 1.42 + rng.uniform(0, 0.28), -2.7 + rng.uniform(-0.45, 0.45)), rng.uniform(0.14, 0.3), '#ffffff', rough=0.35)
    ball((-2.9, 1.92, -2.4), (0.3, 0.24, 0.28), '#ffcf2e', rough=0.3)
    ball((-2.8, 2.2, -2.35), 0.2, '#ffcf2e', rough=0.3)
    ball((-2.66, 2.17, -2.19), (0.1, 0.04, 0.08), '#ff8420')
    window(-3.9, 4.0, 1.9, 1.7, curtain='#fff2a8')
    drum((2.6, 4.0, WALL + 0.12), 1.0, 0.14, '#ffc94a', 0.05, rot=(90, 0, 0))
    drum((2.6, 4.0, WALL + 0.17), 0.86, 0.14, '#eefaff', 0.02, rot=(90, 0, 0), rough=0.1)
    solid((2.6, 1.62, WALL + 0.7), (2.5, 0.26, 1.2), '#ffffff', 0.12, rough=0.15)
    solid((2.6, 0.75, WALL + 0.62), (2.2, 1.5, 0.95), '#ffb08f', 0.06)
    drum((2.6, 1.95, WALL + 0.35), 0.05, 0.5, '#dfe8ee', metal=0.8, rough=0.2)
    for x, c in ((1.8, '#ff7fa5'), (3.4, '#7ccb6b')):
        drum((x, 1.98, WALL + 0.7), 0.16, 0.5, c, 0.06, rough=0.25)
    drum((5.35, 3.0, WALL + 0.3), 0.04, 1.6, '#dfe8ee', rot=(0, 0, 90), metal=0.8, rough=0.2)
    solid((5.35, 2.35, WALL + 0.32), (1.15, 1.4, 0.13), '#ff9fb5', 0.06, rough=0.95)
    solid((5.35, 1.95, WALL + 0.36), (1.17, 0.16, 0.14), '#ffffff', 0.05, rough=0.95)
    plant(4.6, -2.8, 1.1, '#ffffff')
    rug(0, 0.9, 2.8, ('#ffffff', '#ffb9c9', '#ffffff'))
    lighting(key='#fffaf0')
    eye()


def party():
    shell('#9c86e0', '#ffd0dd', floor=('#e6b886', '#dca873', '#eec69a'))
    bunting(5.4, 0.7, ('#ff7a8f', '#ffd24a', '#5cc4f0', '#8be08a', '#ffffff'))
    rng = np.random.default_rng(4)
    for x in np.arange(-7, 7.1, 0.7):
        y = 4.75 - 0.45 * np.cos(x * 1.3)
        ball((x, y, WALL + 0.25), 0.085, ('#ffe9a8', '#ffc9d6', '#c9efff')[int(rng.integers(3))], glow=5)
    colours = ('#ff5f7f', '#ffc72e', '#49b8f0', '#6fd070', '#ff8fd0', '#ffffff')
    for s in (-1, 1):
        for i, (dx, y, dz, r) in enumerate(((0, 3.2, 0, 0.62), (0.95, 3.75, -0.4, 0.55), (-0.85, 3.9, -0.3, 0.58), (0.25, 4.6, -0.5, 0.55), (0.8, 2.6, 0.3, 0.45))):
            balloon((s * (4.7 + dx), y, -2.6 + dz), r, colours[(i + (s > 0) * 2) % 6])
    gift(-4.4, -2.5, 1.0, '#ff7a8f', '#ffd24a')
    gift(-5.6, -2.9, 1.3, '#5cc4f0', '#ffffff')
    gift(4.5, -2.6, 1.15, '#ffd24a', '#ff5f7f')
    gift(5.7, -2.7, 0.8, '#8be08a', '#9c86e0')
    for i in range(170):
        solid((rng.uniform(-7, 7), 0.02, rng.uniform(-3.4, 6)), (0.11, 0.015, 0.07), colours[i % 6], 0.004, (0, rng.uniform(0, 180), 0))
    rug(0, 0.8, 4.0, ('#fff3df', '#ff9fb9', '#fff3df'))
    lighting(key='#ffe6c8')
    eye()


def _sleepy(night):
    wall = '#ffdcae' if not night else '#ffdcae'
    shell(wall, '#ffeeda', floor=('#c98f5c', '#bb7f4c', '#d8a06c'))
    for i, x in enumerate(np.arange(-7.8, 7.9, 1.05)):
        for j, y in enumerate(np.arange(2.2, 5.9, 0.95)):
            at = (x + (j % 2) * 0.52, y, WALL + 0.02)
            flat_shape(star_points(0.13), at, 0.03, '#fff6e6' if not night else '#ffe9a0', (0, 0, (i * 37 + j * 53) % 60), 0.0, glow=0.9 if night else 0.0)
    for s in (-1, 1):
        shelf(s * 4.55, 2.75, 2.2)
    books(-5.4, 2.8, 7, 3)
    ball((-4.1, 3.05, WALL + 0.45), 0.23, '#ff9aa9')
    solid((3.95, 3.02, WALL + 0.45), (0.42, 0.42, 0.42), '#7fb0e3', 0.06, (0, 15, 0))
    drum((4.6, 3.0, WALL + 0.45), 0.2, 0.4, '#ffc94a', 0.08)
    ball((5.15, 3.03, WALL + 0.45), 0.22, '#7ccb6b')
    picture(4.5, 4.2, 0.95, '#ff7f9c', shape='heart')
    picture(-4.6, 4.2, 0.95, '#ffb52e')
    blocks(5.0, -2.9, 0.5)
    plant(-5.4, -3.0, 1.15)
    rug(0, 1.0, 4.4, ('#fff3df', '#b9a2ee', '#fff3df'))
    if night:
        studio.sky((0.16, 0.2, 0.52), 0.42)
        studio.area((-7, 7, 5), (0, 1.5, -2), 4, 170, (0.45, 0.55, 1.0))
        studio.area((3.4, 2.6, -2.4), (3.4, 2.6, -4), 0.5, 26, (1, 0.62, 0.28))
    else:
        lighting()
    eye()


def bedroom():
    _sleepy(False)


def night():
    _sleepy(True)
