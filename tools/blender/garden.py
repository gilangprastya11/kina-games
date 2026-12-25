"""Grass, leaves, flowers, trees and clouds for the painted worlds.

These scripts use game axes in their numbers (x right, y up, z towards you).
"""
import bpy
import numpy as np

import studio
from clay import *


def fast_mesh(name, verts, quads, colours=None, material=None, smooth=True):
    """Build big meshes quickly."""
    me = bpy.data.meshes.new(name)
    v, q = to_blender(np.asarray(verts, np.float32)), np.asarray(quads, np.int32)
    me.vertices.add(len(v))
    me.vertices.foreach_set('co', v.ravel())
    me.loops.add(q.size)
    me.loops.foreach_set('vertex_index', q.ravel())
    me.polygons.add(len(q))
    me.polygons.foreach_set('loop_start', np.arange(len(q), dtype=np.int32) * q.shape[1])
    me.update(calc_edges=True)
    if colours is not None:
        layer = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
        c = np.concatenate([colours, np.ones((len(colours), 1))], 1).astype(np.float32)
        layer.data.foreach_set('color', c.ravel())
    if smooth:
        me.shade_smooth()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    if material:
        me.materials.append(material)
    return o


def leafy(name, rough=0.55, through=0.35):
    """Lets light shine through, like real leaves."""
    m = studio.material(name, rough)
    n, l = m.node_tree.nodes, m.node_tree.links
    b = n['Principled BSDF']
    t = n.new('ShaderNodeBsdfTranslucent')
    mix = n.new('ShaderNodeMixShader')
    mix.inputs[0].default_value = through
    colour = next(x for x in n if x.type == 'VERTEX_COLOR')
    l.new(colour.outputs['Color'], t.inputs['Color'])
    l.new(b.outputs[0], mix.inputs[1])
    l.new(t.outputs[0], mix.inputs[2])
    l.new(mix.outputs[0], next(x for x in n if x.type == 'OUTPUT_MATERIAL').inputs['Surface'])
    return m


def blades(name, roots, height, width, dark, light, material, seed=0, lean=0.5, parts=4):
    """One curved, tapered blade for every root (N x 3)."""
    rng = np.random.default_rng(seed)
    n = len(roots)
    a = rng.random(n) * 2 * np.pi
    h = height * rng.uniform(0.55, 1.25, n) if np.isscalar(height) else height * rng.uniform(0.55, 1.25, n)
    w = width * rng.uniform(0.7, 1.3, n)
    way = np.stack([np.cos(a), np.zeros(n), np.sin(a)], 1)
    side = np.stack([-np.sin(a), np.zeros(n), np.cos(a)], 1)
    bend = rng.uniform(0.1, 1, n) * lean
    rows, shade = [], []
    tone = rng.random(n)[:, None]
    base = rgb(dark) * (1 - tone * 0.5) + rgb(light) * tone * 0.5
    tip = rgb(dark) * 0.3 + rgb(light) * (0.7 + 0.35 * tone)
    for k in np.linspace(0, 1, parts):
        mid = roots + way * (bend * h * k * k)[:, None] + np.float32([0, 1, 0]) * (h * (k - 0.25 * bend * k * k))[:, None]
        half = side * (w * (1 - k) ** 0.6 * 0.5 + w * 0.03)[:, None]
        rows += [mid - half, mid + half]
        c = base * (1 - k) + tip * k
        shade += [c, c]
    v = np.stack(rows, 1).reshape(-1, 3)
    c = np.stack(shade, 1).reshape(-1, 3)
    i = np.arange(n)[:, None] * parts * 2
    q = np.concatenate([i + np.array([[2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2]]) for k in range(parts - 1)])
    return fast_mesh(name, v, q, c, material)


def noise(x, z, seed=0.0):
    """Gentle rolling numbers between about -1 and 1."""
    return (
        np.sin(x * 0.31 + 1.7 * np.sin(z * 0.17 + seed) + seed)
        + 0.6 * np.sin(z * 0.43 + 1.3 * np.sin(x * 0.23) + seed * 2)
        + 0.35 * np.sin(x * 0.9 + z * 0.7 + seed * 3)
    ) / 1.95


