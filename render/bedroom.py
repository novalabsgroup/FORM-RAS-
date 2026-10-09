"""Approved Miras bedroom (reference: Desktop/غرفة نوم), rebuilt for Cycles.

Run:  blender -b --factory-startup -P render/bedroom.py -- [--samples N] [--out name] [--draft] [--view main|front|dresser]
Coordinates are three.js style (y up, z toward the viewer), metres. Room envelope 5.0 x 5.6 x 2.88 m:
back wall z=-2.8 (bed + feature wall), right wall x=+2.5 (wardrobe + window), left wall x=-2.5 (door + dresser).
"""

import math
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(__file__))
from lib import (  # noqa: E402
    OUT, P, animate_camera, area, box, fringe, pillow, camera, cloth_drop, cushion, cylinder, drape, emission, extrude_profile, glowing,
    import_model, mottled, pbr, plain, point, render_still, reset, rounded_rect, setup_render, sheer,
    soften, spot, stadium, sun, tub_back, world_hdri,
)

args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def opt(key, default):
    return args[args.index(key) + 1] if key in args else default


SAMPLES = int(opt("--samples", 256))
VIEW = opt("--view", "main")
NAME = opt("--out", f"bedroom_{VIEW}")
DRAFT = "--draft" in args
FRAMES = int(opt("--animate", 0))  # >0 renders the hero camera path as a WebP sequence
FRAME_RANGE = opt("--range", None)  # e.g. "1-24" to render part of the path
FRAMES_DIR = opt("--frames-dir", "bedroom")  # folder under public/frames
RES = [int(v) for v in opt("--res", "1920x1080").split("x")]

W, D, H = 2.5, 2.8, 2.88   # half width, half depth, height of the raised ceiling field
SOFFIT_Y, SOFFIT_W = 2.72, 0.6

reset()
setup_render(samples=SAMPLES, width=960 if DRAFT else 1920, height=540 if DRAFT else 1080)
bpy.context.scene.view_settings.exposure = 0.25
world_hdri("lakeside", strength=1.5, rotation=math.radians(110))

# ------------------------------------------------------------------ materials
# Tints are linear RGB.
M = {
    "walnut": pbr("Walnut", "american_walnut_veneer", scale=0.8, tint=(0.66, 0.4, 0.24), rough=(0.42, 0.62), coat=0.04),
    "walnut_h": pbr("WalnutH", "american_walnut_veneer", scale=0.8, tint=(0.66, 0.4, 0.24), rough=(0.42, 0.62), coat=0.04, rotate=math.pi / 2),
    "oak": pbr("Oak", "laminate_floor_02", scale=0.45, tint=(1.05, 1.0, 0.95), rough=(0.25, 0.55), coat=0.1),
    "travertine": pbr("Travertine", "travertine009", scale=0.45, rough=(0.25, 0.45), normal=0.5),
    "plaster": pbr("Plaster", "plaster_grey_04", scale=0.5, tint=(0.66, 0.59, 0.5), rough=(0.85, 0.95), normal=0.3, solid=True),
    "ceiling": plain("Ceiling", (0.86, 0.83, 0.78), rough=0.95),
    "boucle": pbr("Boucle", "curly_teddy_natural", scale=2.2, tint=(0.78, 0.71, 0.62), rough=(0.85, 1.0), normal=1.0, sheen=0.4, solid=True),
    "linen": pbr("Linen", "rough_linen", scale=2.5, tint=(0.84, 0.8, 0.73), rough=(0.85, 1.0), sheen=0.3, solid=True),
    "sheet": pbr("Sheet", "rough_linen", scale=3.0, tint=(0.9, 0.88, 0.84), rough=(0.85, 1.0), sheen=0.3, solid=True),
    "taupe": pbr("Taupe", "velour_velvet", scale=3.0, tint=(0.3, 0.22, 0.16), rough=(0.55, 0.9), sheen=0.5, solid=True),
    "taupe_linen": pbr("TaupeLinen", "rough_linen", scale=2.5, tint=(0.36, 0.28, 0.21), rough=(0.85, 1.0), sheen=0.3, solid=True),
    "knit": pbr("Knit", "knitted_fleece", scale=2.5, tint=(0.2, 0.14, 0.1), rough=(0.85, 1.0), normal=1.2, sheen=0.4, solid=True),
    "curtain": pbr("Curtain", "rough_linen", scale=1.8, tint=(0.38, 0.31, 0.24), rough=(0.85, 1.0), sheen=0.3, solid=True),
    "sheer": sheer("Sheer", color=(0.95, 0.92, 0.86), opacity=0.5),
    "lacquer": plain("TaupeLacquer", (0.42, 0.36, 0.3), rough=0.55),
    "bronze": plain("Bronze", (0.55, 0.38, 0.22), rough=0.3, metal=1.0),
    "bronze_dark": plain("DarkBronze", (0.2, 0.13, 0.08), rough=0.35, metal=1.0),
    "mirror": plain("Mirror", (0.9, 0.88, 0.85), rough=0.02, metal=1.0),
    "glass": plain("Glass", (1.0, 1.0, 1.0), rough=0.0, transmission=1.0, ior=1.45),
    "smoked": plain("SmokedGlass", (0.85, 0.75, 0.62), rough=0.05, transmission=1.0, ior=1.45),
    "dark": plain("ShadowGap", (0.01, 0.008, 0.006), rough=0.8),
    "frame": plain("WindowFrame", (0.03, 0.028, 0.025), rough=0.4, metal=0.6),
    "rug": mottled("Rug", (0.76, 0.68, 0.57), (0.4, 0.31, 0.23), scale=3.0, normal=1.0),
    "led": emission("LED3000K", (1.0, 0.72, 0.45), 25.0),
    "led_soft": emission("LEDSoft", (1.0, 0.74, 0.48), 8.0),
    "tube": glowing("TubeDiffuser", (0.95, 0.9, 0.82), (1.0, 0.75, 0.45), 18.0),
    "spot_disc": emission("Downlight", (1.0, 0.85, 0.65), 12.0),
    "ceramic": plain("Ceramic", (0.8, 0.76, 0.7), rough=0.35, coat=0.3),
    "book_a": plain("BookA", (0.62, 0.56, 0.48), rough=0.7),
    "book_b": plain("BookB", (0.25, 0.2, 0.16), rough=0.7),
    "book_c": plain("BookC", (0.82, 0.78, 0.72), rough=0.7),
}

