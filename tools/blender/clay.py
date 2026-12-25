"""Digital clay: soft shapes that melt together, turned into clean meshes.

Shapes are distance functions on numpy arrays in game coordinates
(x right, y up, z towards the viewer). Every shape returns (distance, colour).
"""
import bpy
import numpy as np
import openvdb


def rgb(hex_colour):
    """'#rrggbb' to linear rgb."""
    s = np.array([int(hex_colour[i : i + 2], 16) / 255 for i in (1, 3, 5)], dtype=np.float32)
    return np.where(s <= 0.04045, s / 12.92, ((s + 0.055) / 1.055) ** 2.4).astype(np.float32)


def _paint(colour, d):
    c = rgb(colour) if isinstance(colour, str) else np.asarray(colour, dtype=np.float32)
    return np.broadcast_to(c, (len(d), 3))


def turn(x=0, y=0, z=0):
    """Rotation matrix from degrees (applied x, then y, then z)."""
    x, y, z = np.radians([x, y, z])
    rx = np.array([[1, 0, 0], [0, np.cos(x), -np.sin(x)], [0, np.sin(x), np.cos(x)]])
    ry = np.array([[np.cos(y), 0, np.sin(y)], [0, 1, 0], [-np.sin(y), 0, np.cos(y)]])
    rz = np.array([[np.cos(z), -np.sin(z), 0], [np.sin(z), np.cos(z), 0], [0, 0, 1]])
    return (rz @ ry @ rx).astype(np.float32)


# ---- Shapes ----------------------------------------------------------------


def egg(at, r, colour='#ffffff', rot=None):
    at, r = np.float32(at), np.float32(np.broadcast_to(r, 3))

    def f(p):
        q = p - at
        if rot is not None:
            q = q @ rot
        k0 = np.linalg.norm(q / r, axis=1)
        k1 = np.linalg.norm(q / (r * r), axis=1)
        d = np.where(k1 > 1e-6, k0 * (k0 - 1) / np.maximum(k1, 1e-6), -r.min())
        return d, _paint(colour, d)

    return f


def limb(a, b, ra, rb, colour='#ffffff'):
    """Round-ended stick from a to b, thickness ra to rb."""
    a, b = np.float32(a), np.float32(b)
    ab = b - a

    def f(p):
        t = np.clip((p - a) @ ab / (ab @ ab), 0, 1)
        d = np.linalg.norm(p - a - t[:, None] * ab, axis=1) - (ra + (rb - ra) * t)
        return d, _paint(colour, d)

    return f


def block(at, size, colour='#ffffff', r=0.05, rot=None):
    at, half = np.float32(at), np.float32(size) / 2 - r

    def f(p):
        q = p - at
        if rot is not None:
            q = q @ rot
        q = np.abs(q) - half
        d = np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(axis=1), 0) - r
        return d, _paint(colour, d)

    return f


def ring(at, big, small, colour='#ffffff', rot=None):
    """Torus lying in the xy plane."""
    at = np.float32(at)

    def f(p):
        q = p - at
        if rot is not None:
            q = q @ rot
        d = np.hypot(np.hypot(q[:, 0], q[:, 1]) - big, q[:, 2]) - small
        return d, _paint(colour, d)

    return f


def spun(profile, colour='#ffffff', at=(0, 0, 0), squash=1.0):
    """Solid of revolution: profile is [(y, radius), …], smooth in between."""
    ys, rs = np.float32(profile).T
    at = np.float32(at)

    def f(p):
        q = p - at
        y = np.clip(q[:, 1], ys[0], ys[-1])
        r = _smooth_curve(y, ys, rs)
        side = np.hypot(q[:, 0], q[:, 2] / squash) - r
        d = np.maximum(side * 0.85, np.abs(q[:, 1] - (ys[0] + ys[-1]) / 2) - (ys[-1] - ys[0]) / 2)
        return d, _paint(colour, d)

    return f


