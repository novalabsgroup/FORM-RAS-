"""Living and dining room for the "Salon ve Yemek Odası" card.

blender -b --factory-startup -P render/salon.py -- [--view 0|1] [--draft] [--samples N]
blender -b --factory-startup -P render/salon.py -- --animate 90 [--samples 128] [--range a-b]

Room 6.8 x 5.4 x 3.0 m. Living (left): travertine TV wall with a floating fluted walnut
console, boucle sofa, travertine coffee table, tub chair. Dining (right): walnut table on
travertine pedestals, six leather chairs, globe pendants, fluted sideboard and round mirror.
The camera pans from the living area to the dining table.
"""

import math
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(__file__))
from interiors import args, downlights, fluted, output, palette, room_shell  # noqa: E402
from lib import (  # noqa: E402
    area, array, box, cushion, cylinder, import_model, pillow, point, reset, setup_render, soften,
    sun, tub_back, world_hdri,
)

opt = args()
W, D, H = 3.4, 2.7, 3.0

reset()
setup_render(samples=int(opt.get("--samples", 160)))
bpy.context.scene.view_settings.exposure = 0.15
world_hdri("lakeside", strength=1.2, rotation=math.radians(120))
M = palette()

SY = room_shell(M, W, D, H, window=("right", -1.6, 1.4))
downlights(M, [(-2.2, 2.3), (-0.4, 2.3), (1.4, 2.3), (-2.9, -2.2), (2.9, 2.2)], SY)

# ================================================================== living
# Travertine TV wall on the left with bronze edges
box("TvWall", (0.03, SY, 3.6), (-W + 0.015, SY / 2, -0.2), M["travertine"], bev=0.001)
for z in (-2.0, 1.6):
    box(f"TvWallTrim{z}", (0.04, SY, 0.012), (-W + 0.02, SY / 2, z), M["bronze_dark"], bev=0)
box("Tv", (0.04, 0.92, 1.62), (-W + 0.05, 1.55, -0.2), M["black_glass"], bev=0.004)
# Floating walnut console, fluted front, lit from below
CON_X = -W + 0.03 + 0.21
box("Console", (0.42, 0.4, 2.6), (CON_X, 0.47, -0.2), M["walnut_h"], bev=0.003)
flute = cylinder("ConsoleFlute", 0.017, 0.36, (CON_X + 0.215, 0.47, -1.48), M["walnut"], segments=16, bev=0)
array(flute, int(2.56 / 0.042), (0, 0, 0.042))
box("ConsoleTop", (0.44, 0.025, 2.62), (CON_X, 0.682, -0.2), M["travertine"], bev=0.002)
box("ConsoleGlow", (0.02, 0.006, 2.5), (CON_X + 0.15, 0.265, -0.2), M["led"], bev=0)
import_model("ceramic_vase_02", (CON_X, 0.695, -1.15), scale=1.0)
import_model("ceramic_vase_04", (CON_X, 0.695, -0.95), scale=0.8)
import_model("wooden_bowl_01", (CON_X, 0.695, 0.75), scale=0.8)
box("ConsoleBook", (0.2, 0.035, 0.26), (CON_X, 0.712, 0.95), M["books"][1], bev=0.002)

# Boucle sofa facing the TV wall
SX, SZ = -0.9, -0.2
box("SofaPlinth", (0.85, 0.08, 2.45), (SX, 0.04, SZ), M["dark"], bev=0)
cushion("SofaBase", (0.98, 0.26, 2.6), (SX, 0.21, SZ), M["boucle"], round_=0.22, wrinkle=0.002)
cushion("SofaBack", (0.22, 0.62, 2.6), (SX + 0.38, 0.55, SZ), M["boucle"], round_=0.4, wrinkle=0.002)
for s in (-1, 1):
    cushion(f"SofaArm{s}", (0.98, 0.56, 0.22), (SX, 0.42, SZ + s * 1.19), M["boucle"], round_=0.45, wrinkle=0.002)
for k in (-1, 0, 1):
    z = SZ + k * 0.73
    cushion(f"SofaSeat{k}", (0.74, 0.17, 0.72), (SX - 0.1, 0.42, z), M["boucle"], round_=0.4, wrinkle=0.004)
    pillow(f"SofaBackCushion{k}", 0.72, 0.5, 0.2, (SX + 0.2, 0.7, z), M["boucle"], rot3=(0, math.pi / 2, -0.14), wrinkle=0.005)
pillow("ThrowRust", 0.5, 0.5, 0.16, (SX - 0.02, 0.72, SZ - 0.85), M["rust"], rot3=(0, math.pi / 2 + 0.2, -0.22), wrinkle=0.006)
pillow("ThrowTaupe", 0.48, 0.48, 0.15, (SX - 0.02, 0.72, SZ + 0.8), M["taupe"], rot3=(0, math.pi / 2 - 0.15, -0.2), wrinkle=0.006)
pillow("ThrowLinen", 0.46, 0.46, 0.15, (SX - 0.04, 0.7, SZ - 0.45), M["linen"], rot3=(0, math.pi / 2 + 0.1, -0.25), wrinkle=0.006)