# ---------------------------------------------------------------------- shell
box("Floor", (W * 2, 0.04, D * 2), (0, -0.02, 0), M["oak"], bev=0)
box("CeilingField", (W * 2, 0.04, D * 2), (0, H + 0.02, 0), M["ceiling"], bev=0)
box("WallBack", (W * 2, H, 0.1), (0, H / 2, -D - 0.05), M["plaster"], bev=0)
box("WallFront", (W * 2, H, 0.1), (0, H / 2, D + 0.05), M["plaster"], bev=0)
box("WallLeft", (0.1, H, D * 2), (-W - 0.05, H / 2, 0), M["plaster"], bev=0)
WIN_Z0, WIN_Z1, WIN_TOP = 0.95, 2.75, SOFFIT_Y
box("WallRight", (0.1, H, WIN_Z0 + D), (W + 0.05, H / 2, (-D + WIN_Z0) / 2), M["plaster"], bev=0)
box("WallRightFront", (0.1, H, D - WIN_Z1), (W + 0.05, H / 2, (D + WIN_Z1) / 2), M["plaster"], bev=0)
box("WallRightAbove", (0.1, H - WIN_TOP, WIN_Z1 - WIN_Z0), (W + 0.05, (H + WIN_TOP) / 2, (WIN_Z0 + WIN_Z1) / 2), M["plaster"], bev=0)

