"""Render a client-supplied .blend with its own camera and lights, on the GPU.

blender -b <file.blend> -P render/render_user_scene.py -- --out <path> [--size 1600] [--samples 256]
Only render settings are overridden; the scene itself is left untouched.
"""
import os
import sys

import bpy

args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
opt = {args[i]: args[i + 1] for i in range(0, len(args) - 1, 2)}
out = os.path.abspath(opt["--out"])
size = int(opt.get("--size", 1600))
samples = int(opt.get("--samples", 256))

scene = bpy.context.scene
scene.render.engine = "CYCLES"
prefs = bpy.context.preferences.addons["cycles"].preferences
prefs.compute_device_type = "OPTIX"
prefs.get_devices()
for dev in prefs.devices:
    dev.use = dev.type == "OPTIX"
scene.cycles.device = "GPU"
scene.cycles.samples = samples
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = 0.01
scene.cycles.use_denoising = True
scene.cycles.denoiser = "OPTIX"
ratio = scene.render.resolution_y / scene.render.resolution_x
scene.render.resolution_x = size
scene.render.resolution_y = round(size * ratio)
scene.render.resolution_percentage = 100
ext = os.path.splitext(out)[1].lower()
scene.render.image_settings.file_format = "WEBP" if ext == ".webp" else "PNG"
if ext == ".webp":
    scene.render.image_settings.quality = 90
scene.render.filepath = out
bpy.ops.render.render(write_still=True)