def _smooth_curve(x, xs, ys):
    """Catmull-Rom style interpolation."""
    m = np.gradient(ys, xs)
    i = np.clip(np.searchsorted(xs, x) - 1, 0, len(xs) - 2)
    h = xs[i + 1] - xs[i]
    t = (x - xs[i]) / h
    t2, t3 = t * t, t * t * t
    return (
        (2 * t3 - 3 * t2 + 1) * ys[i]
        + (t3 - 2 * t2 + t) * h * m[i]
        + (-2 * t3 + 3 * t2) * ys[i + 1]
        + (t3 - t2) * h * m[i + 1]
    )


# ---- Combining -------------------------------------------------------------


def melt(k, *shapes, paint=None):
    """Join shapes softly. `paint` is how wide the colours blend (default: thin)."""
    kc = k * 0.35 if paint is None else paint

    def f(p):
        d, c = shapes[0](p)
        for s in shapes[1:]:
            d2, c2 = s(p)
            h = np.clip(0.5 + 0.5 * (d - d2) / k, 0, 1)
            hc = np.clip(0.5 + 0.5 * (d - d2) / max(kc, 1e-4), 0, 1)[:, None]
            c = c * (1 - hc) + c2 * hc
            d = d * (1 - h) + d2 * h - k * h * (1 - h)
        return d, c

    return f


def carve(k, shape, *holes, colour=None):
    """Scoop holes out of a shape, with soft edges."""

    def f(p):
        d, c = shape(p)
        for hole in holes:
            d2 = -hole(p)[0]
            h = np.clip(0.5 - 0.5 * (d - d2) / k, 0, 1)
            if colour is not None:
                hc = np.clip(0.5 - 0.5 * (d - d2) / (k * 0.5), 0, 1)[:, None]
                c = c * (1 - hc) + rgb(colour) * hc
            d = d * (1 - h) + d2 * h + k * h * (1 - h)
        return d, c

    return f


def keep(k, shape, region):
    """Only what lies inside region."""

    def f(p):
        d, c = shape(p)
        d2 = region(p)[0]
        h = np.clip(0.5 - 0.5 * (d - d2) / k, 0, 1)
        return d * (1 - h) + d2 * h + k * h * (1 - h), c

    return f


def bend(shape, fn):
    """Move the surface outwards by fn(points)."""

    def f(p):
        d, c = shape(p)
        return d - fn(p), c

    return f


def tint(shape, colour, amount):
    """Blend a colour in by amount(points) in 0..1."""

    def f(p):
        d, c = shape(p)
        k = np.clip(amount(p), 0, 1)[:, None]
        return d, c * (1 - k) + rgb(colour) * k

    return f


def spot(at, r, soft=0.5):
    """A soft round patch, for use with tint."""
    at, r = np.float32(at), np.float32(np.broadcast_to(r, 3))

    def f(p):
        d = np.linalg.norm((p - at) / r, axis=1)
        t = np.clip((1 - d) / soft, 0, 1)
        return t * t * (3 - 2 * t)

    return f


def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# ---- To Blender ------------------------------------------------------------


def to_blender(p):
    """Game axes to Blender axes."""
    return np.stack([p[:, 0], -p[:, 2], p[:, 1]], axis=1)


def _chunks(shape, p, size=2_000_000):
    d = np.empty(len(p), np.float32)
    c = np.empty((len(p), 3), np.float32)
    for i in range(0, len(p), size):
        d[i : i + size], c[i : i + size] = shape(p[i : i + size])
    return d, c


def slope(shape, p, e=0.004):
    n = np.empty_like(p)
    for k in range(3):
        step = np.zeros(3, np.float32)
        step[k] = e
        n[:, k] = _chunks(shape, p + step)[0] - _chunks(shape, p - step)[0]
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)


def _grid(shape, axes):
    g = np.stack(np.meshgrid(*axes, indexing='ij'), -1).reshape(-1, 3)
    return _chunks(shape, g)[0].reshape([len(a) for a in axes])