# Travertine coffee table on a walnut drum
cylinder("CoffeeBase", 0.36, 0.33, (-2.15, 0.165, SZ), M["walnut"], segments=64, bev=0.004)
cylinder("CoffeeTop", 0.56, 0.06, (-2.15, 0.36, SZ), M["travertine"], segments=96, bev=0.01)
import_model("wooden_bowl_01", (-2.05, 0.39, SZ - 0.15), scale=1.0)
box("CoffeeBookA", (0.26, 0.04, 0.2), (-2.3, 0.41, SZ + 0.2), M["books"][3], rot3=(0, 0.3, 0), bev=0.002)
box("CoffeeBookB", (0.22, 0.03, 0.17), (-2.3, 0.445, SZ + 0.2), M["books"][2], rot3=(0, 0.1, 0), bev=0.002)

# Boucle tub chair in the front corner, facing the sofa
TX, TZ = -2.75, 1.45
cylinder("TubPlinth", 0.3, 0.03, (TX, 0.015, TZ), M["bronze_dark"], segments=48)
soften(cylinder("TubBody", 0.4, 0.34, (TX, 0.2, TZ), M["boucle"], segments=64, bev=0), 0.06, segments=6)
soften(cylinder("TubSeat", 0.31, 0.11, (TX, 0.42, TZ), M["boucle"], segments=64, bev=0), 0.05, segments=6)
tub_back("TubBack", 0.27, 0.41, 0.34, 0.74, 0.58, 250, (TX, 0, TZ), M["boucle"], rot_y=math.pi / 2)

box("LivingRug", (3.0, 0.014, 3.0), (-1.75, 0.007, SZ), M["rug"], bev=0.006)
import_model("potted_plant_01", (-3.0, 0, -2.3), rot_y=0.6, scale=1.2)

# ================================================================== dining
TBX, TBZ = 1.9, -0.4
box("DiningTop", (2.2, 0.05, 1.0), (TBX, 0.745, TBZ), M["walnut_h"], bev=0.012)
for s in (-1, 1):
    cylinder(f"DiningPedestal{s}", 0.15, 0.72, (TBX + s * 0.6, 0.36, TBZ), M["travertine"], r2=0.24, segments=64, bev=0.004)
for k in (-1, 0, 1):
    x = TBX + k * 0.7
    import_model("dining_chair_02", (x, 0, TBZ + 0.72), rot_y=math.pi)
    import_model("dining_chair_02", (x, 0, TBZ - 0.72), rot_y=0.0)
    # Globe pendants: rod from the soffit, light just under the globe
    import_model("modern_ceiling_lamp_01", (x, 1.42, TBZ))
    cylinder(f"PendantRod{k}", 0.005, SY - 2.58, (x, (SY + 2.58) / 2, TBZ), M["bronze_dark"], segments=8, bev=0)
    point(f"PendantLight{k}", (x, 1.6, TBZ), 30, radius=0.12)
import_model("wooden_bowl_01", (TBX, 0.77, TBZ), scale=1.1)
import_model("ceramic_vase_04", (TBX - 0.45, 0.77, TBZ + 0.05), scale=0.9)
box("DiningRug", (3.2, 0.014, 2.4), (TBX, 0.007, TBZ), M["rug"], bev=0.006)

# Fluted walnut sideboard with a round bronze mirror on the back wall
SBX0, SBX1 = 1.0, 3.0
sbx = (SBX0 + SBX1) / 2
sbz = -D + 0.225
box("SideboardPlinth", (SBX1 - SBX0 - 0.06, 0.08, 0.4), (sbx, 0.04, sbz - 0.01), M["dark"], bev=0)
box("Sideboard", (SBX1 - SBX0, 0.72, 0.45), (sbx, 0.44, sbz), M["walnut_h"], bev=0.003)
fluted("SideboardFlutes", SBX0, SBX1, 0.1, 0.78, sbz + 0.225, M["walnut"])
box("SideboardTop", (SBX1 - SBX0 + 0.04, 0.04, 0.48), (sbx, 0.82, sbz + 0.01), M["travertine"], bev=0.003)
cylinder("MirrorFrame", 0.6, 0.03, (sbx, 1.78, -D + 0.02), M["bronze"], segments=96, rot3=(math.pi / 2, 0, 0), bev=0.004)
cylinder("Mirror", 0.565, 0.034, (sbx, 1.78, -D + 0.022), M["mirror"], segments=96, rot3=(math.pi / 2, 0, 0), bev=0)
import_model("potted_plant_02", (sbx - 0.65, 0.84, sbz), rot_y=0.8, scale=0.55)
import_model("brass_vase_01", (sbx + 0.6, 0.84, sbz), scale=0.6)

# ================================================================ daylight
sun("Sun", (-0.75, -0.5, -0.3), 6.0, color=(1.0, 0.82, 0.62), angle_deg=1.2)
area("WindowFill", (W - 0.3, 1.5, -0.1), (-1.0, 1.0, -0.5), 140, 1.8, color=(1.0, 0.9, 0.78), size_y=2.4)

VIEWS = [
    ((-1.3, 1.5, 2.45), (-2.7, 0.95, -0.9), 62),
    ((0.9, 1.5, 2.45), (2.3, 0.95, -1.2), 62),
]
KEYS = [(0.0, *VIEWS[0][:2]), (1.0, *VIEWS[1][:2])]
output(opt, "salon", VIEWS, KEYS)
