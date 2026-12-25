"""Simple, friendly faces, the way small children draw and read them:
dark oval eyes with a sparkle, a button nose, a thin smile and pink cheeks.
Nothing realistic: no irises, eyelids, lips or teeth.

Heads are about one unit in radius, centred on 0.
"""
import numpy as np
from clay import *

EYE = (0.37, -0.13)  # low and wide apart, like a baby's
EYE_SIZE = (0.108, 0.145)
MOUTH_Y = -0.47
INK = '#4a2620'
LIP_LINE = '#9a4540'


def _black(p):
    return np.zeros((len(p), 3), np.float32)


def bare_head(s):
    """One smooth bean: a round skull and full cheeks."""
    skin, jaw = s['skin'], s.get('jaw', 1.0)
    return melt(
        0.4,
        egg((0, 0.09, -0.06), (0.97, 0.94, 0.92), skin),
        egg((0, -0.3, 0.05), (0.94 * jaw, 0.64, 0.84), skin),
    )


def head_clay(s):
    clay = bare_head(s)
    if not s.get('hijab'):
        for side in (1, -1):
            ear = egg((side * 1.0, -0.16, -0.06), (0.12, 0.19, 0.15), s['skin'], turn(y=side * 25))
            ear = tint(ear, '#f58d7c', spot((side * 1.1, -0.16, 0.05), (0.1, 0.13, 0.11), 0.6))
            clay = melt(0.06, clay, ear, paint=0.02)
    for side in (1, -1):
        clay = tint(clay, s.get('blush', '#ff7f78'), lambda p, side=side: 0.62 * spot((side * 0.6, -0.4, 0.68), 0.25, 0.75)(p))
    return clay


def on_face(s, x, y, lift=0.0):
    """Points on the front of the head above (x, y)."""
    head = bare_head(s)
    x, y = np.broadcast_arrays(np.float32(x), np.float32(y))
    x, y = np.atleast_1d(x).ravel(), np.atleast_1d(y).ravel()
    near, far = np.full(len(x), 0.1, np.float32), np.full(len(x), 1.5, np.float32)
    for _ in range(26):
        z = (near + far) / 2
        inside = head(np.stack([x, y, z], 1))[0] < 0
        near, far = np.where(inside, z, near), np.where(inside, far, z)
    p = np.stack([x, y, near], 1)
    return p + slope(head, p) * lift


def stroke(s, x, y, r, colour, name, material, lift=0.004):
    """A soft pen line on the skin."""
    n = len(x)
    t = np.linspace(0, 1, n)
    radius = r * (0.55 + 0.45 * np.sin(np.pi * t) ** 0.5)
    o = strands(name, [(on_face(s, x, y, lift), radius, (0, 0, 1))], [colour], material, sides=8)
    return o


def sticker(s, inside, thick, colour):
    """A flat shape that lies on the skin. `inside(x, y)` is its outline."""
    head = bare_head(s)

    def f(p):
        d = np.maximum(np.abs(head(p)[0]) - thick, inside(p[:, 0], p[:, 1]))
        return np.maximum(d, 0.2 - p[:, 2]), np.broadcast_to(rgb(colour), (len(p), 3))

    return f


def oval(cx, cy, w, h):
    return lambda x, y: (np.hypot((x - cx) / w, (y - cy) / h) - 1) * min(w, h)


# ---- Eyes ------------------------------------------------------------------


def eyes(s, m):
    out = []
    w, h = EYE_SIZE
    for side, tag in ((1, 'r'), (-1, 'l')):
        x0, y0 = EYE[0] * side, EYE[1]
        c = on_face(s, x0, y0, -0.012)[0]
        n = slope(bare_head(s), c[None])[0]
        tilt = turn(x=-np.degrees(np.arcsin(n[1])), y=np.degrees(np.arctan2(n[0], n[2])))
        ball = tint(egg(c, (w, h, 0.062), '#2b1611', tilt), '#7b4327', lambda p, c=c: 0.75 * smoothstep(-0.03, -0.14, p[:, 1] - c[1]))
        out.append(build('eye_' + tag, ball, c - 0.2, c + 0.2, 0.0085, 1500, m['shiny']))

        def glint(dx, dy, r, c=c, tilt=tilt, side=side):
            local = np.float32([dx, dy, 0.066 * np.sqrt(max(0, 1 - (dx / w) ** 2 - (dy / h) ** 2))])
            return egg(c + tilt @ local, (r, r * 1.1, 0.012), '#ffffff', tilt)

        shine = melt(0.004, glint(-0.03, 0.06, 0.036), glint(0.035, -0.062, 0.017))
        out.append(build('shine_' + tag, shine, c - 0.2, c + 0.2, 0.0055, 500, m['white']))

        t = np.linspace(-1, 1, 15)
        out.append(stroke(s, x0 + t * 0.125, y0 - 0.055 * (1 - t * t) - 0.0, 0.021, INK, 'shut_' + tag, m['line']))
        out.append(stroke(s, x0 + t * 0.13, y0 - 0.05 + 0.105 * (1 - t * t), 0.023, INK, 'happy_' + tag, m['line']))
        if s.get('lashes'):  # two tiny flicks, only at the outer corner
            flicks = []
            for up, long in ((0.06, 0.075), (0.105, 0.06)):
                a = np.linspace(0, 1, 6)
                k = np.sqrt(max(0, 1 - (up / h) ** 2)) * w
                xs, ys = x0 + side * (k - 0.008 + long * a), y0 + up + 0.045 * a + 0.02 * a * a
                flicks.append((on_face(s, xs, ys, 0.012), 0.014 * (1 - 0.6 * a), (0, 0, 1)))
            out.append(strands('lash_' + tag, flicks, [INK] * 2, m['line'], sides=6))
        # Colour for the make-up game: a soft cap above the eye.
        cap = lambda x, y, x0=x0: np.maximum(oval(x0, y0 + 0.02, w + 0.075, h + 0.085)(x, y), y0 - 0.01 - y)
        out.append(build('shade_' + tag, sticker(s, cap, 0.008, '#ffffff'), c - 0.32, c + 0.32, 0.011, 900, m['skin']))

        k = s.get('brow', 1.0)
        t = np.linspace(-1, 1, 10)
        out.append(stroke(s, x0 + side * 0.01 + t * 0.1, 0.14 + 0.03 * (1 - t * t) - side * t * 0.012, 0.022 * k, s['brow_colour'], 'brow_' + tag, m['hair']))
    return out