def _facing(points, quads, normals):
    """Turn all faces to the outside, whichever way they were made."""
    q = points[quads]
    n = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0])
    return quads if (n * normals[quads[:, 0]]).sum() > 0 else quads[:, ::-1]


def surface(shape, low, high, voxel=0.02):
    """Points and faces of the zero surface inside a box."""
    low, high = np.float32(low), np.float32(high)
    # Measure roughly first, then exactly only where the surface can be.
    step = 5
    n = (np.ceil((high - low) / voxel / step).astype(int) + 1) * step + 1
    axes = [low[k] + voxel * np.arange(n[k], dtype=np.float32) for k in range(3)]
    rough = _grid(shape, [a[::step] for a in axes])
    near = np.abs(rough) < voxel * step * 2.2
    near = np.repeat(np.repeat(np.repeat(near, step, 0), step, 1), step, 2)[: n[0], : n[1], : n[2]]
    d = np.repeat(np.repeat(np.repeat(rough, step, 0), step, 1), step, 2)[: n[0], : n[1], : n[2]]
    idx = np.nonzero(near)
    points = np.stack([axes[k][idx[k]] for k in range(3)], 1)
    d[idx] = _chunks(shape, points)[0]
    grid = openvdb.FloatGrid(voxel * 4)
    grid.copyFromArray(np.clip(d, -voxel * 4, voxel * 4))
    points, quads = grid.convertToQuads(0.0)
    p = (low + points * voxel).astype(np.float32)
    for _ in range(2):  # settle exactly on the surface
        p -= np.clip(_chunks(shape, p)[0], -voxel, voxel)[:, None] * slope(shape, p)
    return p, _facing(p, quads, slope(shape, p))


def build(name, shape, low, high, voxel=0.02, faces=None, material=None, keep_faces=None, seam=False):
    """Mesh object with smooth normals and painted colours."""
    p, quads = surface(shape, low, high, voxel)
    if keep_faces is not None:
        quads = quads[keep_faces(p[quads].mean(axis=1))]
        used, quads = np.unique(quads, return_inverse=True)
        quads = quads.reshape(-1, 4)
        p = p[used]
    me = bpy.data.meshes.new(name)
    me.from_pydata(to_blender(p).tolist(), [], quads.tolist())
    me.update()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    if faces and len(quads) * 2 > faces:
        m = o.modifiers.new('fewer', 'DECIMATE')
        m.ratio = faces / (len(quads) * 2)
        if seam:  # leave the border alone, so neighbouring pieces fit exactly
            edges = np.sort(np.concatenate([quads[:, [i, (i + 1) % 4]] for i in range(4)]), axis=1)
            pairs, times = np.unique(edges, axis=0, return_counts=True)
            inner = np.setdiff1d(np.arange(len(p)), pairs[times == 1])
            g = o.vertex_groups.new(name='inner')
            g.add(inner.tolist(), 1.0, 'REPLACE')
            m.vertex_group, m.vertex_group_factor = 'inner', 1000
        apply(o)
    finish(o, shape, material)
    return o


def finish(o, shape, material=None):
    """Exact normals and colours from the clay itself."""
    me = o.data
    p = np.empty(len(me.vertices) * 3, np.float32)
    me.vertices.foreach_get('co', p)
    p = p.reshape(-1, 3)
    q = np.stack([p[:, 0], p[:, 2], -p[:, 1]], axis=1)
    c = _chunks(shape, q)[1]
    layer = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
    layer.data.foreach_set('color', np.concatenate([c, np.ones((len(c), 1), np.float32)], 1).ravel())
    me.shade_smooth()
    me.normals_split_custom_set_from_vertices(to_blender(slope(shape, q)).tolist())
    if material:
        me.materials.append(material)


