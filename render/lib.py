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


# ------------------------------------------------------- profiles & soft forms

def rounded_rect(w, h, r_top=0.0, r_bottom=0.0, steps=10):
    """2D outline (u along width, v along height), centred horizontally, base at v=0."""
    pts = []

    def arc(cx, cy, r, a0, a1):
        for i in range(steps + 1):
            a = a0 + (a1 - a0) * i / steps
            pts.append((cx + math.cos(a) * r, cy + math.sin(a) * r))

    hw = w / 2
    if r_bottom:
        arc(-hw + r_bottom, r_bottom, r_bottom, math.pi, 1.5 * math.pi)
        arc(hw - r_bottom, r_bottom, r_bottom, 1.5 * math.pi, 2 * math.pi)
    else:
        pts += [(-hw, 0), (hw, 0)]
    if r_top:
        arc(hw - r_top, h - r_top, r_top, 0, 0.5 * math.pi)
        arc(-hw + r_top, h - r_top, r_top, 0.5 * math.pi, math.pi)
    else:
        pts += [(hw, h), (-hw, h)]
    return pts


def stadium(w, h, steps=24):
    """Pill outline, centred on the origin."""
    r = w / 2
    pts = []
    for i in range(steps + 1):
        a = math.pi * i / steps
        pts.append((math.cos(a) * r, h / 2 - r + math.sin(a) * r))
    for i in range(steps + 1):
        a = math.pi + math.pi * i / steps
        pts.append((math.cos(a) * r, -h / 2 + r + math.sin(a) * r))
    return pts


