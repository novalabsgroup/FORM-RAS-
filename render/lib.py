"""Shared helpers for the Miras interior renders (Blender 5.x, Cycles).

Scene coordinates are written the same way as the three.js hero scene (y up,
z towards the viewer) and converted here, so layouts can be ported 1:1:
    three (x, y, z)  ->  blender (x, -z, y)
"""

import math
import os

import bmesh
import bpy
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
ASSETS = os.path.join(ROOT, "render", "assets")
OUT = os.path.join(ROOT, "render", "out")


def P(x, y, z):
    return Vector((x, -z, y))


def S(w, h, d):
    return Vector((w, d, h))


def R(rx=0.0, ry=0.0, rz=0.0):
    """three Euler (x, y-vertical, z-depth) -> blender Euler."""
    return (rx, -rz, ry)


# ---------------------------------------------------------------- scene setup

def reset():
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    for block in (bpy.data.meshes, bpy.data.materials, bpy.data.lights, bpy.data.cameras, bpy.data.images):
        for item in list(block):
            if item.users == 0:
                block.remove(item)


def setup_render(samples=256, width=1920, height=1080):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "OPTIX"
    prefs.get_devices()
    for dev in prefs.devices:
        dev.use = dev.type == "OPTIX"
    c = scene.cycles
    c.device = "GPU"
    c.samples = samples
    c.use_adaptive_sampling = True
    c.adaptive_threshold = 0.01
    c.use_denoising = True
    c.denoiser = "OPTIX"
    c.max_bounces = 10
    c.diffuse_bounces = 4
    c.glossy_bounces = 4
    c.transmission_bounces = 8
    c.transparent_max_bounces = 16
    c.caustics_reflective = False
    c.caustics_refractive = False
    c.sample_clamp_indirect = 8
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    try:
        scene.view_settings.view_transform = "AgX"
        scene.view_settings.look = "AgX - Medium High Contrast"
    except TypeError:
        pass


def world_hdri(name, strength=1.0, rotation=0.0):
    world = bpy.data.worlds.new("World")
    bpy.context.scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    bg = nt.nodes["Background"]
    env = nt.nodes.new("ShaderNodeTexEnvironment")
    env.image = bpy.data.images.load(os.path.join(ASSETS, "hdri", f"{name}.hdr"))
    coord = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Rotation"].default_value[2] = rotation
    nt.links.new(coord.outputs["Generated"], mapping.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], env.inputs["Vector"])
    nt.links.new(env.outputs["Color"], bg.inputs["Color"])
    bg.inputs["Strength"].default_value = strength


def camera(pos3, target3, fov_deg=52.0, name="Camera"):
    data = bpy.data.cameras.new(name)
    data.sensor_fit = "VERTICAL"
    data.angle = math.radians(fov_deg)
    data.clip_start = 0.02
    cam = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(cam)
    cam.location = P(*pos3)
    look_at(cam, P(*target3))
    bpy.context.scene.camera = cam
    return cam


def look_at(obj, target):
    direction = Vector(target) - obj.location
    obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()


# ------------------------------------------------------------------ materials

def _principled(name):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    return mat, mat.node_tree, mat.node_tree.nodes["Principled BSDF"]


def plain(name, color, rough=0.5, metal=0.0, transmission=0.0, coat=0.0, sheen=0.0, ior=1.45, alpha=1.0):
    mat, _, bsdf = _principled(name)
    bsdf.inputs["Base Color"].default_value = (*color, 1)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    bsdf.inputs["Transmission Weight"].default_value = transmission
    bsdf.inputs["Coat Weight"].default_value = coat
    bsdf.inputs["Sheen Weight"].default_value = sheen
    bsdf.inputs["IOR"].default_value = ior
    bsdf.inputs["Alpha"].default_value = alpha
    return mat


def emission(name, color, strength):
    mat, _, bsdf = _principled(name)
    bsdf.inputs["Base Color"].default_value = (0, 0, 0, 1)
    bsdf.inputs["Emission Color"].default_value = (*color, 1)
    bsdf.inputs["Emission Strength"].default_value = strength
    return mat


def glowing(name, color, glow, strength, rough=0.4):
    """Opal glass: a diffuse body that also glows."""
    mat = plain(name, color, rough=rough)
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Emission Color"].default_value = (*glow, 1)
    bsdf.inputs["Emission Strength"].default_value = strength
    return mat


def _image(nt, path, non_color=False):
    node = nt.nodes.new("ShaderNodeTexImage")
    node.image = bpy.data.images.load(path, check_existing=True)
    if non_color:
        node.image.colorspace_settings.name = "Non-Color"
    node.projection = "BOX"
    node.projection_blend = 0.3
    return node


