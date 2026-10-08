"""Luxury bedroom for the Miras hero, rendered in Cycles.

Run:  blender -b --factory-startup -P render/bedroom.py -- [--samples N] [--out name] [--draft]
Layout is in three.js coordinates (see lib.py), matching the web hero scene.
"""

import math
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(__file__))
from lib import (  # noqa: E402
    OUT, area, array, box, camera, cushion, cylinder, drape, emission, glowing, import_model,
    pbr, plain, point, render_still, reset, setup_render, sheer, sphere, sun, world_hdri,
)

args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
SAMPLES = int(args[args.index("--samples") + 1]) if "--samples" in args else 256
NAME = args[args.index("--out") + 1] if "--out" in args else "bedroom_still"
DRAFT = "--draft" in args

W, D, H = 2.6, 2.1, 3.0
BED_X = 0.2

reset()
setup_render(samples=SAMPLES, width=960 if DRAFT else 1920, height=540 if DRAFT else 1080)
bpy.context.scene.view_settings.exposure = -0.35
world_hdri("belfast_sunset_puresky", strength=0.9, rotation=math.radians(200))

# ------------------------------------------------------------------ materials
M = {
    "walnut": pbr("Walnut", "american_walnut_veneer", scale=0.9, tint=(0.62, 0.42, 0.28), rough=(0.25, 0.55), coat=0.25),
    "walnut_h": pbr("WalnutH", "american_walnut_veneer", scale=0.9, tint=(0.62, 0.42, 0.28), rough=(0.25, 0.55), coat=0.25, rotate=math.pi / 2),
    "floor": pbr("Parquet", "herringbone_parquet", scale=0.45, rough=(0.2, 0.6), coat=0.15),
    "marble": pbr("Marble", "marble_01", scale=0.8, rough=(0.05, 0.2), coat=0.6),
    "plaster": pbr("Plaster", "plaster_grey_04", scale=0.6, tint=(0.56, 0.47, 0.38), rough=(0.8, 0.95), normal=0.4, solid=True),
    "ceiling": plain("Ceiling", (0.88, 0.85, 0.8), rough=0.95),
    "boucle": pbr("Boucle", "wool_boucle", scale=3.0, tint=(0.6, 0.5, 0.4), rough=(0.8, 1.0), sheen=0.6, solid=True),
    "velvet": pbr("Velvet", "velour_velvet", scale=3.0, tint=(0.075, 0.035, 0.018), rough=(0.5, 0.9), sheen=0.35, solid=True),
    "linen": pbr("Linen", "rough_linen", scale=2.5, tint=(0.8, 0.76, 0.7), rough=(0.8, 1.0), sheen=0.5, solid=True),
    "linen_sand": pbr("LinenSand", "rough_linen", scale=2.5, tint=(0.52, 0.42, 0.32), rough=(0.8, 1.0), sheen=0.5, solid=True),
    "leather": pbr("Leather", "brown_leather", scale=1.5, tint=(1.0, 0.8, 0.65), rough=(0.3, 0.6), coat=0.2),
    "leather_cream": pbr("LeatherCream", "leather_white", scale=1.5, tint=(0.62, 0.52, 0.42), rough=(0.35, 0.6), solid=True),
    "rug": pbr("Rug", "wool_boucle", scale=5.0, tint=(0.5, 0.42, 0.34), rough=(0.9, 1.0), sheen=0.4, solid=True),
    "rug_border": pbr("RugBorder", "wool_boucle", scale=5.0, tint=(0.18, 0.13, 0.1), rough=(0.9, 1.0), sheen=0.4, solid=True),
    "drape": pbr("Drape", "velour_velvet", scale=2.0, tint=(0.3, 0.22, 0.16), rough=(0.5, 0.9), sheen=1.0, solid=True),
    "brass": plain("Brass", (0.83, 0.64, 0.38), rough=0.22, metal=1.0),
    "black_metal": plain("BlackMetal", (0.03, 0.025, 0.02), rough=0.35, metal=0.8),
    "dark": plain("ShadowGap", (0.012, 0.008, 0.006), rough=0.8),
    "bronze_glass": plain("BronzeGlass", (0.92, 0.82, 0.68), rough=0.02, transmission=1.0, ior=1.3),
    "globe": glowing("OpalGlobe", (0.95, 0.9, 0.82), (1.0, 0.78, 0.5), 6.0),
    "led": emission("LED", (1.0, 0.76, 0.48), 30.0),
    "cove": emission("Cove", (1.0, 0.8, 0.56), 18.0),
    "sheer": sheer("Sheer"),
    "book_a": plain("BookA", (0.18, 0.22, 0.25), rough=0.7),
    "book_b": plain("BookB", (0.66, 0.58, 0.48), rough=0.7),
    "book_c": plain("BookC", (0.36, 0.22, 0.14), rough=0.7),
    "ceramic": plain("Ceramic", (0.86, 0.82, 0.76), rough=0.35, coat=0.3),
}
garment_colors = [(0.6, 0.52, 0.43), (0.2, 0.14, 0.1), (0.78, 0.74, 0.68), (0.05, 0.04, 0.035), (0.36, 0.28, 0.21), (0.5, 0.4, 0.3)]
G = [pbr(f"Garment{i}", "rough_linen", scale=3, tint=c, rough=(0.8, 1.0), sheen=0.6, solid=True) for i, c in enumerate(garment_colors)]