def land(height, x=(-60, 60), z=(-90, 14), step=0.4, dark='#3f8a2a', light='#7cc043', material=None):
    xs, zs = np.arange(x[0], x[1], step), np.arange(z[0], z[1], step)
    X, Z = np.meshgrid(xs, zs, indexing='ij')
    v = np.stack([X, height(X, Z), Z], -1).reshape(-1, 3)
    i, j = np.meshgrid(np.arange(len(xs) - 1), np.arange(len(zs) - 1), indexing='ij')
    a = (i * len(zs) + j).ravel()
    q = np.stack([a, a + 1, a + 1 + len(zs), a + len(zs)], 1)
    k = (0.5 + 0.5 * noise(X * 1.7, Z * 1.7, 4)).reshape(-1, 1)
    return fast_mesh('land', v, q, rgb(dark) * (1 - k) + rgb(light) * k, material)


def tree(at, s, material, bark, seed=0, dark='#2c7a2c', light='#8fd04a', leaves=9000):
    """Round tree: a trunk with branches and thousands of leaves."""
    rng = np.random.default_rng(seed)
    at = np.float32(at)
    blobs = [((0, 3.1, 0), 1.25), ((-0.95, 2.5, 0.2), 0.85), ((0.95, 2.6, 0.1), 0.9), ((0.1, 2.5, 0.8), 0.85), ((0.3, 3.9, -0.1), 0.8), ((-0.4, 2.6, -0.8), 0.8)]
    blobs = [(np.float32(c) + rng.normal(0, 0.12, 3), r * rng.uniform(0.9, 1.1)) for c, r in blobs]
    trunk = melt(0.25, limb((0, -0.3, 0), (0.05, 2.4, 0), 0.32, 0.2, '#7a4f33'), limb((0, 1.3, 0), (-0.8, 2.4, 0.2), 0.15, 0.09, '#8a5a3a'), limb((0, 1.5, 0), (0.8, 2.5, 0.1), 0.14, 0.08, '#8a5a3a'), *[limb((0, 0.05, 0), (np.cos(a) * 0.6, -0.25, np.sin(a) * 0.6), 0.16, 0.08, '#6b442c') for a in (0.3, 2, 4)])
    trunk = bend(trunk, lambda p: 0.018 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 9 + p[:, 1] * 3))
    t = build('trunk', trunk, (-1.2, -0.4, -1), (1.2, 2.8, 1), 0.05, 3000, bark)
    t.scale = (s, s, s)
    t.location = to_blender(at[None])[0]
    inner = build('crown', melt(0.3, *[egg(c, r * 0.86, dark) for c, r in blobs]), (-2.4, 1, -2.2), (2.4, 5, 2.2), 0.12, 2500, material)
    inner.scale, inner.location = t.scale, t.location
    # Leaves sit on the outside of the crown and face outwards.
    pts, nor, tone = [], [], []
    for c, r in blobs:
        n = int(leaves * r * r / sum(b[1] ** 2 for b in blobs))
        d = rng.normal(0, 1, (n, 3))
        d /= np.linalg.norm(d, axis=1, keepdims=True)
        p = c + d * r * rng.uniform(0.86, 1.08, n)[:, None]
        ok = np.all([np.linalg.norm(p - c2, axis=1) > r2 * 0.88 for c2, r2 in blobs], axis=0)
        pts.append(p[ok])
        nor.append(d[ok])
        tone.append((0.5 + 0.5 * d[ok][:, 1]) * rng.uniform(0.55, 1.15, ok.sum()))
    p, d, k = np.concatenate(pts), np.concatenate(nor), np.concatenate(tone)[:, None]
    n = len(p)
    d = d + rng.normal(0, 0.45, (n, 3))
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    u = np.cross(d, rng.normal(0, 1, (n, 3)))
    u /= np.linalg.norm(u, axis=1, keepdims=True)
    w = np.cross(d, u)
    L = rng.uniform(0.15, 0.24, n)[:, None]
    corners = [p - u * L, p + w * L * 0.55 + d * 0.03, p + u * L, p - w * L * 0.55 + d * 0.03]
    v = np.stack(corners, 1).reshape(-1, 3) * s + at
    colour = np.repeat(rgb(dark) * (1 - k) + rgb(light) * k, 4, 0)
    fast_mesh('leaves', v, np.arange(n * 4).reshape(-1, 4), colour, material)


