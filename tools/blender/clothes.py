"""Bodies and clothes. Feet stand on y = 0.

The shirt and both arms are one smooth piece. Every point remembers how much it
belongs to an arm, so the game can bend the arms without a seam at the shoulder.
Every colour is its own mesh, which keeps the edges between them clean.
"""
import numpy as np
from clay import *

ARM_OUT = 1.25  # radians away from the body while modelling, see person.js


def shoulder(s, side):
    return np.float32([side * 0.35 * s.get('width', 1.0), s['height'] - 0.21, 0.0])


def _arm_space(s, side):
    """Points as the arm sees them: shoulder at 0, hand along -y."""
    at, rot = shoulder(s, side), turn(z=side * np.degrees(ARM_OUT))
    return lambda p: (p - at) @ rot


def _in_arm(s, side, shape):
    to = _arm_space(s, side)
    return lambda p: shape(to(p))


def _above(y, k, shape):
    """Cut off below y, with a rounded edge."""
    return keep(k, shape, lambda p: (y - p[:, 1], np.zeros((len(p), 3), np.float32)))


def _folds(low, high, count, depth):
    def f(p):
        a = np.arctan2(p[:, 0], p[:, 2])
        return depth * smoothstep(high, low, p[:, 1]) * np.sin(a * count + 1.2 * np.sin(a * 2))

    return f


def _bones(o, s, torso=None, arms=None):
    """Store the share of the right and the left arm in the texture coordinates."""
    n = len(o.data.vertices)
    p = np.empty(n * 3, np.float32)
    o.data.vertices.foreach_get('co', p)
    p = p.reshape(-1, 3)
    p = np.stack([p[:, 0], p[:, 2], -p[:, 1]], 1)
    share = []
    for side in (1, -1):
        along = -_arm_space(s, side)(p)[:, 1]
        if torso is None:
            w = (np.sign(p[:, 0]) == side).astype(np.float32)  # bare arms never bend
        else:
            nearer = torso(p)[0] - arms[side](p)[0]
            w = smoothstep(-0.03, 0.06, nearer) * smoothstep(-0.02, 0.15, along)
        share.append(w)
    edges = np.empty(len(o.data.edges) * 2, np.int32)
    o.data.edges.foreach_get('vertices', edges)
    edges = edges.reshape(-1, 2)
    count = np.bincount(edges.ravel(), minlength=n) + 1
    for i, w in enumerate(share):  # even out, so the cloth bends in a soft curve
        for _ in range(3 if torso else 0):
            w = (w + np.bincount(edges[:, 0], w[edges[:, 1]], n) + np.bincount(edges[:, 1], w[edges[:, 0]], n)) / count
        share[i] = w
    # Arms move out of the shadow, see ship.shade.
    o.data.attributes.new('free', 'FLOAT', 'POINT').data.foreach_set('value', np.clip(share[0] + share[1], 0, 1).astype(np.float32))
    loops = np.empty(len(o.data.loops), np.int32)
    o.data.loops.foreach_get('vertex_index', loops)
    uv = o.data.uv_layers.new(name='arms')
    # glTF turns v upside down.
    uv.data.foreach_set('uv', np.stack([share[0][loops], 1 - share[1][loops]], 1).astype(np.float32).ravel())
    return o