# ---------------------------------------------------------------------- shell
box("Floor", (W * 2, 0.04, D * 2), (0, -0.02, 0), M["floor"], bev=0)
box("Ceiling", (W * 2, 0.04, D * 2), (0, H + 0.02, 0), M["ceiling"], bev=0)
box("WallBack", (W * 2, H, 0.1), (0, H / 2, -D - 0.05), M["plaster"], bev=0)
box("WallFront", (W * 2, H, 0.1), (0, H / 2, D + 0.05), M["plaster"], bev=0)
box("WallLeft", (0.1, H, D * 2), (-W - 0.05, H / 2, 0), M["plaster"], bev=0)
# Right wall with a window opening: z -1.85..1.15, y 0.2..2.7
WIN = (-1.85, 1.15, 0.2, 2.7)
box("WallRightBelow", (0.1, WIN[2], D * 2), (W + 0.05, WIN[2] / 2, 0), M["plaster"], bev=0)
box("WallRightAbove", (0.1, H - WIN[3], D * 2), (W + 0.05, (H + WIN[3]) / 2, 0), M["plaster"], bev=0)
box("WallRightBack", (0.1, H, WIN[0] + D), (W + 0.05, H / 2, (-D + WIN[0]) / 2), M["plaster"], bev=0)
box("WallRightFront", (0.1, H, D - WIN[1]), (W + 0.05, H / 2, (D + WIN[1]) / 2), M["plaster"], bev=0)
for z in (-1.85, -0.85, 0.15, 1.15):
    box(f"Mullion{z}", (0.06, WIN[3] - WIN[2], 0.04), (W + 0.05, (WIN[2] + WIN[3]) / 2, z), M["black_metal"])
box("Transom", (0.06, 0.04, WIN[1] - WIN[0]), (W + 0.05, 1.45, (WIN[0] + WIN[1]) / 2), M["black_metal"])
box("Sill", (0.16, 0.03, WIN[1] - WIN[0] + 0.1), (W - 0.02, WIN[2], (WIN[0] + WIN[1]) / 2), M["marble"])

# Tray ceiling with a warm cove
cove = 0.42
for name, size, pos in (
    ("CoveBack", (W * 2, 0.14, cove), (0, H - 0.07, -D + cove / 2)),
    ("CoveFront", (W * 2, 0.14, cove), (0, H - 0.07, D - cove / 2)),
    ("CoveLeft", (cove, 0.14, D * 2), (-W + cove / 2, H - 0.07, 0)),
    ("CoveRight", (cove, 0.14, D * 2), (W - cove / 2, H - 0.07, 0)),
):
    box(name, size, pos, M["ceiling"], bev=0.005)
for name, size, pos in (
    ("CoveLedBack", (W * 2 - 2 * cove, 0.01, 0.02), (0, H - 0.005, -D + cove - 0.02)),
    ("CoveLedFront", (W * 2 - 2 * cove, 0.01, 0.02), (0, H - 0.005, D - cove + 0.02)),
    ("CoveLedLeft", (0.02, 0.01, D * 2 - 2 * cove), (-W + cove - 0.02, H - 0.005, 0)),
    ("CoveLedRight", (0.02, 0.01, D * 2 - 2 * cove), (W - cove + 0.02, H - 0.005, 0)),
):
    box(name, size, pos, M["cove"], bev=0)
box("Skirting", (W * 2, 0.08, 0.015), (0, 0.04, -D + 0.008), M["dark"], bev=0)