# Soffit band with a cove: LED on top of the band behind a small upstand, washing the raised centre
LED_LEN_X = W * 2 - 2 * SOFFIT_W
LED_LEN_Z = D * 2 - 2 * SOFFIT_W
for name, size, pos, lip, lip_pos, led, led_pos in (
    ("Back", (W * 2, 0.08, SOFFIT_W), (0, SOFFIT_Y + 0.04, -D + SOFFIT_W / 2),
     (LED_LEN_X, 0.05, 0.02), (0, SOFFIT_Y + 0.105, -D + SOFFIT_W - 0.01),
     (LED_LEN_X, 0.01, 0.02), (0, SOFFIT_Y + 0.085, -D + SOFFIT_W - 0.05)),
    ("Front", (W * 2, 0.08, SOFFIT_W), (0, SOFFIT_Y + 0.04, D - SOFFIT_W / 2),
     (LED_LEN_X, 0.05, 0.02), (0, SOFFIT_Y + 0.105, D - SOFFIT_W + 0.01),
     (LED_LEN_X, 0.01, 0.02), (0, SOFFIT_Y + 0.085, D - SOFFIT_W + 0.05)),
    ("Left", (SOFFIT_W, 0.08, D * 2), (-W + SOFFIT_W / 2, SOFFIT_Y + 0.04, 0),
     (0.02, 0.05, LED_LEN_Z), (-W + SOFFIT_W - 0.01, SOFFIT_Y + 0.105, 0),
     (0.02, 0.01, LED_LEN_Z), (-W + SOFFIT_W - 0.05, SOFFIT_Y + 0.085, 0)),
    ("Right", (SOFFIT_W, 0.08, D * 2), (W - SOFFIT_W / 2, SOFFIT_Y + 0.04, 0),
     (0.02, 0.05, LED_LEN_Z), (W - SOFFIT_W + 0.01, SOFFIT_Y + 0.105, 0),
     (0.02, 0.01, LED_LEN_Z), (W - SOFFIT_W + 0.05, SOFFIT_Y + 0.085, 0)),
):
    box(f"Soffit{name}", size, pos, M["ceiling"], bev=0.003)
    box(f"SoffitLip{name}", lip, lip_pos, M["ceiling"], bev=0)
    box(f"Cove{name}", led, led_pos, M["led"], bev=0)

# Downlights in the soffit; two of them graze the travertine
DOWNLIGHTS = [(-0.55, -2.5), (0.55, -2.5), (-2.2, -0.6), (-2.2, 1.2), (0.0, 2.5), (-1.6, 2.5), (1.6, 2.5), (2.2, 1.85)]
for x, z in DOWNLIGHTS:
    cylinder(f"Downlight{x}{z}", 0.035, 0.004, (x, SOFFIT_Y - 0.001, z), M["spot_disc"], bev=0)
spot("StoneWashL", (-0.55, SOFFIT_Y - 0.02, -2.5), (-0.55, 1.1, -2.78), 90, cone_deg=42, blend=0.85)
spot("StoneWashR", (0.55, SOFFIT_Y - 0.02, -2.5), (0.55, 1.1, -2.78), 90, cone_deg=42, blend=0.85)
for x, z in DOWNLIGHTS[2:]:
    spot(f"Down{x}{z}", (x, SOFFIT_Y - 0.02, z), (x, 0, z), 45, cone_deg=60, blend=0.9)

box("SkirtingLeft", (0.012, 0.08, D * 2), (-W + 0.006, 0.04, 0), M["walnut_h"], bev=0.002)
box("SkirtingFront", (W * 2, 0.08, 0.012), (0, 0.04, D - 0.006), M["walnut_h"], bev=0.002)

# --------------------------------------------------------------- feature wall
FZ = -D
for side in (-1, 1):
    x0, x1 = side * 1.0, side * 2.1
    box(f"WalnutPanel{side}", (abs(x1 - x0), SOFFIT_Y, 0.04), ((x0 + x1) / 2, SOFFIT_Y / 2, FZ + 0.02), M["walnut"], bev=0.002)
    for x in (x0, side * 1.55, x1):
        box(f"Trim{side}{x}", (0.012, SOFFIT_Y, 0.046), (x, SOFFIT_Y / 2, FZ + 0.023), M["bronze_dark"], bev=0.001)
box("TravertinePanel", (2.0, SOFFIT_Y, 0.03), (0, SOFFIT_Y / 2, FZ + 0.015), M["travertine"], bev=0.001)
for x in (-0.94, 0.94):
    box(f"StoneInlay{x}", (0.008, SOFFIT_Y, 0.032), (x, SOFFIT_Y / 2, FZ + 0.016), M["bronze"], bev=0)

# ------------------------------------------------------------------------ bed
BED_Z = -1.55
extrude_profile("Headboard", rounded_rect(2.1, 1.25, r_top=0.18), 0.12, (0, 0.0, FZ + 0.1), M["boucle"], bev=0.045, bev_segments=6, subsurf=1)
for side in (-1, 1):
    roll = cylinder(f"HeadboardRoll{side}", 0.07, 1.1, (side * 1.02, 0.6, FZ + 0.14), M["boucle"], bev=0)
    soften(roll, 0.06, segments=6, subsurf=1)
