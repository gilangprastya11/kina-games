"""Chunky toy hair: puffy curls, a few thick locks, and soft smooth hijabs."""
import numpy as np
from clay import *


def on_head(d, lift=0.0):
    """Point on the scalp in direction d."""
    d = np.asarray(d, float)
    d = d / np.linalg.norm(d)
    r = 1 / np.sqrt((d[0] / 0.97) ** 2 + (d[1] / 1.04) ** 2 + (d[2] / 0.99) ** 2)
    return d * (r + lift)


def scalp(colour, line, thick=0.05, comb=lambda p: 0):
    """Base layer of hair, so no skin shows between the locks."""

    def f(p):
        r = np.linalg.norm(p, axis=1) + 1e-6
        d = p / r[:, None]
        edge = smoothstep(-0.1, 0.12, line(d))
        surface = 1 / np.sqrt((d[:, 0] / 0.97) ** 2 + (d[:, 1] / 1.05) ** 2 + (d[:, 2] / 1.0) ** 2)
        want = surface - 0.24 + edge * (0.24 + thick + comb(d))
        return (r - want) * 0.8, np.broadcast_to(rgb(colour), (len(p), 3))

    return f


def scalp_mesh(material, colour, line, thick, comb=lambda d: 0, faces=5000):
    """Only the part that carries hair; the rest would poke through the eyes."""

    def above(q):
        return line(q / np.linalg.norm(q, axis=1, keepdims=True)) > -0.1

    return build('hair_base', scalp(colour, line, thick, comb), (-1.3, -1.1, -1.3), (1.3, 1.35, 1.25), 0.022, faces, material, above)


def hairline(front, back, side):
    """Positive where hair grows. Heights are given as y on the unit ball."""

    def f(d):
        fz = smoothstep(-0.2, 0.6, d[:, 2])
        y = back + (front - back) * fz - side * smoothstep(0.5, 0.95, np.abs(d[:, 0])) * smoothstep(-0.35, 0.2, d[:, 2])
        return d[:, 1] - y

    return f


def lock(points, r, n=16, tip=0.12, root=0.55):
    """Thick in the middle, pointed at the end."""
    path = spline(points, n)
    t = np.linspace(0, 1, n)
    radius = r * (root + (1 - root) * np.sin(np.pi * np.minimum(t * 1.4, 1) * 0.5 + 0)) * (1 - (1 - tip) * smoothstep(0.55, 1, t))
    return path, radius


def curl(at, along, out, length, wide, r, turns, phase, n=14):
    """A springy ringlet that starts on the scalp and runs `along`."""
    along, out = np.asarray(along, float), np.asarray(out, float)
    along /= np.linalg.norm(along)
    side = np.cross(along, out)
    t = np.linspace(0, 1, n)
    a = phase + t * turns * 2 * np.pi
    w = wide * (0.35 + 0.65 * smoothstep(0, 0.35, t)) * (1 - 0.35 * t)
    path = (
        np.asarray(at)[None]
        + along[None] * (t * length)[:, None]
        + out[None] * (w * (1 + np.sin(a)) * 0.9 - 0.25 * t * t * length)[:, None]
        + side[None] * (w * np.cos(a))[:, None]
    )
    radius = r * (0.75 + 0.25 * np.sin(np.pi * t)) * (1 - 0.8 * smoothstep(0.7, 1, t))
    # A curl may rest on the skin but never dive into it.
    for i in range(3, n):
        floor = np.linalg.norm(on_head(path[i])) + radius[i] * 0.8 + 0.012
        reach = np.linalg.norm(path[i])
        if reach < floor:
            path[i] *= floor / reach
    return path, radius, out


def shade(rng, dark, light, spread=1.0):
    return rgb(dark) + (rgb(light) - rgb(dark)) * (rng.random() ** 1.6) * spread


def by_ear(d):
    """Leave the ears free."""
    return abs(d[0]) > 0.8 and -0.42 < d[1] < 0.2 and d[2] > -0.3


