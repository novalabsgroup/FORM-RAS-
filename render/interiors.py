"""Shared palette, room shell and output handling for the Miras room renders (ofis, salon).

Materials follow the approved bedroom: walnut, travertine, ivory boucle, bronze, light oak,
warm greige plaster and 3000 K LEDs. Coordinates are three.js style (see lib.py).
"""

import math
import os
import sys

import bpy

from lib import (
    OUT, P, animate_camera, area, box, camera, cylinder, drape, emission, glowing, mottled, pbr,
    plain, render_still, sheer, spot,
)


FLAGS = {"--draft"}


def args():
    """--key value pairs after "--"; bare flags (FLAGS) map to "1"."""
    a = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    opt, i = {}, 0
    while i < len(a):
        if a[i] in FLAGS:
            opt[a[i]] = "1"
            i += 1
        else:
            opt[a[i]] = a[i + 1] if i + 1 < len(a) else "1"
            i += 2
    return opt


def palette():
    return {
        "walnut": pbr("Walnut", "american_walnut_veneer", scale=0.8, tint=(0.66, 0.4, 0.24), rough=(0.42, 0.62), coat=0.04),
        "walnut_h": pbr("WalnutH", "american_walnut_veneer", scale=0.8, tint=(0.66, 0.4, 0.24), rough=(0.42, 0.62), coat=0.04, rotate=math.pi / 2),
        "oak": pbr("Oak", "laminate_floor_02", scale=0.45, tint=(0.95, 0.88, 0.8), rough=(0.3, 0.55), coat=0.1),
        "travertine": pbr("Travertine", "travertine009", scale=0.45, rough=(0.25, 0.45), normal=0.5),
        "plaster": pbr("Plaster", "plaster_grey_04", scale=0.5, tint=(0.62, 0.55, 0.46), rough=(0.85, 0.95), normal=0.3, solid=True),
        "ceiling": plain("Ceiling", (0.86, 0.83, 0.78), rough=0.95),
        "boucle": pbr("Boucle", "curly_teddy_natural", scale=2.2, tint=(0.78, 0.71, 0.62), rough=(0.85, 1.0), normal=1.0, sheen=0.4, solid=True),
        "linen": pbr("Linen", "rough_linen", scale=2.5, tint=(0.84, 0.8, 0.73), rough=(0.85, 1.0), sheen=0.3, solid=True),
        "taupe": pbr("Taupe", "velour_velvet", scale=3.0, tint=(0.3, 0.22, 0.16), rough=(0.55, 0.9), sheen=0.5, solid=True),
        "rust": pbr("Rust", "velour_velvet", scale=3.0, tint=(0.36, 0.16, 0.07), rough=(0.55, 0.9), sheen=0.5, solid=True),
        "leather": pbr("Leather", "brown_leather", scale=1.5, tint=(0.62, 0.42, 0.3), rough=(0.3, 0.55), coat=0.2),
        "leather_dark": pbr("LeatherDark", "brown_leather", scale=1.5, tint=(0.22, 0.15, 0.11), rough=(0.3, 0.55), coat=0.25),
        "curtain": pbr("Curtain", "rough_linen", scale=1.8, tint=(0.38, 0.31, 0.24), rough=(0.85, 1.0), sheen=0.3, solid=True),
        "sheer": sheer("Sheer", color=(0.95, 0.92, 0.86), opacity=0.5),
        "bronze": plain("Bronze", (0.55, 0.38, 0.22), rough=0.3, metal=1.0),
        "bronze_dark": plain("DarkBronze", (0.2, 0.13, 0.08), rough=0.35, metal=1.0),
        "aluminium": plain("Aluminium", (0.7, 0.7, 0.72), rough=0.35, metal=1.0),
        "black_glass": plain("BlackGlass", (0.012, 0.012, 0.014), rough=0.04, coat=1.0),
        "mirror": plain("Mirror", (0.9, 0.88, 0.85), rough=0.02, metal=1.0),
        "dark": plain("ShadowGap", (0.01, 0.008, 0.006), rough=0.8),
        "frame": plain("WindowFrame", (0.03, 0.028, 0.025), rough=0.4, metal=0.6),
        "ceramic": plain("Ceramic", (0.8, 0.76, 0.7), rough=0.35, coat=0.3),
        "ceramic_dark": plain("CeramicDark", (0.12, 0.1, 0.09), rough=0.4, coat=0.3),
        "rug": mottled("Rug", (0.74, 0.66, 0.56), (0.42, 0.33, 0.25), scale=3.0, normal=1.0),
        "led": emission("LED3000K", (1.0, 0.72, 0.45), 25.0),
        "led_soft": emission("LEDSoft", (1.0, 0.74, 0.48), 8.0),
        "downlight": emission("Downlight", (1.0, 0.85, 0.65), 12.0),
        "lamp_glow": glowing("LampShade", (0.9, 0.84, 0.74), (1.0, 0.76, 0.48), 6.0, rough=0.7),
        "books": [plain(f"Book{i}", c, rough=0.7) for i, c in enumerate(
            [(0.62, 0.56, 0.48), (0.25, 0.2, 0.16), (0.82, 0.78, 0.72), (0.4, 0.27, 0.18), (0.12, 0.13, 0.12)])],
    }