# Window dressing
drape("Sheer", 3.6, H - 0.16, 14, 0.035, (W - 0.16, (H - 0.16) / 2, -0.35), M["sheer"])
for z in (-1.85, 1.15):
    drape(f"Drape{z}", 0.62, H - 0.16, 3, 0.05, (W - 0.27, (H - 0.16) / 2, z), M["drape"])
cylinder("CurtainRod", 0.012, 3.9, (W - 0.22, H - 0.2, -0.35), M["brass"], rot3=(math.pi / 2, 0, 0))

# ------------------------------------------------------------ feature wall
fl_from, fl_to, pitch = -1.55, 1.95, 0.062
box("FluteBacking", (fl_to - fl_from, H, 0.03), ((fl_from + fl_to) / 2, H / 2, -D + 0.015), M["dark"], bev=0)
flute = cylinder("Flute", 0.026, H - 0.14, (fl_from + pitch / 2, (H - 0.14) / 2, -D + 0.036), M["walnut"], segments=24, bev=0)
array(flute, int((fl_to - fl_from) / pitch), (pitch, 0, 0))
for x in (fl_from, fl_to):
    box(f"Inlay{x}", (0.018, H, 0.07), (x, H / 2, -D + 0.035), M["brass"], bev=0.002)
box("WallWash", (fl_to - fl_from, 0.01, 0.02), ((fl_from + fl_to) / 2, H - 0.16, -D + 0.12), M["led"], bev=0)

# ---------------------------------------------------------------- headboard
hb_z = -D + 0.15
channel = cushion("HeadboardChannel", (0.33, 1.36, 0.16), (BED_X - 3.5 * 0.335, 1.03, hb_z), M["boucle"], round_=0.4, wrinkle=0.003)
array(channel, 8, (0.335, 0, 0))
box("HeadboardCap", (2.72, 0.022, 0.2), (BED_X, 1.72, hb_z), M["brass"], bev=0.003)
box("HeadboardHalo", (2.6, 0.01, 0.01), (BED_X, 1.74, -D + 0.06), M["led"], bev=0)

# ---------------------------------------------------------------------- bed
box("Plinth", (2.0, 0.06, 2.1), (BED_X, 0.03, -0.75), M["dark"], bev=0)
box("PlinthLed", (2.1, 0.006, 0.01), (BED_X, 0.058, 0.33), M["led"], bev=0)
cushion("BedFrame", (2.2, 0.36, 2.3), (BED_X, 0.24, -0.71), M["boucle"], round_=0.18, wrinkle=0.002)
cushion("Mattress", (2.06, 0.24, 2.18), (BED_X, 0.54, -0.74), M["linen"], round_=0.3, wrinkle=0.002)
cushion("Duvet", (2.18, 0.09, 1.6), (BED_X, 0.705, -0.22), M["linen"], round_=0.45, wrinkle=0.018, seed=1)
cushion("DuvetFold", (2.18, 0.06, 0.28), (BED_X, 0.76, -0.95), M["linen"], round_=0.45, wrinkle=0.01)
cushion("DuvetDrop", (2.18, 0.32, 0.06), (BED_X, 0.56, 0.6), M["linen"], round_=0.45, wrinkle=0.012)
cushion("Throw", (2.22, 0.05, 0.52), (BED_X, 0.765, 0.18), M["velvet"], round_=0.45, wrinkle=0.01)
cushion("ThrowDrop", (2.22, 0.28, 0.045), (BED_X, 0.62, 0.45), M["velvet"], rot3=(0.06, 0, 0), round_=0.45, wrinkle=0.008)
for s in (-1, 1):
    cushion(f"Euro{s}", (0.8, 0.66, 0.2), (BED_X + s * 0.46, 1.0, -1.72), M["linen"], rot3=(-0.2, 0, 0), round_=0.48, wrinkle=0.012)
    cushion(f"Sleeping{s}", (0.74, 0.46, 0.17), (BED_X + s * 0.42, 0.88, -1.52), M["linen_sand"], rot3=(-0.32, 0, 0), round_=0.48, wrinkle=0.01)
import_model("throw_pillows_01", (BED_X, 0.79, -1.32), rot_y=0.0, scale=0.92, material=M["velvet"])
cylinder("Bolster", 0.1, 0.95, (BED_X, 0.83, -1.14), M["velvet"], rot3=(0, 0, math.pi / 2), bev=0.02)