def apply(o):
    bpy.context.view_layer.objects.active = o
    for m in list(o.modifiers):
        with bpy.context.temp_override(object=o, active_object=o, selected_objects=[o]):
            bpy.ops.object.modifier_apply(modifier=m.name)


# ---- Strands: tapered locks of hair, stems, grass --------------------------


def strands(name, paths, colours, material=None, sides=8, flat=1.0, grooves=0.0):
    """
    paths: list of (points Nx3, radii N). One mesh of smooth tapered tubes.
    `flat` squashes them sideways like ribbons, `grooves` gives them a fine comb.
    """
    verts, faces, cols, norms = [], [], [], []
    base = 0
    ang = np.linspace(0, 2 * np.pi, sides, endpoint=False)
    for (pts, radii, *up), colour in zip(paths, colours):
        pts, radii = np.asarray(pts, np.float64), np.asarray(radii, np.float64)
        # One more small ring at both ends, so no strand looks cut off.
        first, last = pts[0] - pts[1], pts[-1] - pts[-2]
        first *= radii[0] * 0.6 / (np.linalg.norm(first) + 1e-9)
        last *= radii[-1] * 0.6 / (np.linalg.norm(last) + 1e-9)
        pts = np.concatenate([[pts[0] + first], pts, [pts[-1] + last]])
        radii = np.concatenate([[radii[0] * 0.12], radii, [radii[-1] * 0.12]])
        n = len(pts)
        t = np.gradient(pts, axis=0)
        t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-9
        ref = np.asarray(up[0] if up else (0, 0, 1), np.float64)
        side = np.cross(t, ref)
        side /= np.linalg.norm(side, axis=1, keepdims=True) + 1e-9
        out = np.cross(side, t)
        comb = 1 + grooves * np.cos(ang * 5)
        ca, sa = np.cos(ang) * comb, np.sin(ang) * comb
        circle = side[:, None] * ca[None, :, None] + out[:, None] * (sa * flat)[None, :, None]
        verts.append((pts[:, None] + circle * np.asarray(radii)[:, None, None]).reshape(-1, 3))
        nn = side[:, None] * (np.cos(ang) * flat)[None, :, None] + out[:, None] * np.sin(ang)[None, :, None]
        nn = nn / np.linalg.norm(nn, axis=2, keepdims=True)
        nn[0], nn[-1] = nn[0] * 0.3 - t[0], nn[-1] * 0.3 + t[-1]
        norms.append((nn / np.linalg.norm(nn, axis=2, keepdims=True)).reshape(-1, 3))
        i, j = np.meshgrid(np.arange(n - 1), np.arange(sides), indexing='ij')
        a = base + i * sides + j
        b = base + i * sides + (j + 1) % sides
        faces.append(np.stack([a, b, b + sides, a + sides], -1).reshape(-1, 4))
        c = rgb(colour) if isinstance(colour, str) else np.asarray(colour)
        shade = np.linspace(0.72, 1.12, n)[:, None] * c  # darker roots, lighter tips
        cols.append(np.repeat(shade, sides, axis=0))
        base += n * sides
    v = np.concatenate(verts)
    f = _facing(v, np.concatenate(faces), np.concatenate(norms))
    me = bpy.data.meshes.new(name)
    me.from_pydata(to_blender(v).tolist(), [], f.tolist())
    me.update()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    c = np.concatenate(cols)
    layer = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
    layer.data.foreach_set('color', np.concatenate([c, np.ones((len(c), 1))], 1).astype(np.float32).ravel())
    me.shade_smooth()
    me.normals_split_custom_set_from_vertices(to_blender(np.concatenate(norms)).tolist())
    if material:
        me.materials.append(material)
    return o


def spline(points, n):
    """Smooth path through a few points."""
    points = np.asarray(points, np.float64)
    x = np.linspace(0, 1, len(points))
    t = np.linspace(0, 1, n)
    return np.stack([_smooth_curve(t, x, points[:, k]) for k in range(3)], 1)