def extrude_profile(name, pts, depth, pos3, mat, rot3=(0, 0, 0), bev=0.0, bev_segments=5, subsurf=0, smooth=True):
    """Outline in the three.js x/y plane, extruded along three z (depth centred)."""
    bm = bmesh.new()
    front = [bm.verts.new(Vector((u, -depth / 2, v))) for u, v in pts]
    back = [bm.verts.new(Vector((u, depth / 2, v))) for u, v in pts]
    bm.faces.new(front)
    bm.faces.new(list(reversed(back)))
    n = len(pts)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((front[i], front[j], back[j], back[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = _link(name, mesh, mat, P(*pos3), R(*rot3))
    if bev:
        mod = obj.modifiers.new("Bevel", "BEVEL")
        mod.width = bev
        mod.segments = bev_segments
        mod.limit_method = "ANGLE"
        mod.angle_limit = math.radians(35)
    if subsurf:
        sub = obj.modifiers.new("Subsurf", "SUBSURF")
        sub.levels = subsurf
        sub.render_levels = subsurf
    if smooth:
        _smooth(obj)
    return obj


def tub_back(name, r_in, r_out, y0, y_back, y_front, sweep_deg, pos3, mat, rot_y=0.0, steps=48):
    """Curved back and arms of a tub chair: a ring sector whose height falls toward the front.
    The back sits behind the seat (three -z) before rot_y is applied."""
    bm = bmesh.new()
    sections = []
    half = math.radians(sweep_deg) / 2
    for i in range(steps + 1):
        a = -half + 2 * half * i / steps
        t = abs(a) / half
        top = y_front + (y_back - y_front) * (1 - t * t)
        ring = []
        for r, y in ((r_in, y0), (r_out, y0), (r_out, top), (r_in, top)):
            ring.append(bm.verts.new(Vector((math.sin(a) * r, math.cos(a) * r, y))))
        sections.append(ring)
    for a, b in zip(sections, sections[1:]):
        for k in range(4):
            bm.faces.new((a[k], a[(k + 1) % 4], b[(k + 1) % 4], b[k]))
    bm.faces.new(list(reversed(sections[0])))
    bm.faces.new(sections[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = _link(name, mesh, mat, P(*pos3), (0, 0, rot_y))
    mod = obj.modifiers.new("Bevel", "BEVEL")
    mod.width = (r_out - r_in) * 0.45
    mod.segments = 5
    mod.limit_method = "ANGLE"
    sub = obj.modifiers.new("Subsurf", "SUBSURF")
    sub.levels = 2
    sub.render_levels = 2
    _smooth(obj)
    return obj


def soften(obj, width, segments=5, subsurf=1):
    mod = obj.modifiers.new("Soft", "BEVEL")
    mod.width = width
    mod.segments = segments
    mod.limit_method = "ANGLE"
    if subsurf:
        sub = obj.modifiers.new("Subsurf", "SUBSURF")
        sub.levels = subsurf
        sub.render_levels = subsurf
    _smooth(obj)
    return obj


# ---------------------------------------------------------------- cloth drape

def make_collider(obj, outer=0.004):
    if not any(m.type == "COLLISION" for m in obj.modifiers):
        obj.modifiers.new("Collision", "COLLISION")
    obj.collision.thickness_outer = outer
    obj.collision.cloth_friction = 8
    return obj


def cloth_drop(name, w, l, pos3, mat, colliders, frames=50, density=55, mass=0.35, bending=0.6, thickness=0.02, self_collide=False):
    """Simulate a flat sheet (w along three x, l along three z) falling onto colliders, then freeze it."""
    scene = bpy.context.scene
    bm = bmesh.new()
    xs = max(8, int(density * w))
    ys = max(8, int(density * l))
    bmesh.ops.create_grid(bm, x_segments=xs, y_segments=ys, size=0.5)
    for v in bm.verts:
        v.co = Vector((v.co.x * w, v.co.y * l, 0))
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = _link(name, mesh, mat, P(*pos3))
    # Remember the sheet's border rows (by vertex index) so fringes can be added after the drape
    eps = 1e-4
    xs_ = [v.co.x for v in mesh.vertices]
    ys_ = [v.co.y for v in mesh.vertices]
    obj["edge_x"] = [i for i, x in enumerate(xs_) if abs(abs(x) - w / 2) < eps]
    obj["edge_l"] = [i for i, y in enumerate(ys_) if abs(abs(y) - l / 2) < eps]
    for c in colliders:
        make_collider(c)
    cloth = obj.modifiers.new("Cloth", "CLOTH")
    s = cloth.settings
    s.quality = 10
    s.mass = mass
    s.tension_stiffness = 25
    s.compression_stiffness = 25
    s.shear_stiffness = 10
    s.bending_stiffness = bending
    s.air_damping = 2
    cc = cloth.collision_settings
    cc.distance_min = 0.004
    cc.use_self_collision = self_collide
    cc.self_distance_min = 0.004
    cloth.point_cache.frame_start = 1
    cloth.point_cache.frame_end = frames
    scene.frame_start = 1
    scene.frame_end = frames
    for f in range(1, frames + 1):
        scene.frame_set(f)
    bpy.context.view_layer.objects.active = obj
    with bpy.context.temp_override(object=obj, active_object=obj, selected_objects=[obj]):
        bpy.ops.object.modifier_apply(modifier=cloth.name)
    scene.frame_set(1)
    solid = obj.modifiers.new("Solidify", "SOLIDIFY")
    solid.thickness = thickness
    solid.offset = 1
    sub = obj.modifiers.new("Subsurf", "SUBSURF")
    sub.levels = 1
    sub.render_levels = 2
    _smooth(obj)
    return obj


def fringe(sheet, mat, edge="edge_x", length=0.07, every=2, radius=0.0025, seed=3):
    """Hang tassels from a draped sheet's border vertices (after cloth_drop)."""
    import random

    rnd = random.Random(seed)
    bm = bmesh.new()
    world = sheet.matrix_world
    verts = sheet.data.vertices
    for k, idx in enumerate(sheet[edge]):
        if k % every:
            continue
        top = world @ verts[idx].co
        ln = length * (0.85 + rnd.random() * 0.3)
        lean = Vector(((rnd.random() - 0.5) * 0.01, (rnd.random() - 0.5) * 0.01, 0))
        geom = bmesh.ops.create_cone(bm, cap_ends=False, segments=5, radius1=radius, radius2=radius * 0.6, depth=ln)
        for v in geom["verts"]:
            v.co = v.co + top + lean + Vector((0, 0, -ln / 2))
    mesh = bpy.data.meshes.new(f"{sheet.name}_fringe")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(mesh.name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.data.materials.append(mat)
    _smooth(obj)
    return obj


def pillow(name, w, h, thick, pos3, mat, rot3=(0, 0, 0), wrinkle=0.008, cuts=14):
    """Stuffed pillow: full in the middle, pinched toward the seams."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=cuts, use_grid_fill=True)
    for v in bm.verts:
        nx, nz = v.co.x * 2, v.co.z * 2  # -1..1 across width and height
        puff = max(0.12, (1 - abs(nx) ** 3) * (1 - abs(nz) ** 3)) ** 0.6
        v.co = Vector((v.co.x * w, v.co.y * thick * puff, v.co.z * h))
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = _link(name, mesh, mat, P(*pos3), R(*rot3))
    sub = obj.modifiers.new("Subsurf", "SUBSURF")
    sub.levels = 1
    sub.render_levels = 2
    if wrinkle:
        tex = bpy.data.textures.new(f"{name}_noise", "CLOUDS")
        tex.noise_scale = 0.08
        tex.noise_depth = 2
        disp = obj.modifiers.new("Displace", "DISPLACE")
        disp.texture = tex
        disp.strength = wrinkle
        disp.texture_coords = "GLOBAL"
    _smooth(obj)
    return obj


def animate_camera(keys, frames):
    """keys: [(frame, pos3, target3)]; camera tracks an animated target with eased bezier keys."""
    scene = bpy.context.scene
    cam = scene.camera
    target = bpy.data.objects.new("CameraTarget", None)
    scene.collection.objects.link(target)
    con = cam.constraints.new("TRACK_TO")
    con.target = target
    con.track_axis = "TRACK_NEGATIVE_Z"
    con.up_axis = "UP_Y"
    for frame, pos3, target3 in keys:
        cam.location = P(*pos3)
        cam.keyframe_insert("location", frame=frame)
        target.location = P(*target3)
        target.keyframe_insert("location", frame=frame)
    scene.frame_start = 1
    scene.frame_end = frames
    return cam


# ------------------------------------------------------------ more materials

def mottled(name, base, spot_color, scale=6.0, tex="curly_teddy_natural", normal=0.6):
    """Wool rug: two-tone cloudy mottling over a pile normal map."""
    mat, nt, bsdf = _principled(name)
    folder = os.path.join(ASSETS, "textures", tex)
    coord = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (4, 4, 4)
    nt.links.new(coord.outputs["Object"], mapping.inputs["Vector"])
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = scale
    noise.inputs["Detail"].default_value = 10
    noise.inputs["Roughness"].default_value = 0.65
    nt.links.new(coord.outputs["Object"], noise.inputs["Vector"])
    # Small rectangular high-low pile cells, broken up by the cloudy noise
    cells = nt.nodes.new("ShaderNodeTexVoronoi")
    cells.feature = "DISTANCE_TO_EDGE"
    cells.inputs["Scale"].default_value = scale * 6
    stretch = nt.nodes.new("ShaderNodeMapping")
    stretch.inputs["Scale"].default_value = (1.0, 2.2, 1.0)
    nt.links.new(coord.outputs["Object"], stretch.inputs["Vector"])
    nt.links.new(stretch.outputs["Vector"], cells.inputs["Vector"])
    combine = nt.nodes.new("ShaderNodeMath")
    combine.operation = "MULTIPLY_ADD"
    combine.inputs[1].default_value = 0.35
    nt.links.new(cells.outputs["Distance"], combine.inputs[0])
    nt.links.new(noise.outputs["Fac"], combine.inputs[2])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.5
    ramp.color_ramp.elements[0].color = (*spot_color, 1)
    ramp.color_ramp.elements[1].position = 0.62
    ramp.color_ramp.elements[1].color = (*base, 1)
    nt.links.new(combine.outputs["Value"], ramp.inputs["Fac"])
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.35
    bump.inputs["Distance"].default_value = 0.004
    nt.links.new(combine.outputs["Value"], bump.inputs["Height"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
    n = _image(nt, os.path.join(folder, "nor_gl.jpg"), non_color=True)
    nt.links.new(mapping.outputs["Vector"], n.inputs["Vector"])
    nmap = nt.nodes.new("ShaderNodeNormalMap")
    nmap.inputs["Strength"].default_value = normal
    nt.links.new(n.outputs["Color"], nmap.inputs["Color"])
    nt.links.new(nmap.outputs["Normal"], bump.inputs["Normal"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    bsdf.inputs["Roughness"].default_value = 0.95
    bsdf.inputs["Sheen Weight"].default_value = 0.5
    return mat


def spot(name, pos3, target3, watts, cone_deg=55, blend=0.7, color=(1.0, 0.78, 0.55), radius=0.02):
    data = bpy.data.lights.new(name, "SPOT")
    data.energy = watts
    data.color = color
    data.spot_size = math.radians(cone_deg)
    data.spot_blend = blend
    data.shadow_soft_size = radius
    obj = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = P(*pos3)
    look_at(obj, P(*target3))
    return obj
