"""Bake soft shading into the models and write them out for the game."""
import os

import bpy
import numpy as np


def shade(objects, hidden=(), reach=0.9, samples=24, ground=False):
    """
    Work out how much sky every point can see and keep it in the alpha of its
    colour. Moods share one place, so every mood is baked on its own.
    """
    s = bpy.context.scene
    s.cycles.samples = samples
    if s.world is None:
        s.world = bpy.data.worlds.new('w')
    s.world.light_settings.distance = reach
    s.render.bake.target = 'VERTEX_COLORS'
    state = {o: o.hide_render for o in list(objects) + list(hidden)}
    for o in hidden:
        o.hide_render = True
    moods = [o for o in objects if o.name.startswith('mouth_')]
    for o in objects:
        if o in moods:
            for m in moods:
                m.hide_render = m is not o
        else:
            for m in moods:
                m.hide_render = not m.name.startswith('mouth_smile')
        o.hide_render = False
        me = o.data
        ao = me.color_attributes.new('AO', 'FLOAT_COLOR', 'POINT')
        me.color_attributes.active_color = ao
        for x in bpy.context.view_layer.objects:
            x.select_set(x is o)
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.bake(type='AO')
        n = len(me.vertices)
        a = np.empty(n * 4, np.float32)
        ao.data.foreach_get('color', a)
        light = a.reshape(-1, 4)[:, 0]
        # Average with the neighbours: removes the grain.
        e = np.empty(len(me.edges) * 2, np.int32)
        me.edges.foreach_get('vertices', e)
        e = e.reshape(-1, 2)
        count = np.bincount(e.ravel(), minlength=n) + 1
        for _ in range(3):
            total = light + np.bincount(e[:, 0], light[e[:, 1]], n) + np.bincount(e[:, 1], light[e[:, 0]], n)
            light = total / count
        if 'free' in me.attributes:
            free = np.empty(n, np.float32)
            me.attributes['free'].data.foreach_get('value', free)
            light = light + (1 - light) * free
        c = np.empty(n * 4, np.float32)
        colour = me.color_attributes['Color']
        colour.data.foreach_get('color', c)
        c = c.reshape(-1, 4)
        c[:, 3] = np.clip(light, 0, 1)
        colour.data.foreach_set('color', c.ravel())
        me.color_attributes.remove(me.color_attributes['AO'])
        me.color_attributes.active_color = me.color_attributes['Color']
    for o, h in state.items():
        o.hide_render = h


def export(objects, path):
    for o in bpy.context.view_layer.objects:
        o.select_set(o in objects)
        if o in objects:
            o.hide_render = False
    for o in objects:
        o.data.color_attributes.active_color = o.data.color_attributes['Color']
        o.data.color_attributes.render_color_index = 0
    bpy.ops.export_scene.gltf(
        filepath=os.path.abspath(path),
        export_format='GLB',
        use_selection=True,
        export_apply=True,
        export_texcoords=any(o.data.uv_layers for o in objects),
        export_vertex_color='ACTIVE',
        export_all_vertex_colors=False,
        export_active_vertex_color_when_no_material=True,
        export_materials='EXPORT',
        export_animations=False,
    )