box("BedPlinth", (1.8, 0.06, 2.0), (0, 0.03, BED_Z), M["dark"], bev=0)
platform = cushion("BedPlatform", (1.96, 0.32, 2.16), (0, 0.22, BED_Z), M["boucle"], round_=0.3, wrinkle=0.002)
mattress = cushion("Mattress", (1.8, 0.25, 2.0), (0, 0.505, BED_Z - 0.02), M["sheet"], round_=0.32, wrinkle=0.002)

for s in (-1, 1):
    pillow(f"Euro{s}", 0.72, 0.7, 0.24, (s * 0.43, 0.97, -2.42), M["sheet"], rot3=(-0.14, s * 0.02, s * 0.015), wrinkle=0.01)
    pillow(f"Sleep{s}", 0.76, 0.5, 0.2, (s * 0.41, 0.87, -2.23), M["linen"], rot3=(-0.3, s * 0.04, -s * 0.02), wrinkle=0.009)
    pillow(f"Accent{s}", 0.5, 0.44, 0.16, (s * 0.31, 0.84, -2.06), M["taupe"], rot3=(-0.36, s * 0.09, s * 0.03), wrinkle=0.006)
pillow("Lumbar", 0.78, 0.32, 0.16, (0, 0.78, -1.93), M["taupe_linen"], rot3=(-0.3, 0, 0), wrinkle=0.005)
cushion("SheetFold", (1.9, 0.05, 0.3), (0, 0.66, -1.92), M["sheet"], round_=0.48, wrinkle=0.006)

print("simulating duvet")
duvet = cloth_drop("Duvet", 2.45, 1.72, (0, 0.7, -1.17), M["linen"], [mattress, platform], frames=60, density=50, mass=0.5, bending=2.0, thickness=0.04)
print("simulating throw")
throw = cloth_drop("Throw", 2.25, 0.78, (0, 0.82, -0.98), M["knit"], [duvet], frames=50, density=55, mass=0.3, bending=0.4, thickness=0.012)
fringe(throw, M["knit"], edge="edge_x", length=0.08)

# ---------------------------------------------------------------------- bench
BENCH_Z = -0.02
bench_profile = [(-0.75, 0), (-0.55, 0), (-0.55, 0.29), (0.55, 0.29), (0.55, 0), (0.75, 0), (0.75, 0.43), (-0.75, 0.43)]
bench = extrude_profile("Bench", bench_profile, 0.45, (0, 0, BENCH_Z), M["boucle"], bev=0.07, bev_segments=7, subsurf=1)
print("simulating bench throw")
bench_throw = cloth_drop("BenchThrow", 0.46, 1.15, (0.36, 0.5, BENCH_Z), M["knit"], [bench], frames=50, density=60, mass=0.3, bending=0.4, thickness=0.012)
fringe(bench_throw, M["knit"], edge="edge_l", length=0.08)

