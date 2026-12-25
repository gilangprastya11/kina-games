"""Materials, light and camera for renders made with Cycles."""
import bpy
import numpy as np
from mathutils import Vector


def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    p = bpy.context.preferences.addons['cycles'].preferences
    for kind in ('OPTIX', 'CUDA', 'HIP', 'ONEAPI', 'METAL'):
        try:
            p.compute_device_type = kind
            p.get_devices()
        except TypeError:
            continue
        found = [d for d in p.devices if d.type == kind]
        if found:
            for d in p.devices:
                d.use = d.type == kind
            s.cycles.device = 'GPU'
            break
    s.cycles.use_denoising = True
    s.view_settings.view_transform = 'AgX'
    s.view_settings.look = 'AgX - Medium High Contrast'
    return s


def material(name, rough=0.5, painted=True, colour=(0.8, 0.8, 0.8), skin=0.0, sheen=0.0, coat=0.0, glow=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = rough
    b.inputs['Subsurface Weight'].default_value = skin
    b.inputs['Subsurface Radius'].default_value = (0.12, 0.05, 0.03)
    b.inputs['Subsurface Scale'].default_value = 1.0
    b.inputs['Sheen Weight'].default_value = sheen
    b.inputs['Coat Weight'].default_value = coat
    if painted:
        a = m.node_tree.nodes.new('ShaderNodeVertexColor')
        a.layer_name = 'Color'
        m.node_tree.links.new(a.outputs['Color'], b.inputs['Base Color'])
    else:
        b.inputs['Base Color'].default_value = (*colour, 1)
    if glow:
        b.inputs['Emission Color'].default_value = (*colour, 1)
        b.inputs['Emission Strength'].default_value = glow
    return m


def area(at, target, size, power, colour=(1, 1, 1)):
    """Soft light, positions in game axes."""
    d = bpy.data.lights.new('light', 'AREA')
    d.size, d.energy, d.color = size, power, colour
    o = bpy.data.objects.new('light', d)
    bpy.context.collection.objects.link(o)
    aim(o, at, target)
    return o


def aim(o, at, target):
    a = Vector((at[0], -at[2], at[1]))
    b = Vector((target[0], -target[2], target[1]))
    o.location = a
    o.rotation_euler = (b - a).to_track_quat('-Z', 'Y').to_euler()


def sky(colour=(0.55, 0.72, 1.0), strength=0.6):
    w = bpy.data.worlds.new('sky')
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (*colour, 1)
    w.node_tree.nodes['Background'].inputs[1].default_value = strength
    bpy.context.scene.world = w


def camera(at, target, fov=32, blur=None):
    d = bpy.data.cameras.new('camera')
    d.angle = np.radians(fov)
    o = bpy.data.objects.new('camera', d)
    bpy.context.collection.objects.link(o)
    aim(o, at, target)
    if blur:
        d.dof.use_dof = True
        d.dof.focus_distance, d.dof.aperture_fstop = blur
    bpy.context.scene.camera = o
    return o


def shoot(path, width, height, samples=64, clear=False):
    r = bpy.context.scene.render
    r.resolution_x, r.resolution_y = width, height
    r.film_transparent = clear
    r.filepath = path
    bpy.context.scene.cycles.samples = samples
    bpy.ops.render.render(write_still=True)


def portrait():
    """Soft light and a plain backdrop, to judge a model by."""
    sky((0.75, 0.85, 1.0), 0.55)
    area((-5, 7, 6), (0, 1.5, 0), 4, 900, (1, 0.93, 0.84))
    area((6, 2, 4), (0, 1.5, 0), 5, 160, (0.8, 0.88, 1))
    area((3, 6, -6), (0, 1.5, 0), 3, 400, (1, 0.9, 0.8))
    floor = material('floor', 0.9, False, (0.75, 0.35, 0.4))
    bpy.ops.mesh.primitive_plane_add(size=80)
    bpy.context.object.data.materials.append(floor)
    bpy.ops.mesh.primitive_plane_add(size=80, location=(0, 12, 0), rotation=(1.5708, 0, 0))
    bpy.context.object.data.materials.append(floor)
