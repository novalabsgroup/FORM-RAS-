"""Orbit + push-in camera move for a client .blend whose camera is parented to a pivot Empty.

blender -b <file.blend> -P render/user_orbit.py -- --out-dir public/frames/<name> \
    [--frames 90] [--arc 0.45] [--push 0.16] [--size 1080] [--samples 128] [--range a-b]

The pivot (camera parent) turns from -arc to +arc radians around its current heading while
its scale eases down by `push`, so the camera circles the subject and drifts closer.
Nothing else in the scene is changed.
"""
import os
import sys

import bpy

args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
opt = {args[i]: args[i + 1] for i in range(0, len(args) - 1, 2)}
out_dir = os.path.abspath(opt["--out-dir"])
frames = int(opt.get("--frames", 90))
arc = float(opt.get("--arc", 0.45))
push = float(opt.get("--push", 0.16))
size = int(opt.get("--size", 1080))
samples = int(opt.get("--samples", 128))

scene = bpy.context.scene
cam = scene.camera
pivot = cam.parent
if pivot is None:
    raise SystemExit("Camera has no parent pivot to orbit around")

# Replace the rig's single static key with the orbit
pivot.animation_data_clear()
cam.animation_data_clear()
base_rot = pivot.rotation_euler.z
base_scale = pivot.scale.copy()
for frame, t in ((1, 0.0), (frames, 1.0)):
    pivot.rotation_euler.z = base_rot - arc + 2 * arc * t
    s = 1 + push / 2 - push * t
    pivot.scale = (base_scale.x * s, base_scale.y * s, base_scale.z * s)
    pivot.keyframe_insert("rotation_euler", index=2, frame=frame)
    pivot.keyframe_insert("scale", frame=frame)
scene.frame_start, scene.frame_end = 1, frames
if "--range" in opt:
    a, b = (int(v) for v in opt["--range"].split("-"))
    scene.frame_start, scene.frame_end = a, b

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
# Keeping the scene on the GPU between frames is faster, but heavy files (10M+ triangles) run out of memory
scene.render.use_persistent_data = opt.get("--persistent", "1") == "1"
ratio = scene.render.resolution_y / scene.render.resolution_x
scene.render.resolution_x = size
scene.render.resolution_y = round(size * ratio)
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "WEBP"
scene.render.image_settings.quality = 88
os.makedirs(out_dir, exist_ok=True)
scene.render.filepath = os.path.join(out_dir, "f_####")
bpy.ops.render.render(animation=True)
