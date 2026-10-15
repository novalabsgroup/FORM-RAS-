"""Executive home office for the Ofis card.

blender -b --factory-startup -P render/ofis.py -- [--view 0|1] [--draft] [--samples N]
blender -b --factory-startup -P render/ofis.py -- --animate 90 [--samples 128] [--range a-b]

Room 4.8 x 4.4 x 2.9 m: walnut library wall with a travertine centre bay (back), window with
sheers (left), walnut desk on travertine slab legs, leather executive chair, reading corner.
"""

import math
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(__file__))
from interiors import args, downlights, output, palette, room_shell  # noqa: E402
from lib import (  # noqa: E402
    area, box, cylinder, import_model, pillow, point, reset, setup_render, sphere, sun, world_hdri,
)

opt = args()
W, D, H = 2.4, 2.2, 2.9

reset()
setup_render(samples=int(opt.get("--samples", 160)))
bpy.context.scene.view_settings.exposure = 0.15
world_hdri("lakeside", strength=1.2, rotation=math.radians(-60))
M = palette()

SY = room_shell(M, W, D, H, window=("left", -0.9, 1.3))
downlights(M, [(-1.2, 1.9), (1.8, 1.9), (2.1, -0.4), (0.3, 1.9)], SY)

# ------------------------------------------------------------- library wall
X0, X1, BAY = -1.7, 2.3, 0.8
DEPTH = 0.38
ZB = -D
zc = ZB + DEPTH / 2
cx = (X0 + X1) / 2
box("LibPlinth", (X1 - X0, 0.06, DEPTH - 0.05), (cx, 0.03, zc - 0.02), M["dark"], bev=0)
box("LibBase", (X1 - X0, 0.72, DEPTH), (cx, 0.42, zc), M["walnut_h"], bev=0.003)
for k in range(int((X1 - X0) / 0.4) + 1):
    x = X0 + k * 0.4
    if X0 < x < X1:
        box(f"LibGap{k}", (0.006, 0.7, 0.004), (x, 0.42, ZB + DEPTH + 0.001), M["dark"], bev=0)
box("LibGroove", (X1 - X0, 0.012, 0.01), (cx, 0.76, ZB + DEPTH), M["dark"], bev=0)
box("LibTop", (X1 - X0 + 0.04, 0.04, DEPTH + 0.04), (cx, 0.8, zc + 0.01), M["travertine"], bev=0.003)
UY0, UY1 = 0.82, SY
box("LibBack", (X1 - X0, UY1 - UY0, 0.02), (cx, (UY0 + UY1) / 2, ZB + 0.01), M["walnut"], bev=0)
box("LibCap", (X1 - X0, 0.04, DEPTH), (cx, UY1 - 0.02, zc), M["walnut_h"], bev=0.002)
bays = int((X1 - X0) / BAY)
for k in range(bays + 1):
    box(f"LibDiv{k}", (0.03, UY1 - UY0, DEPTH - 0.02), (X0 + k * BAY, (UY0 + UY1) / 2, zc), M["walnut"], bev=0.002)

shelf_props = {
    0: [("book", 1.3), ("vase2", 1.8), ("bowl", 2.3)],
    1: [("vase4", 1.3), ("book", 1.8), ("plant", 2.3)],
    3: [("book", 1.3), ("brass", 1.8), ("book", 2.3)],
    4: [("bowl", 1.3), ("vase2", 1.8), ("book", 2.3)],
}
for k in range(bays):
    bx = X0 + BAY * (k + 0.5)
    if k == 2:
        # Centre bay: travertine back with a single lit ledge
        box("LibStone", (BAY - 0.03, UY1 - UY0, 0.02), (bx, (UY0 + UY1) / 2, ZB + 0.025), M["travertine"], bev=0)
        box("LibLedge", (BAY - 0.04, 0.03, DEPTH - 0.06), (bx, 1.62, zc), M["walnut_h"], bev=0.002)
        box("LibLedgeLed", (BAY - 0.08, 0.006, 0.01), (bx, 1.6, ZB + DEPTH - 0.05), M["led"], bev=0)
        import_model("ceramic_vase_02", (bx - 0.12, 1.635, zc), scale=1.1)
        import_model("ceramic_vase_04", (bx + 0.16, 1.635, zc), scale=0.9)
        point("LibStoneLight", (bx, 2.5, ZB + 0.25), 20, radius=0.1)
        continue
    for y in (1.3, 1.8, 2.3):
        box(f"Shelf{k}{y}", (BAY - 0.03, 0.03, DEPTH - 0.03), (bx, y, zc), M["walnut_h"], bev=0.002)
        box(f"ShelfLed{k}{y}", (BAY - 0.08, 0.006, 0.01), (bx, y - 0.02, ZB + DEPTH - 0.04), M["led"], bev=0)
    for kind, y in shelf_props.get(k, []):
        top = y + 0.015
        if kind == "book":
            import_model("book_encyclopedia_set_01", (bx - 0.27, top, zc), scale=1.0)
        elif kind == "vase2":
            import_model("ceramic_vase_02", (bx, top, zc), scale=0.8)
        elif kind == "vase4":
            import_model("ceramic_vase_04", (bx + 0.1, top, zc), scale=0.8)
        elif kind == "bowl":
            import_model("wooden_bowl_01", (bx, top, zc), scale=0.9)
        elif kind == "brass":
            import_model("brass_vase_01", (bx, top, zc), scale=0.55)
        elif kind == "plant":
            import_model("potted_plant_02", (bx, top, zc), scale=0.45)
