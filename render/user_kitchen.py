"""Stage the client's wall kitchen (kitchen003.blend) in a room and slide a camera along it.

blender -b kitchen003.blend -P render/user_kitchen.py -- (--still out.png [--t 0.5] | --out-dir public/frames/mutfak)
    [--frames 90] [--size 1080] [--samples 128] [--range a-b]

The kitchen arrives as a bare unit run (x -1.86..2.07, y -0.19..0.46, z 0..2.7) with its own
cabinet lights. This adds an oak floor, plaster walls, soft daylight and an animated camera.
"""
import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(__file__))
from lib import pbr  # noqa: E402

args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
opt = {args[i]: args[i + 1] for i in range(0, len(args) - 1, 2)}
frames = int(opt.get("--frames", 90))
size = int(opt.get("--size", 1080))
samples = int(opt.get("--samples", 128))

scene = bpy.context.scene
scene.render.film_transparent = False
# The file ships bright (PBR Neutral, +0.6 EV) for a bare unit; tone it for a lit room
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
scene.view_settings.exposure = -0.35


def slab(name, dims, loc, mat):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector((v.co.x * dims[0], v.co.y * dims[1], v.co.z * dims[2]))
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    obj.location = loc
    obj.data.materials.append(mat)
    return obj


oak = pbr("RoomOak", "laminate_floor_02", scale=0.45, tint=(0.8, 0.72, 0.64), rough=(0.3, 0.6), coat=0.1)
plaster = pbr("RoomPlaster", "plaster_grey_04", scale=0.5, tint=(0.5, 0.43, 0.36), rough=(0.85, 0.95), normal=0.3, solid=True)
ceiling = bpy.data.materials.new("RoomCeiling")
ceiling.use_nodes = True
ceiling.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.85, 0.82, 0.78, 1)

slab("RoomFloor", (12, 10, 0.04), (0.1, -3.5, -0.02), oak)
slab("RoomBackWall", (12, 0.1, 3.2), (0.1, 0.52, 1.6), plaster)
slab("RoomRightWall", (0.1, 10, 3.2), (2.13, -3.5, 1.6), plaster)
slab("RoomCeiling", (12, 10, 0.04), (0.1, -3.5, 3.0), ceiling)


def area(name, loc, target, watts, size_x, size_y, color):
    d = bpy.data.lights.new(name, "AREA")
    d.energy, d.color, d.shape = watts, color, "RECTANGLE"
    d.size, d.size_y = size_x, size_y
    o = bpy.data.objects.new(name, d)
    scene.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()


# Daylight from a tall window on the open left side, plus a soft ceiling bounce
area("Window", (-4.2, -2.2, 1.6), (0.3, 0.2, 1.0), 380, 2.4, 2.6, (1.0, 0.93, 0.84))
area("CeilingSoft", (0.2, -1.6, 2.95), (0.2, -1.6, 0.0), 140, 4.5, 2.5, (1.0, 0.86, 0.7))

# Camera slides from the left three-quarter view to the right one, drifting closer
cam_data = bpy.data.cameras.new("KitchenCam")
cam_data.lens = 28
cam = bpy.data.objects.new("KitchenCam", cam_data)
scene.collection.objects.link(cam)
target = bpy.data.objects.new("KitchenCamTarget", None)
scene.collection.objects.link(target)
track = cam.constraints.new("TRACK_TO")
track.target = target
track.track_axis = "TRACK_NEGATIVE_Z"
track.up_axis = "UP_Y"
scene.camera = cam
keys = [
    (1, (-1.7, -3.4, 1.45), (0.1, 0.15, 1.2)),
    (frames, (1.6, -2.6, 1.35), (0.0, 0.15, 1.15)),
]
for frame, pos, look in keys:
    cam.location = pos
    cam.keyframe_insert("location", frame=frame)
    target.location = look
    target.keyframe_insert("location", frame=frame)
scene.frame_start, scene.frame_end = 1, frames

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

if "--still" in opt:
    t = float(opt.get("--t", 0.5))
    scene.frame_set(round(1 + t * (frames - 1)))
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