# -------------------------------------------------------------------- bench
for part in (("BenchTop", (1.6, 0.14, 0.48), (BED_X, 0.45, 0.88)),):
    cushion(part[0], part[1], part[2], M["leather_cream"], round_=0.28, wrinkle=0.002)
for x in (-0.65, 0.65):
    for z in (-0.18, 0.18):
        cylinder(f"BenchLeg{x}{z}", 0.012, 0.38, (BED_X + x, 0.19, 0.88 + z), M["brass"], segments=16, bev=0)
    box(f"BenchSled{x}", (0.024, 0.024, 0.4), (BED_X + x, 0.012, 0.88), M["brass"], bev=0.004)

# --------------------------------------------------------------- nightstands
def nightstand(x, side):
    z = -1.8
    box(f"NS{side}", (0.6, 0.36, 0.45), (x, 0.42, z), M["walnut_h"], bev=0.008)
    box(f"NS{side}Top", (0.62, 0.025, 0.47), (x, 0.613, z), M["marble"], bev=0.004)
    box(f"NS{side}Reveal", (0.56, 0.006, 0.004), (x, 0.42, z + 0.226), M["dark"], bev=0)
    box(f"NS{side}Pull", (0.18, 0.012, 0.02), (x, 0.52, z + 0.235), M["brass"], bev=0.003)
    box(f"NS{side}Glow", (0.56, 0.006, 0.01), (x, 0.238, z + 0.15), M["led"], bev=0)
    for dx, dz, y, r in ((0, 0.05, 1.4, 0.1), (0.13, 0.14, 1.62, 0.075), (-0.11, 0.15, 1.82, 0.062)):
        sphere(f"Globe{side}{y}", r, (x + dx, y, z + dz), M["globe"])
        cylinder(f"GlobeCap{side}{y}", 0.018, 0.04, (x + dx, y + r + 0.012, z + dz), M["brass"], segments=24)
        cylinder(f"GlobeRod{side}{y}", 0.004, H - y - r, (x + dx, (H + y + r) / 2, z + dz), M["brass"], segments=8, bev=0)
    point(f"GlobeLight{side}", (x, 1.5, z + 0.1), 18, radius=0.1)
    if side == "L":
        box("BookL1", (0.24, 0.035, 0.17), (x - 0.12, 0.643, z), M["book_a"], bev=0.003)
        box("BookL2", (0.22, 0.03, 0.16), (x - 0.12, 0.676, z), M["book_b"], rot3=(0, 0.15, 0), bev=0.003)
        import_model("ceramic_vase_01", (x + 0.14, 0.626, z - 0.04), scale=0.75)
    else:
        import_model("ceramic_vase_03", (x + 0.12, 0.626, z - 0.05), scale=0.9)
        box("BookR1", (0.2, 0.03, 0.15), (x - 0.12, 0.641, z + 0.03), M["book_c"], rot3=(0, -0.2, 0), bev=0.003)


nightstand(BED_X - 1.5, "L")
nightstand(BED_X + 1.5, "R")

# ------------------------------------------------------------------- wardrobe
x0, depth, z0, bay, bays, height = -W, 0.65, -2.0, 0.58, 5, 2.8
cx, front = x0 + depth / 2, x0 + depth
zc = z0 + bay * bays / 2
box("WardrobeBack", (0.02, height, bay * bays), (x0 + 0.01, height / 2, zc), M["walnut"], bev=0)
box("WardrobeTop", (depth, 0.04, bay * bays), (cx, height - 0.02, zc), M["walnut"], bev=0.003)
box("WardrobePlinth", (depth, 0.1, bay * bays), (cx, 0.05, zc), M["dark"], bev=0)
for i in range(bays + 1):
    box(f"WardrobeSide{i}", (depth - 0.02, height, 0.025), (cx, height / 2, z0 + i * bay), M["walnut"], bev=0.003)