for x in (-0.9, 1.5):
    point(f"LibFill{x}", (x, 2.0, ZB + 0.6), 12, radius=0.2)

# --------------------------------------------------------------------- desk
DX, DZ = 0.3, -0.55
box("DeskTop", (2.1, 0.05, 0.9), (DX, 0.745, DZ), M["walnut_h"], bev=0.008)
box("DeskInlay", (2.1, 0.006, 0.004), (DX, 0.732, DZ + 0.451), M["bronze"], bev=0)
for s in (-1, 1):
    box(f"DeskLeg{s}", (0.08, 0.72, 0.82), (DX + s * 0.96, 0.36, DZ), M["travertine"], bev=0.004)
box("DeskModesty", (1.8, 0.42, 0.025), (DX, 0.5, DZ + 0.3), M["walnut"], bev=0.002)
box("DeskDrawers", (0.5, 0.3, 0.7), (DX + 0.6, 0.57, DZ - 0.05), M["walnut_h"], bev=0.003)
box("DeskDrawerGap", (0.48, 0.006, 0.004), (DX + 0.6, 0.57, DZ + 0.301), M["dark"], bev=0)
box("DeskPad", (0.82, 0.006, 0.42), (DX - 0.1, 0.773, DZ - 0.1), M["leather_dark"], bev=0.002)
box("Laptop", (0.32, 0.016, 0.22), (DX - 0.15, 0.785, DZ - 0.12), M["aluminium"], rot3=(0, 0.12, 0), bev=0.006)
box("DeskBookA", (0.24, 0.035, 0.17), (DX + 0.7, 0.788, DZ + 0.1), M["books"][1], rot3=(0, -0.1, 0), bev=0.002)
box("DeskBookB", (0.22, 0.03, 0.16), (DX + 0.7, 0.82, DZ + 0.1), M["books"][2], rot3=(0, 0.08, 0), bev=0.002)
import_model("ceramic_vase_04", (DX + 0.85, 0.77, DZ - 0.25), scale=0.7)
# Bronze task lamp
lx, lz = DX - 0.82, DZ - 0.25
cylinder("LampBase", 0.085, 0.02, (lx, 0.78, lz), M["bronze_dark"], segments=32)
cylinder("LampStem", 0.008, 0.46, (lx, 1.0, lz), M["bronze"], segments=12, bev=0)
cylinder("LampShade", 0.09, 0.14, (lx, 1.25, lz), M["lamp_glow"], r2=0.12, caps=False, bev=0)
point("LampLight", (lx, 1.2, lz), 15, radius=0.05)

# ------------------------------------------------------- executive chair
CX, CZ = DX, -1.45
for k in range(5):
    a = k * 2 * math.pi / 5
    box(f"ChairLeg{k}", (0.32, 0.03, 0.05), (CX + math.sin(a) * 0.16, 0.07, CZ + math.cos(a) * 0.16), M["bronze_dark"], rot3=(0, a + math.pi / 2, 0), bev=0.008)
    sphere(f"ChairCaster{k}", 0.03, (CX + math.sin(a) * 0.31, 0.03, CZ + math.cos(a) * 0.31), M["dark"])
cylinder("ChairColumn", 0.03, 0.34, (CX, 0.25, CZ), M["bronze"], segments=24)
pillow("ChairSeat", 0.6, 0.54, 0.13, (CX, 0.5, CZ + 0.02), M["leather_dark"], rot3=(-math.pi / 2, 0, 0), wrinkle=0.004)
pillow("ChairBack", 0.58, 0.8, 0.15, (CX, 0.98, CZ - 0.27), M["leather_dark"], rot3=(-0.12, 0, 0), wrinkle=0.004)
for s in (-1, 1):
    box(f"ChairArm{s}", (0.08, 0.05, 0.42), (CX + s * 0.34, 0.69, CZ - 0.02), M["leather_dark"], bev=0.02)
    box(f"ChairArmPost{s}", (0.025, 0.17, 0.025), (CX + s * 0.32, 0.58, CZ - 0.05), M["bronze"], bev=0.004)

# --------------------------------------------------------- reading corner
import_model("modern_arm_chair_01", (1.75, 0, 0.75), rot_y=-2.214)
cylinder("SideTable", 0.22, 0.5, (2.05, 0.25, 0.0), M["travertine"], segments=64, bev=0.006)
import_model("ceramic_vase_02", (2.05, 0.5, 0.0), scale=0.7)
import_model("potted_plant_01", (-1.95, 0, 1.75), rot_y=0.4, scale=1.05)
import_model("potted_plant_02", (-1.95, 0, -1.55), rot_y=1.0, scale=1.2)

box("Rug", (3.2, 0.014, 2.6), (DX, 0.007, -0.95), M["rug"], bev=0.006)

# ------------------------------------------------------------- daylight
sun("Sun", (0.75, -0.45, -0.35), 6.0, color=(1.0, 0.82, 0.62), angle_deg=1.2)
area("WindowFill", (-W + 0.3, 1.4, 0.2), (1.0, 1.0, -0.5), 120, 1.6, color=(1.0, 0.9, 0.78), size_y=2.2)

VIEWS = [
    ((2.1, 1.5, 2.0), (-0.3, 1.0, -1.4), 58),
    ((-1.3, 1.45, 1.95), (0.8, 1.0, -1.5), 58),
]
KEYS = [(0.0, *VIEWS[0][:2]), (1.0, *VIEWS[1][:2])]
output(opt, "ofis", VIEWS, KEYS)