def pbr(name, tex, scale=1.0, tint=None, rough=(0.0, 1.0), normal=1.0, sheen=0.0, coat=0.0, rotate=0.0, solid=False):
    """Poly Haven texture set, box-projected in object space (no UVs needed).

    solid=True keeps only the texture's light/dark variation and colours it with
    `tint`, for fabrics whose source colour or print doesn't fit the palette.
    """
    mat, nt, bsdf = _principled(name)
    folder = os.path.join(ASSETS, "textures", tex)
    coord = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (scale, scale, scale)
    mapping.inputs["Rotation"].default_value[2] = rotate
    nt.links.new(coord.outputs["Object"], mapping.inputs["Vector"])

    diff = _image(nt, os.path.join(folder, "Diffuse.jpg"))
    nt.links.new(mapping.outputs["Vector"], diff.inputs["Vector"])
    color = diff.outputs["Color"]
    if solid:
        bw = nt.nodes.new("ShaderNodeRGBToBW")
        nt.links.new(color, bw.inputs["Color"])
        spread = nt.nodes.new("ShaderNodeMapRange")
        spread.inputs["From Min"].default_value = 0.0
        spread.inputs["From Max"].default_value = 1.0
        spread.inputs["To Min"].default_value = 0.78
        spread.inputs["To Max"].default_value = 1.12
        nt.links.new(bw.outputs["Val"], spread.inputs["Value"])
        color = spread.outputs["Result"]
    if tint:
        mix = nt.nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        mix.blend_type = "MULTIPLY"
        mix.inputs["Factor"].default_value = 1.0
        nt.links.new(color, mix.inputs[6])
        mix.inputs[7].default_value = (*tint, 1)
        color = mix.outputs[2]
    nt.links.new(color, bsdf.inputs["Base Color"])

    rough_path = os.path.join(folder, "Rough.jpg")
    if os.path.exists(rough_path):
        r = _image(nt, rough_path, non_color=True)
        nt.links.new(mapping.outputs["Vector"], r.inputs["Vector"])
        remap = nt.nodes.new("ShaderNodeMapRange")
        remap.inputs["To Min"].default_value = rough[0]
        remap.inputs["To Max"].default_value = rough[1]
        nt.links.new(r.outputs["Color"], remap.inputs["Value"])
        nt.links.new(remap.outputs["Result"], bsdf.inputs["Roughness"])

    nor_path = os.path.join(folder, "nor_gl.jpg")
    if os.path.exists(nor_path) and normal > 0:
        n = _image(nt, nor_path, non_color=True)
        nt.links.new(mapping.outputs["Vector"], n.inputs["Vector"])
        nmap = nt.nodes.new("ShaderNodeNormalMap")
        nmap.inputs["Strength"].default_value = normal
        nt.links.new(n.outputs["Color"], nmap.inputs["Color"])
        nt.links.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])

    bsdf.inputs["Sheen Weight"].default_value = sheen
    bsdf.inputs["Coat Weight"].default_value = coat
    return mat


def sheer(name, color=(0.97, 0.94, 0.89), opacity=0.55):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    trans = nt.nodes.new("ShaderNodeBsdfTransparent")
    transl = nt.nodes.new("ShaderNodeBsdfTranslucent")
    transl.inputs["Color"].default_value = (*color, 1)
    diffuse = nt.nodes.new("ShaderNodeBsdfDiffuse")
    diffuse.inputs["Color"].default_value = (*color, 1)
    fabric = nt.nodes.new("ShaderNodeMixShader")
    fabric.inputs["Fac"].default_value = 0.6
    nt.links.new(diffuse.outputs[0], fabric.inputs[1])
    nt.links.new(transl.outputs[0], fabric.inputs[2])
    mix = nt.nodes.new("ShaderNodeMixShader")
    mix.inputs["Fac"].default_value = opacity
    nt.links.new(trans.outputs[0], mix.inputs[1])
    nt.links.new(fabric.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs["Surface"])
    return mat


# ------------------------------------------------------------------- geometry

def _link(name, mesh, mat, location, rotation=(0, 0, 0)):
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = location
    obj.rotation_euler = rotation
    if mat:
        obj.data.materials.append(mat)
    return obj


def _smooth(obj):
    for poly in obj.data.polygons:
        poly.use_smooth = True


def bevel(obj, width, segments=3, harden=True):
    mod = obj.modifiers.new("Bevel", "BEVEL")
    mod.width = width
    mod.segments = segments
    mod.limit_method = "ANGLE"
    mod.harden_normals = harden
    _smooth(obj)
    return obj


def box(name, size3, pos3, mat, rot3=(0, 0, 0), bev=0.004, segments=3):
    """size and position in three coordinates."""
    s = S(*size3)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector((v.co.x * s.x, v.co.y * s.y, v.co.z * s.z))
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = _link(name, mesh, mat, P(*pos3), R(*rot3))
    if bev:
        bevel(obj, bev, segments)
    return obj