for i in range(bays):
    z = z0 + bay / 2 + i * bay
    box(f"WardrobeLed{i}", (0.012, 0.012, bay - 0.06), (front - 0.06, height - 0.08, z), M["led"], bev=0)
    if i in (0, 3):
        for y in (0.5, 1.0, 1.5, 2.0):
            box(f"Shelf{i}{y}", (depth - 0.08, 0.025, bay - 0.04), (cx, y, z), M["walnut"], bev=0.002)
        for k, y in enumerate((0.5, 1.0, 1.5)):
            if i == 0:
                for s in range(3):
                    cushion(f"Knit{i}{k}{s}", (0.3, 0.05, 0.36), (cx + 0.02, y + 0.04 + s * 0.052, z), G[(k + s) % len(G)], round_=0.4, wrinkle=0.003)
            else:
                cushion(f"Bag{k}", (0.24, 0.22, 0.32), (cx + 0.02, y + 0.125, z), M["leather"] if k % 2 else M["leather_cream"], round_=0.2, wrinkle=0)
    else:
        cylinder(f"Rail{i}", 0.011, bay - 0.04, (cx, 2.35, z), M["brass"], rot3=(math.pi / 2, 0, 0), segments=16)
        for k in range(6):
            length = 0.85 + ((k * 7) % 3) * 0.1 + (0.5 if i == 4 else 0)
            cushion(
                f"Garment{i}{k}", (0.46, length, 0.03), (cx, 2.32 - length / 2, z - bay / 2 + 0.07 + k * 0.088),
                G[(k + i) % len(G)], rot3=(0, (0.06 if k % 2 else -0.06), 0), round_=0.4, wrinkle=0.01,
            )
    box(f"Door{i}", (0.012, height - 0.16, bay - 0.03), (front + 0.012, height / 2 + 0.02, z), M["bronze_glass"], bev=0)
    for s in (-1, 1):
        box(f"DoorStile{i}{s}", (0.024, height - 0.14, 0.018), (front + 0.012, height / 2 + 0.02, z + s * (bay / 2 - 0.016)), M["brass"], bev=0.002)
        box(f"DoorRail{i}{s}", (0.024, 0.018, bay - 0.03), (front + 0.012, height / 2 + 0.02 + s * (height - 0.16) / 2, z), M["brass"], bev=0.002)
    box(f"DoorPull{i}", (0.02, 1.1, 0.02), (front + 0.042, 1.25, z + (-1 if i % 2 else 1) * (bay / 2 - 0.06)), M["brass"], bev=0.003)
point("WardrobeLightA", (-2.2, 2.3, -1.3), 70, radius=0.2)
point("WardrobeLightB", (-2.2, 2.3, 0.2), 70, radius=0.2)

# ------------------------------------------------------------ reading corner
import_model("mid_century_lounge_chair", (1.75, 0, 0.95), rot_y=math.radians(-130))
import_model("side_table_01", (2.2, 0, 0.35), rot_y=math.radians(90))
import_model("brass_vase_01", (2.28, 0, -1.25))
import_model("potted_plant_02", (-2.15, 0, 1.6), rot_y=0.6)
cylinder("LampBase", 0.15, 0.025, (2.3, 0.012, -0.35), M["marble"])
cylinder("LampPole", 0.011, 1.5, (2.3, 0.77, -0.35), M["brass"], segments=16, bev=0)
cylinder("LampShade", 0.2, 0.3, (2.3, 1.6, -0.35), M["leather_cream"], r2=0.23, caps=False, bev=0)
point("FloorLamp", (2.3, 1.55, -0.35), 30, radius=0.08)

# ---------------------------------------------------------------------- rug
box("RugBorder", (3.6, 0.01, 3.0), (BED_X + 0.1, 0.005, -0.2), M["rug_border"], bev=0.004)
box("Rug", (3.42, 0.014, 2.82), (BED_X + 0.1, 0.007, -0.2), M["rug"], bev=0.004)

# ------------------------------------------------------------------- lighting
# Low evening sun through the window, plus soft fill bouncing off the ceiling
sun("Sun", (-0.85, -0.32, 0.25), 3.5, color=(1.0, 0.72, 0.48), angle_deg=2.0)
area("WindowFill", (W - 0.05, 1.45, -0.35), (0, 1.2, -0.35), 120, 3.0, color=(1.0, 0.9, 0.8), size_y=2.4)
area("HaloFill", (BED_X, 1.8, -1.85), (BED_X, 2.6, -1.9), 40, 2.4, size_y=0.05)
area("Ambient", (0, H - 0.05, 0.3), (0, 0, 0.3), 60, 3.0, color=(1.0, 0.85, 0.7), size_y=2.4)

# --------------------------------------------------------------------- camera
camera((1.95, 1.65, 1.95), (-0.7, 0.9, -1.25), fov_deg=52)

bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "bedroom.blend"))
render_still(os.path.join(OUT, f"{NAME}.png"))