def daisy(at, s, petal, middle, material, stem=0.5, seed=0, count=11):
    """A flower with separate curved petals."""
    rng = np.random.default_rng(seed)
    at = np.float32(at)
    top = at + np.float32([rng.normal(0, 0.05), stem, rng.normal(0, 0.03)]) * s
    paths, colours = [], []
    paths.append((spline([at, (at + top) / 2 + np.float32([0.03, 0, 0]) * s, top], 6), np.full(6, 0.018 * s)))
    colours.append('#5fa53a')
    lean = np.float32([rng.normal(0, 0.25), 0.55, 0.75])
    lean /= np.linalg.norm(lean)
    u = np.cross(lean, [0, 1, 0.01])
    u /= np.linalg.norm(u)
    w = np.cross(lean, u)
    for i in range(count):
        a = i / count * 2 * np.pi
        out = u * np.cos(a) + w * np.sin(a)
        path = spline([top, top + (out * 0.1 + lean * 0.03) * s, top + (out * 0.22 + lean * 0.015) * s], 7)
        paths.append((path, 0.052 * s * np.sin(np.linspace(0.35, 2.75, 7)), lean))
        colours.append(petal)
    strands('daisy', paths, colours, material, sides=6, flat=0.3)
    c = top + lean * 0.03 * s
    build('middle', egg(c, 0.07 * s, middle), c - 0.12 * s, c + 0.12 * s, 0.02 * s, 200, material)


def cloud(at, s, material, seed=0):
    rng = np.random.default_rng(seed)
    at = np.float32(at)
    puffs = [egg((x, 0.35 * np.cos(x * 0.8) + rng.normal(0, 0.12), rng.normal(0, 0.3)), rng.uniform(0.55, 0.95) * (1 - abs(x) * 0.22), '#ffffff') for x in np.linspace(-2, 2, 9)]
    puffs += [egg((x, 0.85, 0), rng.uniform(0.5, 0.75), '#ffffff') for x in (-0.7, 0.1, 0.8)]
    shape = melt(0.28, *puffs)
    shape = keep(0.3, shape, block((0, 1.6, 0), (9, 3.4, 6), r=0.2))
    shape = bend(shape, lambda p: 0.06 * np.sin(p[:, 0] * 5 + 2 * np.sin(p[:, 1] * 4)) * np.sin(p[:, 1] * 5 + p[:, 2] * 4))
    o = build('cloud', shape, (-3.2, -0.6, -1.5), (3.2, 2.2, 1.5), 0.06, 14000, material)
    o.scale = (s, s, s)
    o.location = to_blender(at[None])[0]


def sunshine(power=4.2, colour=(1, 0.93, 0.8), soft=6, at=(-6, 9, 7)):
    d = bpy.data.lights.new('sun', 'SUN')
    d.energy, d.color, d.angle = power, colour, np.radians(soft)
    o = bpy.data.objects.new('sun', d)
    bpy.context.collection.objects.link(o)
    studio.aim(o, at, (0, 0, 0))


def gradient_sky(top, bottom, strength=1.0, low=-0.02, high=0.45):
    """Sky that is pale near the ground and deeper above."""
    w = bpy.data.worlds.new('sky')
    w.use_nodes = True
    n, l = w.node_tree.nodes, w.node_tree.links
    co = n.new('ShaderNodeTexCoord')
    sep = n.new('ShaderNodeSeparateXYZ')
    ramp = n.new('ShaderNodeValToRGB')
    ramp.color_ramp.interpolation = 'EASE'
    e = ramp.color_ramp.elements
    e[0].position, e[1].position = max(0, low), high
    e[0].color, e[1].color = (*rgb(bottom), 1), (*rgb(top), 1)
    l.new(co.outputs['Generated'], sep.inputs[0])
    l.new(sep.outputs['Z'], ramp.inputs[0])
    l.new(ramp.outputs[0], n['Background'].inputs[0])
    n['Background'].inputs[1].default_value = strength
    bpy.context.scene.world = w


def backdrop_camera(pitch=0.6, eye=2.9, back=11.0, fov=40, focus=11.0, fstop=0.5):
    """All worlds share this camera, so the game knows where the horizon is."""
    look = (0, eye + np.tan(np.radians(pitch)) * 10, back - 10)
    return studio.camera((0, eye, back), look, fov, (focus, fstop))