def cushion(name, size3, pos3, mat, rot3=(0, 0, 0), round_=0.35, wrinkle=0.006, seed=0):
    """Soft upholstered block: heavy bevel, subdivision and a little cloth noise."""
    obj = box(name, size3, pos3, mat, rot3, bev=0)
    s = S(*size3)
    mod = obj.modifiers.new("Bevel", "BEVEL")
    mod.width = min(s) * round_
    mod.segments = 4
    sub = obj.modifiers.new("Subsurf", "SUBSURF")
    sub.levels = 2
    sub.render_levels = 3
    if wrinkle:
        tex = bpy.data.textures.new(f"{name}_noise", "CLOUDS")
        tex.noise_scale = 0.12
        tex.noise_depth = 2
        disp = obj.modifiers.new("Displace", "DISPLACE")
        disp.texture = tex
        disp.strength = wrinkle
        disp.mid_level = 0.5
        disp.texture_coords = "GLOBAL"
    _smooth(obj)
    return obj


def cylinder(name, r, h, pos3, mat, r2=None, rot3=(0, 0, 0), segments=48, bev=0.002, caps=True):
    """Vertical in three coordinates (along y)."""
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm, cap_ends=caps, cap_tris=False, segments=segments, radius1=r, radius2=r if r2 is None else r2, depth=h
    )
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = _link(name, mesh, mat, P(*pos3), R(*rot3))
    if bev:
        bevel(obj, bev, 2)
    else:
        _smooth(obj)
    return obj


def sphere(name, r, pos3, mat, scale=(1, 1, 1)):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=24, radius=r)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = _link(name, mesh, mat, P(*pos3))
    obj.scale = S(*scale)
    _smooth(obj)
    return obj


def array(obj, count, offset3):
    mod = obj.modifiers.new("Array", "ARRAY")
    mod.count = count
    mod.use_relative_offset = False
    mod.use_constant_offset = True
    off = S(offset3[0], offset3[1], offset3[2])
    # array works in object space; three offsets map x->x, y->z, z->-y
    mod.constant_offset_displace = (offset3[0], -offset3[2], offset3[1])
    return obj


def drape(name, width, height, folds, depth, pos3, mat, facing_x=True):
    """Pleated curtain hanging in the plane x = const (window wall), centred at pos3."""
    cols = folds * 16
    rows = 2
    bm = bmesh.new()
    grid = []
    for j in range(rows + 1):
        row = []
        for i in range(cols + 1):
            u = i / cols - 0.5
            z = (j / rows - 0.5) * height
            ripple = math.sin(u * folds * 2 * math.pi) * depth
            row.append(bm.verts.new(Vector((ripple, u * width, z))))
        grid.append(row)
    for j in range(rows):
        for i in range(cols):
            bm.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = _link(name, mesh, mat, P(*pos3))
    sub = obj.modifiers.new("Subsurf", "SUBSURF")
    sub.levels = 1
    sub.render_levels = 2
    _smooth(obj)
    return obj


def import_model(model_id, pos3, rot_y=0.0, scale=1.0, material=None):
    path = os.path.join(ASSETS, "models", model_id, f"{model_id}.gltf")
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    new = [o for o in bpy.data.objects if o not in before]
    root = bpy.data.objects.new(f"{model_id}_root", None)
    bpy.context.scene.collection.objects.link(root)
    for obj in new:
        if obj.parent is None:
            obj.parent = root
        if material and obj.type == "MESH":
            obj.data.materials.clear()
            obj.data.materials.append(material)
    root.location = P(*pos3)
    root.rotation_euler = (0, 0, rot_y)
    root.scale = (scale, scale, scale)
    return root


# ---------------------------------------------------------------------- lights

def point(name, pos3, watts, color=(1.0, 0.82, 0.6), radius=0.05):
    data = bpy.data.lights.new(name, "POINT")
    data.energy = watts
    data.color = color
    data.shadow_soft_size = radius
    obj = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = P(*pos3)
    return obj


def area(name, pos3, target3, watts, size, color=(1.0, 0.9, 0.78), shape="RECTANGLE", size_y=None):
    data = bpy.data.lights.new(name, "AREA")
    data.energy = watts
    data.color = color
    data.shape = shape
    data.size = size
    if size_y:
        data.size_y = size_y
    obj = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = P(*pos3)
    look_at(obj, P(*target3))
    return obj


def sun(name, direction3, strength, color=(1.0, 0.8, 0.6), angle_deg=1.5):
    data = bpy.data.lights.new(name, "SUN")
    data.energy = strength
    data.color = color
    data.angle = math.radians(angle_deg)
    obj = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(obj)
    d = P(*direction3)
    obj.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    return obj


def render_still(path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