def room_shell(M, W, D, H, window=None, soffit=0.55, soffit_y=None):
    """Interior x -W..W, z -D..D, raised ceiling field at H with a lit cove around a soffit band.
    window = ("left" | "right", z0, z1) cuts a floor-to-soffit opening with frame and sheers."""
    sy = soffit_y if soffit_y is not None else H - 0.16
    box("Floor", (W * 2, 0.04, D * 2), (0, -0.02, 0), M["oak"], bev=0)
    box("CeilingField", (W * 2, 0.04, D * 2), (0, H + 0.02, 0), M["ceiling"], bev=0)
    box("WallBack", (W * 2, H, 0.1), (0, H / 2, -D - 0.05), M["plaster"], bev=0)
    box("WallFront", (W * 2, H, 0.1), (0, H / 2, D + 0.05), M["plaster"], bev=0)
    for side in ("left", "right"):
        x = -W - 0.05 if side == "left" else W + 0.05
        if window and window[0] == side:
            _, z0, z1 = window
            box(f"Wall{side}A", (0.1, H, z0 + D), (x, H / 2, (-D + z0) / 2), M["plaster"], bev=0)
            box(f"Wall{side}B", (0.1, H, D - z1), (x, H / 2, (D + z1) / 2), M["plaster"], bev=0)
            box(f"Wall{side}Top", (0.1, H - sy, z1 - z0), (x, (H + sy) / 2, (z0 + z1) / 2), M["plaster"], bev=0)
            xi = x - 0.01 if side == "right" else x + 0.01
            for zz in (z0, (z0 + z1) / 2, z1):
                box(f"Mullion{side}{zz}", (0.06, sy, 0.04), (xi, sy / 2, zz), M["frame"], bev=0.002)
            inner = -W + 0.12 if side == "left" else W - 0.12
            drape(f"Sheer{side}", (z1 - z0) * 0.42, sy - 0.03, 9, 0.035, (inner, (sy - 0.03) / 2 + 0.015, z0 + (z1 - z0) * 0.24), M["sheer"])
            for zc in (z0 - 0.05, z1 + 0.05):
                drape(f"Curtain{side}{zc}", 0.5, sy - 0.03, 4, 0.05, (inner + (0.12 if side == "left" else -0.12), (sy - 0.03) / 2 + 0.015, zc), M["curtain"])
            portal = area(f"Portal{side}", (x, sy / 2, (z0 + z1) / 2), (0, sy / 2, (z0 + z1) / 2), 0, z1 - z0, size_y=sy)
            portal.data.cycles.is_portal = True
        else:
            box(f"Wall{side}", (0.1, H, D * 2), (x, H / 2, 0), M["plaster"], bev=0)
    # Soffit band and cove LEDs
    lx, lz = W * 2 - 2 * soffit, D * 2 - 2 * soffit
    for name, size, pos, led, led_pos in (
        ("Back", (W * 2, 0.08, soffit), (0, sy + 0.04, -D + soffit / 2), (lx, 0.01, 0.02), (0, sy + 0.085, -D + soffit - 0.05)),
        ("Front", (W * 2, 0.08, soffit), (0, sy + 0.04, D - soffit / 2), (lx, 0.01, 0.02), (0, sy + 0.085, D - soffit + 0.05)),
        ("Left", (soffit, 0.08, D * 2), (-W + soffit / 2, sy + 0.04, 0), (0.02, 0.01, lz), (-W + soffit - 0.05, sy + 0.085, 0)),
        ("Right", (soffit, 0.08, D * 2), (W - soffit / 2, sy + 0.04, 0), (0.02, 0.01, lz), (W - soffit + 0.05, sy + 0.085, 0)),
    ):
        box(f"Soffit{name}", size, pos, M["ceiling"], bev=0.003)
        box(f"Cove{name}", led, led_pos, M["led"], bev=0)
    return sy