def body(s, material):
    h, w, k = s['height'], s.get('width', 1.0), s.get('arm', 1.0)
    skin, shirt, dress = s['skin'], s['shirt'], s.get('dress')
    long = s.get('long_sleeves')
    out = []

    # Shoes and soles
    shoes, soles = [], []
    for x in (1, -1):
        shoes.append(melt(0.09, egg((x * 0.235, 0.15, 0.09), (0.17, 0.125, 0.24), s.get('shoes', '#ffffff')), egg((x * 0.235, 0.22, -0.02), (0.145, 0.12, 0.15), s.get('shoes', '#ffffff'))))
        soles.append(keep(0.03, egg((x * 0.235, 0.05, 0.085), (0.192, 0.1, 0.262), s.get('sole', '#f7f3ea')), block((x * 0.235, 0.05, 0.1), (0.6, 0.1, 0.8), r=0.03)))
    out.append(build('shoes', melt(0.01, *shoes), (-0.5, -0.02, -0.3), (0.5, 0.4, 0.45), 0.014, 2200, material))
    out.append(build('soles', melt(0.01, *soles), (-0.5, -0.02, -0.3), (0.5, 0.2, 0.45), 0.014, 1400, material))

    # Legs: one soft shape that widens towards the hips
    legs = [limb((x * 0.23, 0.32, -0.01), (x * 0.19 * w, 0.8, 0), 0.135 if dress else 0.158, (0.16 if dress else 0.2) * w, s['trousers']) for x in (1, -1)]
    legs = _above(0.24, 0.05, melt(0.05, *legs))
    out.append(build('legs', legs, (-0.6, 0.1, -0.4), (0.6, 1.05, 0.4), 0.018, 2200, material))

    # The shirt or dress, with sloping shoulders
    if dress:
        profile = [(0.1, 0.63 * w), (0.38, 0.62 * w), (0.55, 0.585 * w), (0.85, 0.47 * w), (h - 0.2, 0.36 * w), (h - 0.06, 0.26), (h + 0.05, 0.16), (h + 0.1, 0.1)]
        torso = bend(spun(profile, shirt, squash=0.86), _folds(0.36, 0.95, 8, 0.022))
        torso = _above(0.38, 0.05, torso)
        hem = 0.38
    else:
        profile = [(0.4, 0.5 * w), (0.64, 0.52 * w), (0.8, 0.53 * w), (1.05, 0.49 * w), (h - 0.24, 0.39 * w), (h - 0.08, 0.27 * w), (h + 0.04, 0.17), (h + 0.1, 0.1)]
        torso = spun(profile, shirt, squash=0.82)
        if s.get('belly'):
            torso = melt(0.25, torso, egg((0, 0.95, 0.12), (0.45 * w, 0.36, 0.4 + s['belly']), shirt))
        torso = _above(0.62, 0.09, torso)
        hem = 0.62
    end = -0.39 if long else -0.31
    sleeve = limb((0, 0.04, 0), (0, end - 0.1, 0.0), 0.165 * k, (0.115 if long else 0.135) * k, shirt)
    if dress:  # opens a little, like a flower
        sleeve = bend(sleeve, lambda p: 0.022 * smoothstep(-0.08, end, p[:, 1]))
    cut = lambda p: (end - p[:, 1], np.zeros((len(p), 3), np.float32))
    sleeve = keep(0.03, sleeve, cut)
    inside = limb((0, end - 0.2, 0), (0, end + 0.03, 0), 0.108 * k, 0.096 * k)
    sleeves = {side: _in_arm(s, side, sleeve) for side in (1, -1)}
    top = melt(0.13, torso, sleeves[1], sleeves[-1])
    top = carve(0.02, top, *[_in_arm(s, side, inside) for side in (1, -1)])
    if not dress:  # hollow under the hem, so the legs go in
        top = carve(0.05, top, egg((0, hem - 0.05, 0), (0.44 * w, 0.12, 0.36 * w)))
    o = build('body', top, (-1.1, hem - 0.15, -0.8), (1.1, h + 0.2, 0.9), 0.0145, 11000, material)
    out.append(_bones(o, s, torso, sleeves))

    # Neck, arms and tiny round hands
    arm = melt(0.05, limb((0, -0.2, 0), (0, -0.46, 0.005), 0.092 * k, 0.078 * k, skin), egg((0, -0.52, 0.01), 0.096 * k, skin))
    bare = melt(0.005, *[_in_arm(s, side, arm) for side in (1, -1)])
    out.append(_bones(build('hands', bare, (-1.2, h - 0.85, -0.3), (1.2, h, 0.3), 0.0125, 2600, material), s))
    out.append(build('neck', limb((0, h - 0.05, -0.02), (0, h + 0.2, -0.02), 0.17, 0.17, skin), (-0.3, h - 0.3, -0.3), (0.3, h + 0.4, 0.3), 0.025, 500, material))

    if s.get('buttons'):
        dots = []
        for i in range(3):
            y = h - 0.32 - i * 0.19
            z = np.linspace(0.2, 0.9, 200, dtype=np.float32)
            line = np.stack([z * 0, z * 0 + y, z], 1)
            dots.append(egg((0, y, z[np.abs(top(line)[0]).argmin()]), (0.04, 0.04, 0.025), s['buttons']))
        out.append(build('buttons', melt(0.005, *dots), (-0.1, 0.5, 0.1), (0.1, h, 0.9), 0.008, 900, material))
    if s.get('star'):
        out.append(build('star', _star(top, (0.0, h - 0.5), 0.17, s['star']), (-0.25, h - 0.75, 0.2), (0.25, h - 0.25, 0.9), 0.007, 1600, material))
    return out


def _star(shape, at, r, colour):
    """A padded star sewn on the front."""

    def outline(p):
        x, y = np.abs(p[:, 0] - at[0]), p[:, 1] - at[1]
        d = np.full(len(p), -9.0, np.float32)
        a = np.abs(((np.arctan2(p[:, 0] - at[0], y) + np.pi / 5) % (2 * np.pi / 5)) - np.pi / 5)
        n = np.hypot(x, y)
        # Straight side from an outer point to an inner corner.
        px, py = n * np.sin(a), n * np.cos(a)
        ix, iy = r * 0.52 * np.sin(np.pi / 5), r * 0.52 * np.cos(np.pi / 5)
        nx, ny = r - iy, ix
        k = np.hypot(nx, ny)
        d = (px * nx + (py - r) * ny) / k
        return d.astype(np.float32), np.zeros((len(p), 3), np.float32)

    puffed = lambda p: (shape(p)[0] - 0.028, np.broadcast_to(rgb(colour), (len(p), 3)))
    return keep(0.03, puffed, lambda p: (np.maximum(outline(p)[0], 0.1 - p[:, 2]) - 0.012, outline(p)[1]))
