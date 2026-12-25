"""The family, made of clay. Change a colour here and run make-models again.

    blender -b -P tools/blender/people.py -- <name> <out.glb> [preview.png]
"""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np

import clothes
import face
import hair
import ship
import studio
from clay import *

FAMILY = {
    'kina': dict(
        skin='#f6bd97', nose=0.95, brow=0.8, brow_colour='#7a5140',
        height=1.18, dress=True, shirt='#ffbf3f', trousers='#fff6ea', shoes='#ff6f91', sole='#fff3ee',
        star='#ff6f91', bow='#ff6f91',
    ),
    'mamah': dict(
        skin='#efb48d', hijab='#a9705f', hijab_inner='#8a5749', pin='#ffd25e', lashes=True,
        nose=0.95, brow=0.85, brow_colour='#6b4436',
        height=1.42, shirt='#f7a8a0', trousers='#8a5749', shoes='#fff0e2', long_sleeves=True,
    ),
    'ayah': dict(
        skin='#e8a87f', nose=1.15, brow=1.45, brow_colour='#33241f', jaw=1.04, mouth_y=-0.52,
        beard='#4a352e', goatee=True,
        height=1.5, width=1.14, arm=1.1, belly=0.05, shirt='#3f4a63', trousers='#6f8fc4', shoes='#ffffff',
    ),
    'bubu': dict(
        skin='#f3b892', lashes=True, nose=0.95, brow=0.85, brow_colour='#6a4434',
        height=1.38, shirt='#ff9f43', trousers='#4d8fdc', shoes='#ffffff',
    ),
    'raline': dict(
        skin='#fbcba8', nose=0.9, brow=0.8, brow_colour='#6a4640', lashes=True,
        height=1.2, dress=True, shirt='#b48cf5', trousers='#fff3f7', shoes='#ffb02e', star='#ffffff',
    ),
    'akung': dict(
        skin='#dfa07a', nose=1.1, brow=1.3, brow_colour='#f1f1f4', mouth_y=-0.51, beard='#f4f4f6',
        height=1.44, width=1.08, belly=0.07, shirt='#2fae9b', trousers='#5a5c70', shoes='#8a5a40', sole='#5b3d2c', buttons='#fff1cf',
    ),
    'uti': dict(
        skin='#edb18c', nose=0.98, brow=0.85, brow_colour='#b9b2bf', lashes=True,
        height=1.36, dress=True, shirt='#e56bb8', trousers='#f6e6f7', shoes='#9a6fd0',
    ),
    'nenek': dict(
        skin='#e9ab86', hijab='#9ed08f', hijab_inner='#79b06c', pin='#fff1c9', nose=0.98, brow=0.85, brow_colour='#a59a92',
        height=1.36, shirt='#ffd98a', trousers='#6d9f63', shoes='#fff0d8', long_sleeves=True,
    ),
}
HAIR = {
    'kina': hair.kina,
    'ayah': hair.ayah,
    'bubu': hair.bob,
    'raline': hair.pigtails,
    'uti': hair.bun,
    'akung': lambda m: hair.short_sides(m) + hair.peci(m),
}


def make(name):
    s = FAMILY[name]
    m = {
        'skin': studio.material('skin', 0.6, skin=0.15),
        'hair': studio.material('hair', 0.55),
        'cloth': studio.material('cloth', 0.8, sheen=0.4),
        'shiny': studio.material('shiny', 0.1, coat=1),
        'white': studio.material('white', 0.4, glow=0.6, colour=(1, 1, 1)),
        'line': studio.material('line', 0.6),
    }
    out = {'head': [], 'body': []}
    head = out['head']
    head.append(build('skull', face.head_clay(s), (-1.25, -1.1, -1.15), (1.25, 1.2, 1.1), 0.02, 9000, m['skin']))
    head.append(face.nose(s, m))
    head += face.eyes(s, m) + face.mouths(s, m)
    if s.get('beard'):
        head += face.beard(s, m)
    if s.get('hijab'):
        head += hair.hijab(m['cloth'], s['hijab'], s['hijab_inner'], s.get('pin'), seed=len(name))
    else:
        head += HAIR[name](m['hair'])
    if s.get('bow'):
        head.append(hair.bow(m['cloth'], s['bow']))
    for o in head:
        o.location.z += s['height'] + 0.92
    out['body'] += clothes.body(s, m['cloth'])
    return out


# Drawn on the skin, so they must not darken it when light is baked in.
DRAWN = ('eye_', 'shin', 'shut', 'happ', 'lash', 'brow', 'shad', 'mout', 'lips')


def look(objects, mood='smile'):
    """Show one mood for a picture."""
    for o in objects:
        n = o.name.split('.')[0]
        hide = (n.startswith('mouth_') and n != 'mouth_' + mood) or n[:4] in ('shut', 'happ', 'shad', 'lips')
        o.hide_render = hide


def main():
    name, out = sys.argv[sys.argv.index('--') + 1 :][:2]
    preview = sys.argv[-1] if sys.argv[-1].endswith('.png') else None
    t = time.time()
    studio.fresh()
    parts = make(name)
    every = parts['head'] + parts['body']
    look(every)
    drawn = [o for o in every if o.name[:4] in DRAWN and not o.name.startswith('moust')]
    # Arms and legs stay bright: they move, or hide under a skirt.
    drawn += [o for o in every if o.name in ('hands', 'legs')]
    ship.shade([o for o in every if o not in drawn], hidden=drawn)
    ship.export(every, out)
    print('BUILD', name, round(time.time() - t, 1), 's', sum(len(o.data.loop_triangles) for o in every), 'triangles')
    if preview:
        look(every, 'open' if name == 'ayah' else 'smile')
        studio.portrait()
        studio.camera((0, 2.3, 11), (0, 1.75, 0), 26)
        studio.shoot(preview, 640, 700, 48)
        print('SHOT', name)


if __name__ == '__main__':
    main()