def downlights(M, spots, y, watts=45):
    for x, z in spots:
        cylinder(f"DL{x}{z}", 0.035, 0.004, (x, y - 0.001, z), M["downlight"], bev=0)
        spot(f"DLSpot{x}{z}", (x, y - 0.02, z), (x, 0, z), watts, cone_deg=60, blend=0.9)


def fluted(name, x0, x1, y0, y1, z, mat, pitch=0.045, r=0.019):
    """Vertical flutes along x at depth z (front face of a cabinet or panel)."""
    n = int((x1 - x0) / pitch)
    flute = cylinder(name, r, y1 - y0, (x0 + pitch / 2, (y0 + y1) / 2, z), mat, segments=16, bev=0)
    mod = flute.modifiers.new("Array", "ARRAY")
    mod.count = n
    mod.use_relative_offset = False
    mod.use_constant_offset = True
    mod.constant_offset_displace = (pitch, 0, 0)
    return flute


def output(opt, name, views, keys, frames_default=90, res=(1080, 960)):
    """--still <view> renders one PNG to render/out; --animate N renders WebP frames to public/frames/<name>."""
    scene = bpy.context.scene
    draft = "--draft" in opt
    w, h = res
    scene.render.resolution_x, scene.render.resolution_y = (w // 2, h // 2) if draft else (w, h)
    if "--animate" in opt:
        n = int(opt["--animate"])
        pos, target, fov = views[0]
        camera(pos, target, fov_deg=fov)
        animate_camera([(round(1 + t * (n - 1)), p, tg) for t, p, tg in keys], n)
        if "--range" in opt:
            a, b = (int(v) for v in opt["--range"].split("-"))
            scene.frame_start, scene.frame_end = a, b
        scene.render.use_persistent_data = True
        scene.cycles.adaptive_threshold = 0.012
        scene.render.image_settings.file_format = "WEBP"
        scene.render.image_settings.quality = 88
        out_dir = os.path.abspath(os.path.join(OUT, "..", "..", "public", "frames", opt.get("--frames-dir", name)))
        os.makedirs(out_dir, exist_ok=True)
        scene.render.filepath = os.path.join(out_dir, "f_####")
        bpy.ops.render.render(animation=True)
    else:
        idx = int(opt.get("--view", "0"))
        pos, target, fov = views[idx]
        camera(pos, target, fov_deg=fov)
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, f"{name}.blend"))
        render_still(os.path.join(OUT, f"{opt.get('--out', name + '_' + str(idx))}.png"))