def cap(material, dark, light, line, thick, waves, faces=8000):
    """Smooth toy hair in one piece; `waves(d)` (0 to 1) shapes soft locks in it."""

    def f(p):
        r = np.linalg.norm(p, axis=1) + 1e-6
        d = p / r[:, None]
        k = waves(d)
        shell = r - 1 / np.sqrt((d[:, 0] / 0.97) ** 2 + (d[:, 1] / 1.05) ** 2 + (d[:, 2] / 0.98) ** 2) - thick - 0.05 * k
        # Rounded where it meets the skin.
        edge, soft = -line(d) * 0.62, 0.17
        h = np.clip(0.5 - 0.5 * (shell - edge) / soft, 0, 1)
        whole = shell * (1 - h) + edge * h + soft * h * (1 - h)
        return whole * 0.85, rgb(dark) * (1 - k[:, None]) + rgb(light) * k[:, None]

    outside = lambda q: np.linalg.norm(q, axis=1) > 0.8
    return build('hair_base', f, (-1.4, -1.1, -1.4), (1.4, 1.45, 1.35), 0.02, faces, material, outside)


def groove(x):
    """Rows of soft bumps, without sharp creases."""
    return np.sqrt(np.sin(x) ** 2 + 0.05) / 1.03


def puffs(material, name, balls, soft=0.09, faces=8000):
    """Round curls (place, size, colour) melted into one cloud."""
    shapes = [egg(at, r, colour) for at, r, colour in balls]
    return build(name, melt(soft, *shapes, paint=0.07), (-1.6, -1.25, -1.5), (1.6, 1.5, 1.35), 0.026, faces, material)


def kina(material):
    """A soft cloud of baby curls, with a few of them on the forehead."""
    rng = np.random.default_rng(5)
    dark, light = '#5b3a2b', '#7d523d'
    line = hairline(0.56, -0.55, 0.5)
    top, low = [], []
    for d in scatter(120, -0.6):
        if line(d[None])[0] < 0.08 or by_ear(d):
            continue
        ball = (on_head(d, 0.05 + 0.06 * rng.random()), rng.uniform(0.2, 0.25), shade(rng, dark, light))
        # What sits under the brim of a hat belongs to the top.
        (top if d[1] > 0.45 or (d[1] > 0.2 and d[2] > 0.35) else low).append(ball)
    for x, y, r in [(-0.5, 0.62, 0.15), (-0.27, 0.66, 0.16), (-0.04, 0.63, 0.15), (0.2, 0.67, 0.17), (0.45, 0.63, 0.15)]:
        top.append((on_head((x, y, np.sqrt(1 - x * x - y * y)), 0.05), r, shade(rng, dark, light)))
    for s in (1, -1):  # and fluffy at the sides
        for x, y, z, r in [(1.0, 0.38, 0.26, 0.2), (1.12, 0.2, 0.0, 0.2), (1.18, 0.05, -0.3, 0.23), (1.14, -0.25, -0.35, 0.22), (1.04, -0.5, -0.4, 0.2), (1.27, -0.08, -0.42, 0.17)]:
            low.append(((s * x, y, z), r, shade(rng, dark, light)))
    return [
        cap(material, dark, light, line, 0.07, lambda d: np.zeros(len(d))),
        puffs(material, 'hair_top', top, 0.07, 7000),
        puffs(material, 'hair_low', low, 0.07, 8000),
    ]


def bow(material, colour, at=(0.66, 0.9, 0.52)):
    """A soft ribbon bow for the hair. It hides under a hat."""
    at = np.float32(at)
    tilt = turn(x=-30, y=30, z=-32)
    loops = [egg(at + tilt @ np.float32([side * 0.2, 0.02, 0]), (0.2, 0.155, 0.085), colour, tilt @ turn(z=side * 14)) for side in (1, -1)]
    dents = [egg(at + tilt @ np.float32([side * 0.23, 0.02, 0.095]), (0.07, 0.05, 0.05), rot=tilt) for side in (1, -1)]
    shape = melt(0.02, carve(0.04, melt(0.03, *loops), *dents), egg(at, (0.075, 0.09, 0.105), colour, tilt))
    return build('hair_top_bow', shape, at - 0.55, at + 0.55, 0.014, 2200, material)