# ---------------------------------------------------------------- nightstands
NS_Z = FZ + 0.04 + 0.21
for side in (-1, 1):
    x = side * 1.4
    box(f"NS{side}", (0.6, 0.36, 0.42), (x, 0.37, NS_Z), M["walnut_h"], bev=0.004)
    box(f"NS{side}Gap", (0.6, 0.006, 0.006), (x, 0.37, NS_Z + 0.208), M["dark"], bev=0)
    for y in (0.535, 0.355):
        box(f"NS{side}Pull{y}", (0.58, 0.012, 0.01), (x, y, NS_Z + 0.207), M["dark"], bev=0)
    box(f"NS{side}Glow", (0.56, 0.006, 0.01), (x, 0.188, NS_Z + 0.12), M["led_soft"], bev=0)
    box(f"NS{side}BookA", (0.26, 0.03, 0.19), (x + side * 0.1, 0.565, NS_Z + 0.02), M["book_a"], rot3=(0, 0.1, 0), bev=0.002)
    box(f"NS{side}BookB", (0.23, 0.025, 0.17), (x + side * 0.1, 0.593, NS_Z + 0.02), M["book_c"], rot3=(0, -0.06, 0), bev=0.002)
    import_model("potted_plant_02", (x - side * 0.14, 0.55, NS_Z - 0.02), rot_y=side * 0.8, scale=0.36)

    # Cylindrical bronze pendant hanging from the soffit
    py = 1.12
    pz = NS_Z + 0.05
    cylinder(f"Canopy{side}", 0.04, 0.02, (x, SOFFIT_Y - 0.01, pz), M["bronze_dark"], segments=32)
    cylinder(f"Rod{side}", 0.006, SOFFIT_Y - (py + 0.32), (x, (SOFFIT_Y + py + 0.32) / 2, pz), M["bronze_dark"], segments=12, bev=0)
    cylinder(f"PendantCap{side}", 0.042, 0.025, (x, py + 0.31, pz), M["bronze"], segments=32)
    cylinder(f"PendantRing{side}", 0.042, 0.015, (x, py, pz), M["bronze"], segments=32)
    cylinder(f"PendantGlass{side}", 0.036, 0.3, (x, py + 0.155, pz), M["smoked"], segments=32, bev=0, caps=False)
    cylinder(f"PendantTube{side}", 0.009, 0.22, (x, py + 0.15, pz), M["tube"], segments=16, bev=0)
    for a in (0.6, math.pi + 0.6):
        box(f"PendantFin{side}{a}", (0.012, 0.3, 0.035), (x + math.cos(a) * 0.038, py + 0.155, pz + math.sin(a) * 0.038),
            M["bronze"], rot3=(0, -a, 0), bev=0.002)
    point(f"PendantLight{side}", (x, py + 0.1, pz + 0.07), 10, radius=0.03)

# ---------------------------------------------------------------- wardrobe
WX = W - 0.6  # door plane
WY = SOFFIT_Y
z = -2.75
box("WardrobePlinth", (0.04, 0.08, 3.5), (WX + 0.03, 0.04, z + 1.75), M["walnut_h"], bev=0.002)
widths = {"door": 0.45, "niche": 0.35, "walnut": 0.45}
door_index = 0
for kind in ("door", "door", "niche", "door", "door", "door", "door", "walnut"):
    w = widths[kind]
    zc = z + w / 2
    if kind == "niche":
        box("NicheBack", (0.02, WY - 0.1, w), (W - 0.03, WY / 2 + 0.05, zc), M["walnut"], bev=0)
        for zz in (z + 0.01, z + w - 0.01):
            box(f"NicheSide{zz}", (0.56, WY - 0.08, 0.02), (W - 0.3, WY / 2 + 0.04, zz), M["walnut"], bev=0.002)
        for k, y in enumerate((0.08, 0.6, 1.08, 1.56, 2.04, WY - 0.03)):
            box(f"NicheShelf{k}", (0.54, 0.025, w - 0.04), (W - 0.3, y, zc), M["walnut"], bev=0.002)
            box(f"NicheLed{k}", (0.01, 0.006, w - 0.06), (WX + 0.05, y - 0.016, zc), M["led"], bev=0)
        import_model("ceramic_vase_03", (W - 0.36, 2.055, zc), scale=0.85)
        import_model("brass_vase_01", (W - 0.38, 1.095, zc + 0.02), scale=0.55)
        import_model("ceramic_vase_01", (W - 0.38, 0.615, zc), scale=0.95)
        for k in range(4):
            box(f"NicheBook{k}", (0.2, 0.04, 0.26), (W - 0.38, 1.595 + k * 0.041, zc),
                M[("book_a", "book_c", "book_b", "book_a")[k]], rot3=(0, 0.05 * k, 0), bev=0.002)
        box("NicheBookStand1", (0.2, 0.26, 0.035), (W - 0.36, 0.215, zc - 0.1), M["book_b"], bev=0.002)
        box("NicheBookStand2", (0.2, 0.24, 0.035), (W - 0.36, 0.205, zc - 0.06), M["book_c"], bev=0.002)
        point("NicheLight", (WX + 0.12, 1.6, zc), 18, radius=0.05)
    else:
        box(f"Carcass{door_index}", (0.56, WY, w), (W - 0.29, WY / 2, zc), M["dark"], bev=0)
        mat = M["walnut"] if kind == "walnut" else M["lacquer"]
        box(f"Door{door_index}", (0.022, WY - 0.09, w - 0.004), (WX + 0.011, (WY + 0.08) / 2, zc), mat, bev=0.0015)
        if kind == "door":
            edge = 1 if door_index % 2 == 0 else -1
            box(f"DoorPull{door_index}", (0.014, 0.95, 0.012), (WX - 0.003, 1.05, zc + edge * (w / 2 - 0.03)), M["bronze_dark"], bev=0.002)
        door_index += 1
    z += w

