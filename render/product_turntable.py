"""Studio turntable for a single furniture asset .blend (no camera or lights needed).

blender -b <asset.blend> -P render/product_turntable.py -- (--still out.png | --out-dir public/frames/<name>)
    [--frames 90] [--sweep 200] [--size 1080] [--samples 128] [--range a-b]

Builds a warm cyclorama and softbox lighting around whatever meshes the file holds, frames
them with a 3/4 camera, and turns the asset's root on its vertical axis across the frames.
"""
import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector

args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
opt = {args[i]: args[i + 1] for i in range(0, len(args) - 1, 2)}
frames = int(opt.get("--frames", 90))
sweep = math.radians(float(opt.get("--sweep", 200)))
size = int(opt.get("--size", 1080))
samples = int(opt.get("--samples", 128))

scene = bpy.context.scene
meshes = [o for o in scene.objects if o.type == "MESH" and not o.hide_render]
pts = [o.matrix_world @ Vector(c) for o in meshes for c in o.bound_box]
lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
center = (lo + hi) / 2
height = hi.z - lo.z
radius = max(hi.x - lo.x, hi.y - lo.y) / 2

# Turn whatever sits at the top of the asset's hierarchy
roots = {o for o in meshes}
roots = {o.parent if o.parent else o for o in roots}
pivot = bpy.data.objects.new("TurntablePivot", None)
scene.collection.objects.link(pivot)
pivot.location = (center.x, center.y, lo.z)
bpy.context.view_layer.update()  # evaluate the pivot before re-parenting against it
for r in roots:
    world = r.matrix_world.copy()
    r.parent = pivot
    r.matrix_world = world


def material(name, color, rough):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    return m


# Cyclorama: floor sweeping up into a back wall, warm taupe like the site
bm = bmesh.new()
depth, width, wall, bend = 8.0, 10.0, 6.0, 1.6
profile = [(-depth / 2, 0.0)]
for i in range(1, 17):
    a = (math.pi / 2) * i / 16
    profile.append((depth / 2 - bend + math.sin(a) * bend, bend - math.cos(a) * bend))
profile.append((depth / 2, wall))
rows = []
for x in (-width / 2, width / 2):
    rows.append([bm.verts.new(Vector((x, y, z))) for y, z in profile])
for k in range(len(profile) - 1):
    bm.faces.new((rows[0][k], rows[1][k], rows[1][k + 1], rows[0][k + 1]))
mesh = bpy.data.meshes.new("Cyclorama")
bm.to_mesh(mesh)
bm.free()
cyc = bpy.data.objects.new("Cyclorama", mesh)
scene.collection.objects.link(cyc)
cyc.location = (center.x, center.y - 1.2, lo.z)
cyc.data.materials.append(material("Backdrop", (0.42, 0.33, 0.25), 0.9))
for p in cyc.data.polygons:
    p.use_smooth = True


def area(name, loc, target, watts, size_, color):
    d = bpy.data.lights.new(name, "AREA")
    d.energy, d.size, d.color = watts, size_, color
    o = bpy.data.objects.new(name, d)
    scene.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()


aim = (center.x, center.y, lo.z + height * 0.55)
s = max(height, radius * 2)
area("Key", (center.x - 2.2 * s, center.y - 2.0 * s, lo.z + 2.0 * s), aim, 900 * s * s, 2.2 * s, (1.0, 0.9, 0.78))
area("Fill", (center.x + 2.4 * s, center.y - 1.4 * s, lo.z + 1.0 * s), aim, 260 * s * s, 2.6 * s, (1.0, 0.95, 0.9))
area("Rim", (center.x + 0.6 * s, center.y + 1.6 * s, lo.z + 2.2 * s), aim, 650 * s * s, 1.4 * s, (1.0, 0.82, 0.6))

world = scene.world or bpy.data.worlds.new("World")
scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.35, 0.3, 0.26, 1)
world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.25

# 3/4 camera, slightly above seat height, framing the full height
cam_data = bpy.data.cameras.new("StudioCam")
cam_data.lens = 50
cam = bpy.data.objects.new("StudioCam", cam_data)
scene.collection.objects.link(cam)
fov = 2 * math.atan(cam_data.sensor_width / 2 / cam_data.lens)
dist = (height * 0.62) / math.tan(fov / 2) + radius
look = Vector((center.x, center.y, lo.z + height * 0.5))
direction = Vector((math.sin(math.radians(35)), -math.cos(math.radians(35)), 0.28)).normalized()
cam.location = look + direction * dist
cam.rotation_euler = (look - cam.location).to_track_quat("-Z", "Y").to_euler()
scene.camera = cam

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
c.adaptive_threshold = 0.012
c.use_denoising = True
c.denoiser = "OPTIX"
scene.render.use_persistent_data = True
scene.render.resolution_x = scene.render.resolution_y = size
scene.render.resolution_percentage = 100
try:
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
except TypeError:
    pass

base = pivot.rotation_euler.z
for frame, t in ((1, 0.0), (frames, 1.0)):
    pivot.rotation_euler.z = base - sweep / 2 + sweep * t
    pivot.keyframe_insert("rotation_euler", index=2, frame=frame)
scene.frame_start, scene.frame_end = 1, frames

if "--still" in opt:
    scene.frame_set(round(frames / 2))
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = os.path.abspath(opt["--still"])
    bpy.ops.render.render(write_still=True)
else:
    if "--range" in opt:
        a, b = (int(v) for v in opt["--range"].split("-"))
        scene.frame_start, scene.frame_end = a, b
    out_dir = os.path.abspath(opt["--out-dir"])
    os.makedirs(out_dir, exist_ok=True)
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.quality = 88
    scene.render.filepath = os.path.join(out_dir, "f_####")
    bpy.ops.render.render(animation=True)