def flow(d, field, length, lift, wave=0.0, waves=1.5, phase=0.0, n=20, free=None):
    """Follow `field` over the head like combed hair. Below `free` it hangs loose."""
    p = on_head(d, lift)
    points, step = [], length / (n - 1)
    v = None
    for i in range(n):
        points.append(p)
        want = np.asarray(field(p), float)
        want /= np.linalg.norm(want) + 1e-9
        v = want if v is None else v * 0.45 + want * 0.55
        p = p + v / np.linalg.norm(v) * step
        near = on_head(p, lift)
        if np.linalg.norm(p) < np.linalg.norm(near) or (free is None or p[1] > free):
            p = near
    pts = np.array(points)
    if wave:
        t = np.gradient(pts, axis=0)
        side = np.cross(t, pts)
        side /= np.linalg.norm(side, axis=1, keepdims=True) + 1e-9
        k = np.linspace(0, 1, n)
        pts = pts + side * (np.sin(phase + k * waves * 2 * np.pi) * wave * smoothstep(0, 0.3, k))[:, None]
        out = pts / np.linalg.norm(pts, axis=1, keepdims=True)
        pts = pts + out * (np.cos(phase + k * waves * 2 * np.pi) * wave * 0.4 * k)[:, None]
    return pts


def taper(n, r, root=0.6, tip=0.08):
    t = np.linspace(0, 1, n)
    return r * (root + (1 - root) * smoothstep(0, 0.25, t)) * (1 - (1 - tip) * smoothstep(0.5, 1, t))


def scatter(count, low=-0.8):
    for i in range(count):
        y = 1 - (i + 0.5) / count * (1 - low)
        a = i * 2.399963
        f = np.sqrt(max(0, 1 - y * y))
        yield np.array([np.cos(a) * f, y, np.sin(a) * f])