# ----------------------------------------------------------------- window
for zz in (WIN_Z0, (WIN_Z0 + WIN_Z1) / 2, WIN_Z1):
    box(f"Mullion{zz}", (0.06, WIN_TOP, 0.04), (W + 0.04, WIN_TOP / 2, zz), M["frame"], bev=0.002)
box("WindowHead", (0.06, 0.05, WIN_Z1 - WIN_Z0), (W + 0.04, WIN_TOP - 0.025, (WIN_Z0 + WIN_Z1) / 2), M["frame"], bev=0.002)
box("WindowSill", (0.06, 0.04, WIN_Z1 - WIN_Z0), (W + 0.04, 0.02, (WIN_Z0 + WIN_Z1) / 2), M["frame"], bev=0.002)
# No glass panes: refractive glass would block the sun's shadow rays in Cycles
drape("Sheer", 0.75, SOFFIT_Y - 0.03, 9, 0.035, (W - 0.12, (SOFFIT_Y - 0.03) / 2 + 0.015, WIN_Z0 + 0.4), M["sheer"])
drape("SheerRight", 0.45, SOFFIT_Y - 0.03, 6, 0.035, (W - 0.12, (SOFFIT_Y - 0.03) / 2 + 0.015, WIN_Z1 - 0.2), M["sheer"])
for zc in (WIN_Z0 - 0.05, WIN_Z1 - 0.12):
    drape(f"Curtain{zc}", 0.55, SOFFIT_Y - 0.03, 4, 0.05, (W - 0.24, (SOFFIT_Y - 0.03) / 2 + 0.015, zc), M["curtain"])

# ------------------------------------------------------------ reading corner
CX, CZ = 1.5, 1.7
cylinder("ChairPlinth", 0.33, 0.03, (CX, 0.015, CZ), M["bronze_dark"], segments=48)
soften(cylinder("ChairBody", 0.42, 0.36, (CX, 0.21, CZ), M["boucle"], segments=64, bev=0), 0.06, segments=6)
soften(cylinder("ChairSeat", 0.33, 0.12, (CX, 0.44, CZ), M["boucle"], segments=64, bev=0), 0.05, segments=6)
tub_back("ChairBack", 0.29, 0.43, 0.36, 0.78, 0.6, 250, (CX, 0, CZ), M["boucle"], rot_y=math.radians(-135))

STX, STZ = 2.08, 1.02
cylinder("SideTableTop", 0.2, 0.02, (STX, 0.5, STZ), M["bronze"], segments=64, bev=0.003)
cylinder("SideTableStem", 0.085, 0.49, (STX, 0.245, STZ), M["bronze"], r2=0.06, segments=64, bev=0.002)
import_model("ceramic_vase_01", (STX, 0.51, STZ), scale=0.45)
import_model("potted_plant_02", (2.1, 0, 2.45), rot_y=1.2, scale=1.25)

# ------------------------------------------------------------------- dresser
DX, DZ = -W + 0.225, 1.2
box("DresserBase", (0.4, 0.06, 1.76), (DX + 0.01, 0.03, DZ), M["bronze_dark"], bev=0.002)
box("DresserBody", (0.45, 0.72, 1.8), (DX, 0.42, DZ), M["walnut_h"], bev=0.003)
for i in range(3):
    zc = DZ - 0.6 + i * 0.6
    box(f"DrawerGap{i}", (0.006, 0.006, 0.6), (DX + 0.226, 0.42, zc), M["dark"], bev=0)
    box(f"BayGap{i}", (0.006, 0.72, 0.006), (DX + 0.226, 0.42, zc - 0.3), M["dark"], bev=0)
box("DresserTray", (0.18, 0.012, 0.3), (DX + 0.02, 0.786, DZ - 0.45), M["bronze"], bev=0.002)
box("DresserBook", (0.16, 0.03, 0.24), (DX + 0.02, 0.807, DZ - 0.45), M["book_b"], bev=0.002)
import_model("potted_plant_02", (DX, 0.78, DZ + 0.62), rot_y=2.2, scale=0.6)
import_model("ceramic_vase_03", (DX + 0.02, 0.78, DZ - 0.75), scale=0.6)