# ---- Mouths: one little drawing for every mood -----------------------------


def mouths(s, m):
    y0 = s.get('mouth_y', MOUTH_Y)
    t = np.linspace(-1, 1, 17)
    line = lambda name, w, bow, r=0.02: stroke(s, t * w, y0 + bow * (t * t - 0.5), r, LIP_LINE, 'mouth_' + name, m['line'], 0.008)
    out = [line('smile', 0.175, 0.095, 0.021), line('flat', 0.085, 0.03), line('sad', 0.1, -0.06)]
    low, high = np.float32([-0.42, y0 - 0.4, 0.4]), np.float32([0.42, y0 + 0.25, 1.15])

    c = on_face(s, 0, y0)[0]
    out.append(build('mouth_kiss', carve(0.015, egg(c, (0.062, 0.066, 0.04), '#ef7f86'), egg(c + np.float32([0, 0, 0.05]), (0.024, 0.027, 0.04)), colour='#9a3f45'), low, high, 0.009, 700, m['skin']))

    def laugh(grow=0.0):
        """Half moon with round corners."""
        def f(x, y):
            top = y0 + 0.065 + 0.12 * x * x / 0.2
            d = (np.hypot(x / (0.2 + grow), (y - top) / (0.225 + grow)) - 1) * 0.2
            over = y - top - grow
            k = 0.05
            h = np.clip(0.5 - 0.5 * (d - over) / k, 0, 1)
            return d * (1 - h) + over * h + k * h * (1 - h)
        return f

    tongue = lambda p: smoothstep(0.012, -0.012, oval(0, y0 - 0.165, 0.125, 0.095)(p[:, 0], p[:, 1]))
    out.append(build('mouth_open', tint(sticker(s, laugh(), 0.013, '#8d3140'), '#ff8f96', tongue), low, high, 0.0085, 2600, m['skin']))

    # For lipstick. White, so the game can give it any colour.
    lips = lambda x, y: np.minimum(np.minimum(oval(0.055, y0 - 0.02, 0.085, 0.05)(x, y), oval(-0.055, y0 - 0.02, 0.085, 0.05)(x, y)), oval(0, y0 - 0.055, 0.105, 0.06)(x, y))
    out.append(build('lips_closed', sticker(s, lips, 0.014, '#ffffff'), low, high, 0.0085, 1100, m['skin']))
    out.append(build('lips_open', sticker(s, laugh(0.042), 0.006, '#ffffff'), low, high, 0.0085, 1800, m['skin']))
    return out


def nose(s, m):
    """A tiny button. Its own object: one game borrows it."""
    k = s.get('nose', 1.0)
    c = on_face(s, 0, -0.29, 0.012)[0]
    shape = tint(egg(c, np.float32([0.082, 0.064, 0.07]) * k, s['skin']), '#f5705f', lambda p: np.full(len(p), 0.34))
    return build('nose', shape, c - 0.2, c + 0.2, 0.01, 900, m['skin'])


def beard(s, m):
    """Two soft strokes under the nose, and maybe a little tuft on the chin."""
    y = s.get('mouth_y', MOUTH_Y) + 0.115
    t = np.linspace(0, 1, 12)
    paths = []
    for side in (1, -1):
        p = on_face(s, side * (0.03 + 0.17 * t), y + 0.012 * np.sin(np.pi * t) - 0.06 * t * t, 0.004)
        paths.append((p, 0.03 * (1 - 0.7 * t ** 1.5), (0, 0, 1)))
    out = [strands('moustache', paths, [s['beard']] * 2, m['hair'], sides=8)]
    if s.get('goatee'):
        t = np.linspace(-1, 1, 11)
        chin = on_face(s, t * 0.095, -0.83 + 0.035 * t * t, 0.0)
        out.append(strands('goatee', [(chin, 0.034 * (1 - 0.6 * t * t), (0, 0, 1))], [s['beard']], m['hair'], sides=8))
    return out