def _locks(material, paths, colours, name='hair', sides=8):
    return strands(name, [(p, r, p[len(p) // 2]) for p, r in paths], colours, material, sides=sides, flat=0.7, grooves=0.0)


def ayah(material):
    """Wavy dark hair, swept back from the forehead, full at the neck."""
    rng = np.random.default_rng(3)
    dark, light = '#2b201d', '#4a3831'
    line = hairline(0.6, -0.62, 0.4)

    def waves(d):
        a = np.arctan2(d[:, 0], d[:, 1] + 0.35)
        return groove(a * 5 + 0.9 * np.sin(d[:, 2] * 4) + 0.5)

    curls = []
    for s in (1, -1):
        for k in range(8):  # two rows of big soft waves, from the ears to the neck
            a = np.radians(98 + 82 * k / 7)
            for y, r, out in ((0.1, 0.2, 1.06), (-0.22, 0.23, 1.12), (-0.55, 0.23, 1.13), (-0.8, 0.17, 1.12)):
                wide = np.sqrt(max(0.2, 1 - (y * 0.62) ** 2)) * out
                wobble = rng.normal(0, 0.03, 3)
                curls.append((np.array([s * np.sin(a) * wide, y, np.cos(a) * wide]) + wobble, r, shade(rng, dark, light)))
    return [cap(material, dark, light, line, 0.1, waves), puffs(material, 'hair_low', curls, 0.1)]


def locks(material, name, paths, colours, soft=0.06, faces=7000):
    """Fat round locks (points, radii) melted together."""
    sticks = []
    for (points, radii), colour in zip(paths, colours):
        path, radii = spline(points, 9), np.interp(np.linspace(0, 1, 9), np.linspace(0, 1, len(radii)), radii)
        sticks += [limb(path[k], path[k + 1], radii[k], radii[k + 1], colour) for k in range(8)]
    return build(name, melt(soft, *sticks, paint=0.05), (-1.9, -1.3, -1.5), (1.9, 1.7, 1.35), 0.026, faces, material)


def mirrored(points):
    return [(-x, y, z) for x, y, z in points]


def bob(material, dark='#4a2d22', light='#6f4736'):
    """Smooth hair to the chin that turns in at the ends, with a side fringe."""
    line = hairline(0.5, -0.75, 0.1)

    def waves(d):
        a = np.arctan2(d[:, 0] + 0.25, d[:, 2] + 0.2)
        return groove(a * 4) * smoothstep(1.0, 0.8, d[:, 1])

    paths, tones = [], []
    front = [(0.55, 0.72, 0.62), (0.93, 0.35, 0.45), (1.08, -0.15, 0.3), (1.02, -0.62, 0.3), (0.84, -0.84, 0.36)]
    for turned, y in ((0, 0), (32, 0.02), (64, 0), (96, -0.02), (128, 0)):
        a = np.radians(turned)
        side = [(x * np.cos(a * 0.9) - (z - 0.3) * np.sin(a) * 0.4, h + y, z - np.sin(a) * 1.15 * (0.55 + 0.45 * (h < 0.5))) for x, h, z in front]
        for path in (side, mirrored(side)):
            paths.append((path, (0.12, 0.17, 0.2, 0.2, 0.13)))
            tones.append(dark if turned % 64 else light)
    fringe = [
        [(-0.25, 0.98, 0.45), (0.15, 0.82, 0.68), (0.45, 0.6, 0.76), (0.72, 0.36, 0.7)],
        [(-0.25, 0.98, 0.45), (0.0, 0.8, 0.72), (0.2, 0.62, 0.84), (0.42, 0.45, 0.86)],
        [(-0.25, 0.98, 0.45), (-0.5, 0.75, 0.62), (-0.68, 0.5, 0.66), (-0.82, 0.25, 0.62)],
    ]
    for path in fringe:
        paths.append((path, (0.1, 0.15, 0.14, 0.05)))
        tones.append(light)
    return [cap(material, dark, light, line, 0.11, waves), locks(material, 'hair', paths, tones, 0.11, 9000)]


def pigtails(material, dark='#3a2524', light='#5d3e3a'):
    """Two bouncy tails with bright bands, and a round fringe."""
    line = hairline(0.5, -0.5, 0.25)

    def waves(d):
        a = np.arctan2(d[:, 1] - 0.3, np.abs(d[:, 2] + 0.2) + 0.1)
        return groove(a * 4) * smoothstep(0.04, 0.25, np.abs(d[:, 0])) * smoothstep(1.0, 0.8, np.abs(d[:, 0]))

    paths, tones = [], []
    for x, end in [(-0.55, 0.42), (-0.28, 0.44), (0.0, 0.42), (0.28, 0.44), (0.55, 0.42)]:
        z = np.sqrt(1 - x * x - 0.75 * end * end)
        paths.append(([(x * 0.35, 1.02, 0.35), (x * 0.8, 0.82, 0.66 - abs(x) * 0.2), (x, end, z)], (0.1, 0.17, 0.12)))
        tones.append(light if x in (-0.28, 0.28) else dark)
    tails = []
    for bend_, r in ((0.0, 0.15), (0.2, 0.13), (-0.16, 0.13)):
        side = [(1.05, 0.52, -0.12), (1.34, 0.6 + bend_ * 0.3, -0.1 + bend_ * 0.4), (1.5 + bend_ * 0.3, 0.25, -0.05 + bend_), (1.46 + bend_ * 0.4, -0.12, bend_ * 0.6), (1.36, -0.32, 0.02)]
        for path in (side, mirrored(side)):
            tails.append((path, (0.08, r, r * 1.25, r, 0.05)))
    bands = [ring((s * 1.09, 0.53, -0.12), 0.1, 0.05, '#ffb02e', turn(y=90)) for s in (1, -1)]
    return [
        cap(material, dark, light, line, 0.09, waves),
        locks(material, 'hair', paths + tails, tones + [dark, dark, light, light, light, light], 0.06, 9000),
        build('hair_bands', melt(0.01, *bands), (-1.3, 0.3, -0.4), (1.3, 0.75, 0.2), 0.02, 1400, material),
    ]


def bun(material, dark='#d5d0db', light='#f8f5fa'):
    """Silver hair combed up into a round bun."""
    line = hairline(0.56, -0.55, 0.34)

    def waves(d):
        a = np.arctan2(d[:, 0], d[:, 2] + 0.35)
        return groove(a * 5 + 0.6) * smoothstep(1.0, 0.85, d[:, 1])

    at = np.float32([0, 1.26, -0.3])

    def swirl(p):
        q = p - at
        return 0.035 * np.sin(np.arctan2(q[:, 0], q[:, 2]) + np.linalg.norm(q[:, [0, 2]], axis=1) * 16 + q[:, 1] * 9)

    knot = tint(bend(egg(at, (0.4, 0.33, 0.4), dark), swirl), light, lambda p: 0.5 + swirl(p) * 14)
    band = ring(at - np.float32([0, 0.24, 0]), 0.27, 0.05, '#e56bb8', turn(x=90))
    return [
        cap(material, dark, light, line, 0.08, waves),
        build('hair', melt(0.01, knot, band), at - 0.6, at + 0.6, 0.018, 4000, material),
    ]


def short_sides(material, dark='#d3d3da', light='#f6f6f9'):
    """Akung: neat silver hair that shows under his peci."""
    rng = np.random.default_rng(9)
    line = hairline(0.74, -0.45, 0.62)
    base = scalp_mesh(material, dark, line, 0.03)
    paths, colours = [], []
    for d in scatter(150, -0.5):
        if line(d[None])[0] < 0.01 or by_ear(d) or d[1] > 0.62:
            continue
        path = flow(d, lambda p: np.array([0, -1, -0.7 * smoothstep(0, 0.6, p[2])]), rng.uniform(0.2, 0.3), 0.03, 0.01, 1, 0, 10)
        paths.append((path, taper(10, rng.uniform(0.07, 0.09), tip=0.4)))
        colours.append(shade(rng, dark, light))
    return [base, _locks(material, paths, colours)]


def peci(material):
    hat = spun([(0.5, 0.965), (0.53, 0.985), (0.8, 0.965), (1.05, 0.92), (1.13, 0.895), (1.17, 0.86)], '#3b3a52', (0, 0, -0.07))
    crease = egg((0, 1.3, -0.07), (0.16, 0.14, 0.75))
    hat = carve(0.08, hat, crease)
    band = spun([(0.52, 1.0), (0.56, 1.008), (0.6, 1.0)], '#b98f3a', (0, 0, -0.07))
    return [build('hat', melt(0.01, hat, band, paint=0.004), (-1.1, 0.4, -1.2), (1.1, 1.35, 1.1), 0.018, 9000, material)]


def hijab(material, colour, edge, pin=None, seed=0):
    """One soft cloth, close around the cheeks and loose over the shoulders."""

    def opening(p):
        """Below 1 inside the round window for the face."""
        round_ = np.hypot(p[:, 0] / 0.8, (p[:, 1] + 0.11) / np.where(p[:, 1] > -0.11, 0.8, 0.77))
        return np.where(p[:, 2] > 0, round_, 9.0)

    head = egg((0, 0.05, -0.09), (1.11, 1.1, 1.09), colour)
    drape = spun(
        [(-1.6, 0.98), (-1.37, 0.98), (-1.18, 0.94), (-0.98, 0.9), (-0.75, 0.97), (-0.5, 1.05), (-0.2, 1.06), (0.1, 0.95)],
        colour, (0, 0, -0.05), 0.93,
    )

    def folds(p):
        a = np.arctan2(p[:, 0], p[:, 2] + 0.05)
        low = smoothstep(-0.9, -1.35, p[:, 1])
        return 0.035 * low * np.sin(a * 8 + seed)

    cloth = bend(melt(0.2, head, drape), folds)
    cloth = keep(0.09, cloth, lambda p: (-1.38 - p[:, 1], np.zeros((len(p), 3), np.float32)))
    cloth = tint(cloth, edge, lambda p: smoothstep(1.13, 1.1, opening(p)))
    cloth = carve(0.09, cloth, lambda p: ((opening(p) - 1) * 0.72, np.zeros((len(p), 3), np.float32)))
    whole = carve(0.02, cloth, egg((0, 0.02, -0.09), (0.93, 0.95, 0.93)))
    if pin:
        whole = melt(0.01, whole, egg((0.3, -1.12, 0.84), 0.06, pin), paint=0.004)
    return [build('hair', whole, (-1.3, -1.6, -1.35), (1.3, 1.3, 1.25), 0.018, 16000, material)]