# Oval bronze mirror with a perimeter backlight
MY = 1.55
glow = extrude_profile("MirrorGlow", stadium(0.8, 1.2), 0.01, (0, 0, 0), M["led"], rot3=(0, math.pi / 2, 0))
glow.location = P(-W + 0.012, MY, DZ)
frame = extrude_profile("MirrorFrame", stadium(0.85, 1.25), 0.04, (0, 0, 0), M["bronze"], rot3=(0, math.pi / 2, 0), bev=0.006)
frame.location = P(-W + 0.045, MY, DZ)
glass = extrude_profile("MirrorGlass", stadium(0.8, 1.2), 0.042, (0, 0, 0), M["mirror"], rot3=(0, math.pi / 2, 0), smooth=False)
glass.location = P(-W + 0.047, MY, DZ)

cylinder("StoolPlinth", 0.17, 0.02, (-1.68, 0.01, DZ), M["bronze_dark"], segments=48)
soften(cylinder("Stool", 0.21, 0.43, (-1.68, 0.235, DZ), M["boucle"], segments=64, bev=0), 0.05, segments=6)

# Flush walnut door on the left wall
box("Door", (0.04, 2.3, 0.95), (-W + 0.02, 1.15, -1.85), M["walnut"], bev=0.002)
box("DoorPull", (0.012, 0.18, 0.025), (-W + 0.05, 1.05, -1.45), M["bronze"], bev=0.002)

# ------------------------------------------------------------------------ rug
box("Rug", (3.0, 0.014, 3.5), (0, 0.007, -0.3), M["rug"], bev=0.006)

# ------------------------------------------------------------------- daylight
sun("Sun", (-0.75, -0.55, -0.36), 8.0, color=(1.0, 0.76, 0.5), angle_deg=1.0)
# Portal guides sky sampling through the window; a soft fill stands in for bounce off the sheers
portal = area("WindowPortal", (W + 0.03, WIN_TOP / 2, (WIN_Z0 + WIN_Z1) / 2), (0, WIN_TOP / 2, (WIN_Z0 + WIN_Z1) / 2), 0, WIN_Z1 - WIN_Z0, size_y=WIN_TOP)
portal.data.cycles.is_portal = True
area("WindowFill", (W - 0.3, 1.4, (WIN_Z0 + WIN_Z1) / 2), (-1.0, 1.0, -0.5), 90, 1.6, color=(1.0, 0.9, 0.78), size_y=2.2)

# --------------------------------------------------------------------- views
VIEWS = {
    "main": ((-1.95, 1.45, 2.4), (0.9, 0.95, -1.7), 56),      # reference image 8
    "front": ((0.0, 1.35, 2.55), (0.0, 1.05, -2.8), 50),      # reference image 11
    "dresser": ((1.75, 1.35, 2.45), (-1.2, 0.95, -1.6), 56),  # reference image 3
}
pos, target, fov = VIEWS[VIEW]
camera(pos, target, fov_deg=fov)

bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "bedroom.blend"))

if not FRAMES:
    render_still(os.path.join(OUT, f"{NAME}.png"))
else:
    # Hero scroll path: overview, approach the bed, turn to the wardrobe niche and window, swing to the dresser
    n = FRAMES
    animate_camera([
        (1, (-1.95, 1.45, 2.4), (0.9, 0.95, -1.7)),
        (round(n * 0.34), (-0.25, 1.3, 1.35), (0.05, 1.0, -2.8)),
        (round(n * 0.67), (0.15, 1.4, 1.3), (2.4, 1.1, 0.25)),
        (n, (1.45, 1.35, 0.35), (-2.5, 1.25, 1.3)),
    ], n)
    scene = bpy.context.scene
    if FRAME_RANGE:
        a, b = (int(v) for v in FRAME_RANGE.split("-"))
        scene.frame_start, scene.frame_end = a, b
    scene.render.use_persistent_data = True
    scene.cycles.adaptive_threshold = 0.012
    scene.render.resolution_x, scene.render.resolution_y = RES if not DRAFT else (RES[0] // 2, RES[1] // 2)
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.quality = 90
    frames_dir = os.path.join(os.path.dirname(OUT), "..", "public", "frames", FRAMES_DIR)
    scene.render.filepath = os.path.join(os.path.abspath(frames_dir), "f_####")
    bpy.ops.render.render(animation=True)
