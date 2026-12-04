"""Modern City: a sunlit Los Angeles downtown built from your AWS plan.

Run through the Blender MCP:
    exec(open("<repo>/worlds/modern-city/blender/build_library.py").read())

Builds every model listed in worlds/modern-city/resources.md with the shared kit, exports Draco GLBs to
public/worlds/modern-city/models/, then writes public/worlds/modern-city/library.json with measured heights.
Original geometry only. Blender Z is up.
"""
import json
import math
import os

REPO = "/Users/zahidkamil/Documents/Learning/KiroweenHackathon/CloudWorld/CloudWorld"
exec(open(os.path.join(REPO, "worlds/_shared/blender/cw_kit.py")).read())

WORLD = "modern-city"
OUT = os.path.join(REPO, "public/worlds", WORLD, "models")

C = {
    "brick": "#b5523b", "brick_dark": "#8e3b2b", "brown": "#7a4a36", "lime": "#e4d6b8", "stone": "#c9b48e",
    "stone_dark": "#a08b6a", "glass": "#5f8fb8", "glass_dark": "#3f6688", "teal_glass": "#4fa3a5", "slate": "#4f5d73",
    "steel": "#8d99a6", "steel_dark": "#5a6470", "copper": "#5fae96", "white": "#f1efe8", "red": "#d94a3d",
    "green": "#2f8f5b", "yellow": "#f2c94c", "blue": "#3b6fd1", "orange": "#ec8a2e", "wood": "#8a5a3a",
    "black": "#26282e", "asphalt": "#3a3d4a", "cab": "#f5c518", "paving": "#d9d2c3", "leaf": "#6fae3f",
    "pink": "#f3a6c8", "gold": "#e0b04a", "concrete": "#b8b4aa",
    "stucco": "#f1dfc2", "terracotta": "#c4673f", "turq": "#35b3ae", "turq_dark": "#1f8a89", "palm": "#3f8f4e", "palm_dark": "#2d7040",
    "cream": "#f4ecd8", "magenta": "#d6407a", "indigo": "#3a3f8f", "coral": "#ff7f6e", "metro": "#d9453d",
}


def gable(k, color, w, d, z0, pitch=32, overhang=0.15, ridge="x"):
    """Two sloped panels meeting at a ridge. Ridge runs along X (default) or Y."""
    a = math.radians(pitch)
    half = d / 2 + overhang
    length = half / math.cos(a)
    rise = half * math.tan(a)
    for s in (-1, 1):
        if ridge == "x":
            k.box(color, (w + overhang * 2, length, 0.14), (0, s * half / 2, z0 + rise / 2 - 0.07), rot=(-s * a, 0, 0))
        else:
            k.box(color, (length, w + overhang * 2, 0.14), (s * half / 2, 0, z0 + rise / 2 - 0.07), rot=(0, s * a, 0))
    return rise


def palm(k, x, y, h=3.2, s=1.0, z0=0.0):
    """A tall slender fan palm, the signature of Los Angeles streets: ringed trunk and a drooping crown of fronds."""
    seg = 6
    for i in range(seg):
        k.cyl(C["wood"], 0.085 * s * (1 - i * 0.05), h / seg + 0.02, (x + 0.02 * i, y, z0 + i * h / seg), verts=6)
    top = z0 + h
    for a in range(8):
        ang = a / 8 * math.tau
        col = C["palm"] if a % 2 else C["palm_dark"]
        k.box(col, (1.0 * s, 0.17 * s, 0.05), (x + 0.12 + math.cos(ang) * 0.42 * s, y + math.sin(ang) * 0.42 * s, top - 0.1), rot=(0, 0.5, ang))
    k.sphere(C["wood"], 0.11 * s, (x + 0.12, y, top), segments=6, rings=4)


def arch_win(k, x, y, z, w, h):
    """Arched window facing -Y: a lit pane with a half-round top and a terracotta sill, as on mission-revival buildings."""
    k.box("#ffffff", (w, 0.07, h), (x, y, z), "glow")
    k.cyl("#ffffff", w / 2, 0.07, (x, y, z + h), "glow", verts=10, rot=(math.pi / 2, 0, 0))
    k.box(C["terracotta"], (w + 0.16, 0.08, 0.07), (x, y - 0.015, z - 0.07))


def mural(k, x, y, z, w, h, side="front"):
    """A big painted street mural: colour blocks of different heights and a pale sun, like the walls of the Arts District."""
    cols = [C["turq"], C["coral"], C["yellow"], C["indigo"], C["magenta"]]
    n = 6
    for i in range(n):
        bh = h * (0.5 + 0.5 * ((i * 37) % 10) / 10)
        c = cols[i % len(cols)]
        if side == "front":
            k.box(c, (w / n * 0.96, 0.06, bh), (x - w / 2 + (i + 0.5) * w / n, y, z))
        else:
            k.box(c, (0.06, w / n * 0.96, bh), (x, y - w / 2 + (i + 0.5) * w / n, z))
    if side == "front":
        k.sphere(C["white"], h * 0.14, (x + w * 0.25, y - 0.03, z + h * 0.78), segments=8, rings=5)
    else:
        k.sphere(C["white"], h * 0.14, (x + 0.03, y + w * 0.25, z + h * 0.78), segments=8, rings=5)


def water_tower(k, x, y, z, s=1.0):
    for lx, ly in ((-0.3, -0.3), (0.3, -0.3), (-0.3, 0.3), (0.3, 0.3)):
        k.box(C["black"], (0.07 * s, 0.07 * s, 0.7 * s), (x + lx * s, y + ly * s, z))
    k.cyl(C["wood"], 0.48 * s, 0.85 * s, (x, y, z + 0.7 * s), verts=12)
    k.cyl(C["slate"], 0.55 * s, 0.4 * s, (x, y, z + 1.55 * s), verts=12, top=0.05)


def hvac(k, x, y, z):
    k.box(C["steel"], (0.7, 0.5, 0.35), (x, y, z))
    k.cyl(C["steel_dark"], 0.16, 0.08, (x, y, z + 0.35), verts=10)


def storefront(k, width, y, color_awning, sign=True):
    """Glowing shop window, door and awning on the -Y (front) face."""
    k.box("#ffffff", (width * 0.7, 0.06, 0.75), (0, y - 0.03, 0.25), "glow")
    k.box(C["black"], (0.45, 0.07, 0.85), (width * 0.38, y - 0.04, 0.0))
    k.box(color_awning, (width * 0.9, 0.8, 0.1), (0, y - 0.4, 1.12), rot=(math.radians(-14), 0, 0))
    if sign:
        k.box("#ffffff", (width * 0.45, 0.05, 0.22), (0, y - 0.05, 1.32), "neon")


def wheels(k, xs, y_half, r=0.22, z=0.0):
    for x in xs:
        for y in (-y_half, y_half):
            k.cyl(C["black"], r, 0.16, (x, y + (0.08 if y < 0 else -0.08), z + r), verts=10, rot=(math.pi / 2, 0, 0))


# ---------------------------------------------------------------- EC2, sized by instance type
def ec2_stucco(k):
    """t*.nano / micro. A two-storey Spanish-colonial stucco block as on Olvera Street or in Chinatown (the film): cream walls,
    a terracotta barrel-tile roof, arched windows, a wrought-iron balcony with bougainvillea, a mural down the side wall, a
    neon blade sign, a rooftop water tank and a palm out front."""
    w, d = 4.6, 4.2
    k.box(C["stone_dark"], (w + 0.2, d + 0.2, 0.25), (0, 0, 0))
    k.box(C["stucco"], (w, d, 2.5), (0, 0, 0.25))
    k.box(C["terracotta"], (w + 0.3, d + 0.3, 0.16), (0, 0, 2.75))
    k.box(C["stucco"], (w * 0.8, d * 0.86, 1.5), (-0.4, 0, 2.91))
    k.prism(C["terracotta"], w * 0.8 + 0.4, d * 0.86 + 0.4, 0.75, (-0.4, 0, 4.41))
    for i in range(6):  # roof tile ribs
        k.box(C["brick_dark"], (w * 0.8 + 0.4, 0.05, 0.04), (-0.4, -1.4 + i * 0.56, 4.5 + 0.0 - abs(i - 2.5) * 0.04))
    for x in (-1.6, -0.6, 1.6):
        arch_win(k, x, -d / 2 - 0.03, 0.95, 0.5, 0.8)
    for x in (-1.6, -0.5, 0.6):
        arch_win(k, x, -d * 0.43 - 0.03, 3.2, 0.42, 0.7)
    k.box(C["brown"], (0.8, 0.1, 1.3), (0.7, -d / 2 - 0.03, 0.25))
    k.cyl(C["brown"], 0.4, 0.1, (0.7, -d / 2 - 0.03, 1.55), verts=10, rot=(math.pi / 2, 0, 0))
    k.box(C["turq"], (1.3, 0.8, 0.1), (0.7, -d / 2 - 0.4, 1.8), rot=(math.radians(-12), 0, 0))
    k.box(C["black"], (2.0, 0.4, 0.05), (-0.6, -d * 0.43 - 0.25, 2.9))  # balcony slab and rail
    k.box(C["black"], (2.0, 0.04, 0.35), (-0.6, -d * 0.43 - 0.45, 3.0))
    for x in (-1.3, -0.8, -0.3, 0.1):
        k.sphere(C["magenta"], 0.16, (x, -d * 0.43 - 0.32, 3.1), segments=6, rings=4)
    mural(k, w / 2 + 0.03, 0, 0.5, d * 0.8, 1.9, side="right")
    k.box("#ffffff", (0.14, 0.14, 1.8), (-w / 2 - 0.05, -d / 2 - 0.05, 1.4), "neon")
    k.box(C["black"], (0.3, 0.12, 0.9), (-w / 2 - 0.05, -d / 2 - 0.06, 1.3))
    water_tower(k, 1.95, 0.6, 2.91, 0.8)
    palm(k, 2.2, -2.8, 3.8)


def ec2_deco_loft(k):
    """small / medium. The Eastern Columbia Building and the Broadway movie palaces: turquoise glazed terra-cotta with gold
    piers, glowing floor bands, a clock tower under a gold pyramid, a vertical neon blade sign and a palm at each corner."""
    k.box(C["stone_dark"], (5.2, 5.0, 1.4), (0, 0, 0))
    k.box(C["gold"], (5.26, 5.06, 0.1), (0, 0, 1.0))
    storefront(k, 5.2, -2.5, C["turq_dark"])
    k.box(C["turq"], (4.4, 4.2, 6.2), (0, 0, 1.4))
    k.window_bands(4.4, 4.2, 1.5, 6, 1.0)
    for i in range(9):
        t = -2.2 + i * 0.55
        for y in (-2.12, 2.12):
            k.box(C["gold"], (0.14, 0.1, 6.3), (t, y, 1.4))
    for i in range(8):
        t = -2.1 + i * 0.6
        for x in (-2.22, 2.22):
            k.box(C["gold"], (0.1, 0.14, 6.3), (x, t, 1.4))
    k.box(C["gold"], (4.6, 4.4, 0.2), (0, 0, 7.6))
    k.box(C["turq"], (3.2, 3.0, 1.8), (0, 0, 7.8))
    k.window_bands(3.2, 3.0, 7.9, 1, 1.0)
    k.box(C["gold"], (3.4, 3.2, 0.16), (0, 0, 9.6))
    k.box(C["turq_dark"], (1.7, 1.7, 1.5), (0, 0, 9.76))
    for ang in (0, math.pi / 2, math.pi, 1.5 * math.pi):  # four glowing clock faces
        k.cyl("#ffffff", 0.5, 0.06, (math.sin(ang) * 0.87, -math.cos(ang) * 0.87, 10.2), "glow", verts=16, rot=(math.pi / 2, 0, ang))
    k.cone(C["gold"], 1.25, 1.2, (0, 0, 11.26), verts=4)
    k.cyl(C["gold"], 0.05, 0.9, (0, 0, 12.46), verts=6)
    k.sphere("#ffffff", 0.13, (0, 0, 13.4), "neon")
    k.box(C["black"], (0.34, 0.5, 3.4), (-2.0, -2.7, 2.2))  # blade sign
    k.box("#ffffff", (0.2, 0.4, 3.0), (-2.0, -2.78, 2.4), "neon")
    palm(k, -2.9, -3.0, 3.4)
    palm(k, 2.9, -3.0, 3.0)


def ec2_glass_tower(k):
    """large / xlarge. The Aon Center and the glass offices around Pershing Square: a parking-garage podium with a palm
    plaza, a blue curtain-wall shaft with steel mullions and a glowing floor band on every storey, a stepped crown with a
    heliport, neon corner strips and an antenna."""
    k.box(C["concrete"], (5.6, 5.6, 0.2), (0, 0, 0))
    k.box(C["stone_dark"], (5.0, 4.6, 1.8), (0, 0.2, 0.2))
    for i in range(3):
        k.box(C["concrete"], (5.06, 4.66, 0.1), (0, 0.2, 0.55 + i * 0.5))
    k.box("#ffffff", (4.0, 0.05, 0.3), (0, -2.12, 1.1), "glow")
    k.box(C["glass"], (3.4, 3.4, 11.0), (0, 0.2, 2.0))
    k.window_bands(3.4, 3.4, 2.1, 10, 1.1, band=0.55)
    for x in (-1.7, 1.7):
        for y in (-1.5, 1.9):
            k.box(C["steel"], (0.18, 0.18, 11.0), (x, y, 2.0))
    for x in (-0.85, 0.0, 0.85):
        k.box(C["steel"], (0.07, 0.07, 11.0), (x, -1.52, 2.0))
    for z in (5.4, 9.0):
        k.box(C["steel_dark"], (3.5, 3.5, 0.14), (0, 0.2, z))
    k.box(C["glass_dark"], (2.6, 2.6, 1.4), (0, 0.2, 13.0))
    k.box("#ffffff", (2.9, 2.9, 0.14), (0, 0.2, 12.95), "neon")
    k.box(C["steel"], (2.8, 2.8, 0.2), (0, 0.2, 14.4))
    k.cyl(C["black"], 0.9, 0.08, (0, 0.2, 14.6), verts=18)
    k.box("#ffffff", (0.8, 0.09, 0.02), (0, 0.2, 14.68), "glow")
    for x in (-1.72, 1.72):
        for y in (-1.52, 1.92):
            k.box("#ffffff", (0.08, 0.08, 11.0), (x, y, 2.0), "neon")
    k.cyl(C["steel"], 0.06, 3.0, (0, 0.2, 14.6), verts=6)
    k.sphere("#ffffff", 0.13, (0, 0.2, 17.7), "glow")
    palm(k, -2.5, -2.55, 3.4)
    palm(k, 2.5, -2.55, 3.0)


def ec2_crown_tower(k):
    """2xlarge and up. The US Bank Tower and the Wilshire Grand: a round glass shaft tapering to a stepped glass crown lit by
    rings of light, a helipad on top and a tall spire that points at the sky. The tallest thing in the skyline."""
    k.cyl(C["concrete"], 2.9, 0.2, (0, 0, 0), verts=26)
    k.cyl(C["glass_dark"], 2.5, 2.2, (0, 0, 0.2), verts=26)
    k.cyl("#ffffff", 2.52, 0.45, (0, 0, 0.55), "glow", verts=26)
    k.cyl(C["glass"], 2.2, 11.5, (0, 0, 2.4), verts=14, top=1.95, rot=(0, 0, math.pi / 14))
    for f in range(11):
        r = 2.2 - 0.25 * (f * 1.05 / 11.5)
        k.cyl("#ffffff", r + 0.03, 0.12, (0, 0, 2.9 + f * 1.05), "glow", verts=14, rot=(0, 0, math.pi / 14))
    for z, r, h in ((13.9, 1.9, 1.2), (15.1, 1.55, 1.0), (16.1, 1.1, 0.9)):
        k.cyl(C["glass"], r, h, (0, 0, z), verts=14, top=r * 0.85, rot=(0, 0, math.pi / 14))
    k.cyl("#ffffff", 1.66, 0.14, (0, 0, 14.55), "neon", verts=14)
    k.cyl("#ffffff", 1.3, 0.14, (0, 0, 15.9), "neon", verts=14)
    k.cyl("#ffffff", 0.95, 0.12, (0, 0, 16.85), "neon", verts=14)
    k.cyl(C["black"], 0.85, 0.08, (0, 0, 17.0), verts=18)
    k.box("#ffffff", (0.6, 0.08, 0.02), (0, 0, 17.08), "glow")
    k.cyl(C["steel"], 0.09, 4.2, (0, 0, 17.0), verts=6)
    k.sphere("#ffffff", 0.16, (0, 0, 21.3), "glow")
    for a in range(4):  # pale plinth lamps
        ang = a / 4 * math.tau + math.pi / 4
        k.sphere("#ffffff", 0.14, (math.cos(ang) * 2.7, math.sin(ang) * 2.7, 0.4), "glow", segments=6, rings=4)


# ---------------------------------------------------------------- data
def rds_dome(k):
    """Data observatory: the Pantheon and the US Capitol rotunda crossed with Griffith Observatory. A colonnade under a great
    copper-green dome with gilded ribs, a grand stair on every side, lamps and fountains, and a glowing oculus beacon."""
    k.cyl(C["stone_dark"], 3.0, 0.2, (0, 0, 0), verts=28)
    k.cyl(C["stone"], 2.9, 0.18, (0, 0, 0.2), verts=28)
    k.cyl(C["stone_dark"], 2.8, 0.18, (0, 0, 0.38), verts=28)
    k.box(C["stone"], (1.8, 1.0, 0.35), (0, -2.9, 0))
    k.cyl(C["lime"], 2.55, 0.6, (0, 0, 0.56), verts=28)
    for i in range(16):
        a = i / 16 * math.tau
        k.cyl(C["white"], 0.14, 1.9, (math.cos(a) * 2.3, math.sin(a) * 2.3, 1.15), verts=8)
        k.cyl(C["stone"], 0.2, 0.12, (math.cos(a) * 2.3, math.sin(a) * 2.3, 1.15), verts=8)
        k.cyl(C["stone"], 0.2, 0.12, (math.cos(a) * 2.3, math.sin(a) * 2.3, 3.0), verts=8)
    k.cyl(C["lime"], 2.65, 0.4, (0, 0, 3.12), verts=28)
    k.cyl(C["lime"], 2.1, 1.0, (0, 0, 3.52), verts=24)
    k.cyl("#ffffff", 2.13, 0.3, (0, 0, 3.82), "glow", verts=24)
    for i in range(12):  # statues on the balustrade
        a = i / 12 * math.tau
        k.box(C["stone"], (0.18, 0.18, 0.34), (math.cos(a) * 2.55, math.sin(a) * 2.55, 3.52))
    k.dome(C["copper"], 2.1, (0, 0, 4.52), height_scale=0.9, segments=24)
    for i in range(12):  # gilded ribs
        a = i / 12 * math.tau
        k.box(C["gold"], (0.07, 0.07, 1.9), (math.cos(a) * 1.5, math.sin(a) * 1.5, 4.52), rot=(0, 0.0, a))
    k.cyl(C["gold"], 0.5, 0.14, (0, 0, 6.35), verts=12)
    k.cyl(C["white"], 0.34, 0.65, (0, 0, 6.4), verts=10)
    k.sphere("#ffffff", 0.3, (0, 0, 7.2), "neon")
    k.cyl(C["gold"], 0.05, 0.6, (0, 0, 7.45), verts=6)
    for sx, sy in ((1, 1), (-1, 1), (1, -1), (-1, -1)):  # corner lamps and fountains
        x, y = sx * 2.85, sy * 2.85
        k.cyl(C["black"], 0.05, 1.3, (x * 0.88, y * 0.88, 0.0), verts=6)
        k.sphere("#ffffff", 0.14, (x * 0.88, y * 0.88, 1.4), "glow")
    k.cyl(C["stone"], 0.5, 0.25, (0, -3.6, 0), verts=12)
    k.cyl("#ffffff", 0.38, 0.05, (0, -3.6, 0.22), "neon", verts=12)


def dynamodb_refinery(k):
    """Data refinery: Gotham's Ace Chemicals and the burning towers of Blade Runner's opening shot. Giant white tanks
    with glowing rings, a catwalk and caged ladders, a pipe bridge, a saw-tooth pump house, a striped smokestack
    and a flare stack that never stops burning."""
    k.box(C["concrete"], (5.8, 4.8, 0.25), (0, 0, 0))
    for x in (-1.75, 0.0, 1.75):
        k.cyl(C["white"], 0.82, 3.6, (x, 0.65, 0.25), verts=18)
        k.dome(C["white"], 0.82, (x, 0.65, 3.85), segments=16, height_scale=0.5)
        for z in (1.0, 2.2, 3.3):
            k.cyl("#ffffff", 0.85, 0.12, (x, 0.65, z), "neon", verts=18)
        k.cyl(C["red"], 0.84, 0.18, (x, 0.65, 0.4), verts=18)
        k.box(C["black"], (0.06, 0.06, 3.4), (x - 0.88, 0.2, 0.3))  # caged ladder
        k.box(C["black"], (0.3, 0.06, 0.06), (x - 0.88, 0.2, 3.6))
        k.cyl(C["steel"], 0.04, 0.7, (x, 0.65, 4.3), verts=6)
    k.box(C["steel_dark"], (5.0, 0.22, 0.06), (0, -0.2, 3.7))  # catwalk across the tank tops
    for x in (-2.4, -0.9, 0.9, 2.4):
        k.box(C["steel_dark"], (0.04, 0.04, 0.4), (x, -0.31, 3.76))
    k.cyl(C["steel"], 0.12, 3.5, (0, -0.35, 2.9), verts=8, rot=(0, math.pi / 2, 0))
    k.cyl(C["steel"], 0.1, 3.0, (0, -0.55, 2.5), verts=8, rot=(0, math.pi / 2, 0))
    k.box(C["brick"], (3.4, 1.4, 1.6), (-0.9, -1.75, 0.25))
    k.window_grid(3.4, 1.4, 0.25, 1, 1.4, 4, sides="front")
    for i in range(3):
        k.box(C["slate"], (1.1, 1.5, 0.12), (-2.0 + i * 1.12, -1.75, 2.1), rot=(0, math.radians(-28), 0))
    k.cyl(C["brick_dark"], 0.38, 6.0, (2.2, -1.7, 0.25), verts=12, top=0.3)
    for z in (4.6, 5.6):
        k.cyl(C["white"], 0.37, 0.25, (2.2, -1.7, z), verts=12)
    k.sphere("#ffffff", 0.14, (2.2, -1.7, 6.35), "glow")
    k.cyl(C["steel"], 0.08, 5.2, (-2.5, -1.9, 0.25), verts=6)  # flare stack
    k.cone("#ffffff", 0.22, 0.7, (-2.5, -1.9, 5.45), "neon", verts=6, rot=(0, 0, 0))
    k.sphere("#ffffff", 0.14, (-2.5, -1.9, 6.2), "glow")


def s3_warehouse(k):
    """Harbour storage warehouse: brick, arched windows, loading bays and stacked shipping containers."""
    k.box(C["brick"], (5.2, 3.2, 2.6), (0, 0.6, 0))
    gable(k, C["slate"], 5.2, 3.2, 2.6, pitch=24)
    for x in (-1.8, -0.6, 0.6, 1.8):
        k.box("#ffffff", (0.6, 0.06, 0.9), (x, -1.02, 1.4), "glow")
        k.cyl(C["stone"], 0.32, 0.08, (x, -1.04, 2.28), verts=10, rot=(math.pi / 2, 0, 0))
    for x in (-1.2, 1.2):
        k.box(C["steel_dark"], (1.3, 0.08, 1.2), (x, -1.03, 0.0))
    k.box(C["concrete"], (5.4, 1.0, 0.3), (0, -1.5, 0))
    for x, z, color in ((-1.4, 0.3, C["orange"]), (-1.4, 1.16, C["blue"]), (1.3, 0.3, C["green"])):
        k.box(color, (2.2, 0.9, 0.85), (x, -2.4, z))
    for x in (-2.4, 2.4):
        k.box(C["stone"], (0.3, 3.3, 2.8), (x, 0.6, 0))
    mural(k, 2.64, 0.6, 0.6, 3.0, 1.6, side="right")


# ---------------------------------------------------------------- compute neighbours
def lambda_food_truck(k):
    """Lambda: a pop-up food truck. It opens when invoked and is gone when idle."""
    k.box(C["white"], (4.0, 2.0, 1.9), (-0.3, 0, 0.45))
    k.box(C["teal_glass"], (1.2, 1.9, 1.25), (2.2, 0, 0.45))
    k.box(C["glass_dark"], (0.06, 1.6, 0.6), (2.82, 0, 1.0))
    k.box("#ffffff", (2.3, 0.06, 0.8), (-0.5, -1.03, 1.15), "glow")
    k.box(C["red"], (2.6, 0.9, 0.1), (-0.5, -1.45, 2.05), rot=(math.radians(-18), 0, 0))
    k.box(C["yellow"], (2.6, 0.06, 0.25), (-0.5, -1.03, 1.95))
    wheels(k, (-1.5, 1.8), 1.0)
    bolt = [(0.0, 0.0, 0.0), (0.18, 0.0, 0.42), (-0.05, 0.0, 0.8)]
    for i, (dx, _, dz) in enumerate(bolt):
        k.box("#ffffff", (0.16, 0.12, 0.5), (-0.5 + dx, 0, 2.4 + dz), "neon", rot=(0, math.radians(30 if i % 2 else -30), 0))
    for x in (-2.2, 1.2):  # sidewalk tables
        k.cyl(C["steel"], 0.35, 0.06, (x, -2.4, 0.7), verts=10)
        k.cyl(C["steel"], 0.04, 0.7, (x, -2.4, 0), verts=6)
        k.cone(C["yellow"], 0.7, 0.35, (x, -2.4, 1.5), verts=8, rot=(0, 0, 0))
        k.cyl(C["steel"], 0.03, 0.8, (x, -2.4, 0.7), verts=6)


def containers_port(k):
    """ECS / EKS: a container terminal with colourful stacks under a gantry crane."""
    k.box(C["concrete"], (5.8, 5.2, 0.2), (0, 0, 0))
    colors = [C["orange"], C["blue"], C["green"], C["red"], C["yellow"], C["steel"]]
    i = 0
    for x in (-1.6, 0.0, 1.6):
        for y in (-1.1, 0.9):
            levels = 2 if (i % 3) else 3
            for lvl in range(levels):
                k.box(colors[(i + lvl) % len(colors)], (1.4, 1.6, 0.72), (x, y, 0.2 + lvl * 0.74))
            i += 1
    for x in (-2.7, 2.7):
        k.box(C["yellow"], (0.25, 0.25, 4.0), (x, -2.2, 0.2))
        k.box(C["yellow"], (0.25, 0.25, 4.0), (x, 2.2, 0.2))
        k.box(C["yellow"], (0.25, 4.6, 0.3), (x, 0, 4.2))
    k.box(C["red"], (5.7, 0.4, 0.35), (0, 0, 4.4))
    k.box(C["steel_dark"], (1.2, 0.8, 0.5), (0.6, 0, 3.8))
    for x in (-2.7, 2.7):
        k.sphere("#ffffff", 0.14, (x, 0, 4.7), "neon")


def lb_interchange(k):
    """Load balancer: the Four Level Interchange. Freeways cross at three heights above a round ramp, traffic streams every
    way under a green overhead sign gantry with glowing destinations. Inspired by LA's freeway stack seen in Heat and Drive."""
    k.box(C["concrete"], (5.8, 5.8, 0.2), (0, 0, 0))
    k.box(C["asphalt"], (5.8, 0.9, 0.22), (0, 0, 0.9))
    for x in (-2.2, 0.0, 2.2):
        k.box(C["concrete"], (0.3, 0.5, 0.9), (x, 0, 0.2))
    k.box(C["asphalt"], (0.9, 5.8, 0.22), (0, 0, 1.6))
    for y in (-2.2, 2.2):
        k.box(C["concrete"], (0.5, 0.3, 1.6), (0, y, 0.2))
    for i in range(8):
        k.box(C["white"], (0.4, 0.05, 0.02), (-2.5 + i * 0.7, 0, 1.12))
        k.box(C["white"], (0.05, 0.4, 0.02), (0, -2.5 + i * 0.7, 1.82))
    k.torus(C["asphalt"], 2.2, 0.3, (0, 0, 2.4), segments=36)
    k.torus(C["concrete"], 2.5, 0.06, (0, 0, 2.78), segments=36)
    k.torus(C["concrete"], 1.9, 0.06, (0, 0, 2.78), segments=36)
    for i in range(8):
        a = i / 8 * math.tau
        k.cyl(C["concrete"], 0.15, 2.2, (math.cos(a) * 2.2, math.sin(a) * 2.2, 0.2), verts=8)
    for x in (-1.5, 1.5):
        k.box(C["steel_dark"], (0.12, 0.12, 2.6), (x, -2.55, 0.2))
    k.box(C["green"], (3.4, 0.14, 0.75), (0, -2.55, 2.1))
    for x in (-1.0, 0.0, 1.0):
        k.box("#ffffff", (0.5, 0.06, 0.2), (x, -2.64, 2.38), "neon")
    cars = [(C["red"], -2.0, 0.0, 1.12, 0), (C["white"], 1.0, 0.0, 1.12, 0), (C["yellow"], 0.0, -1.3, 1.82, 1), (C["blue"], 0.0, 1.5, 1.82, 1)]
    for col, x, y, z, ax in cars:
        k.box(col, (0.4, 0.2, 0.16) if ax == 0 else (0.2, 0.4, 0.16), (x, y, z))
    for i, (col, a) in enumerate(((C["orange"], 0.5), (C["steel"], 2.2), (C["red"], 4.1))):
        k.box(col, (0.3, 0.3, 0.16), (math.cos(a) * 2.2, math.sin(a) * 2.2, 2.78))
    for sx, sy in ((1, 1), (-1, 1), (1, -1), (-1, -1)):
        k.cyl(C["black"], 0.05, 1.6, (sx * 2.6, sy * 2.6, 0.2), verts=6)
        k.sphere("#ffffff", 0.13, (sx * 2.6, sy * 2.6, 1.9), "glow")


def igw_ribbon_bridge(k):
    """Internet gateway: the new Sixth Street Viaduct over the LA River. A long white deck carried by pairs of leaning concrete
    ribbon arches that cross above the road, lamp posts and glowing edge lights. Where the city meets the outside world."""
    k.box(C["concrete"], (5.8, 2.0, 0.3), (0, 0, 1.3))
    k.box(C["asphalt"], (5.6, 1.5, 0.06), (0, 0, 1.6))
    for i in range(8):
        k.box(C["yellow"], (0.35, 0.04, 0.02), (-2.5 + i * 0.7, 0, 1.66))
    for y in (-0.95, 0.95):
        k.box(C["white"], (5.8, 0.1, 0.28), (0, y, 1.6))
        k.box("#ffffff", (5.4, 0.04, 0.05), (0, y * 1.02, 1.9), "neon")
    for x in (-2.2, 0.0, 2.2):
        for y in (-0.6, 0.6):
            k.box(C["concrete"], (0.5, 0.5, 1.3), (x, y, 0.0))
    th = math.atan2(0.9, 3.2)
    for x in (-1.9, 0.0, 1.9):
        k.box(C["white"], (0.16, 0.16, 3.4), (x, -0.45, 1.75), rot=(-th, 0, 0))
        k.box(C["white"], (0.16, 0.16, 3.4), (x, 0.45, 1.75), rot=(th, 0, 0))
    k.box(C["white"], (5.0, 0.18, 0.18), (0, 0, 3.4))
    for x in (-2.6, 2.6):
        k.cyl(C["black"], 0.05, 1.5, (x, -0.95, 1.9), verts=6)
        k.sphere("#ffffff", 0.12, (x, -0.95, 3.4), "glow")
    k.box(C["blue"], (5.6, 0.5, 0.06), (0, 1.1, 0.06))  # the LA River channel below
    k.box("#ffffff", (5.0, 0.06, 0.1), (0, 1.1, 0.1), "neon")


def nat_tollbooth(k):
    """NAT gateway: a toll plaza. Private traffic leaves through the booths, nothing gets in uninvited."""
    k.box(C["asphalt"], (5.8, 4.4, 0.12), (0, 0, 0))
    for x in (-1.9, 0.0, 1.9):
        k.box(C["white"], (0.8, 1.0, 1.4), (x, 0, 0.12))
        k.box("#ffffff", (0.82, 0.6, 0.45), (x, 0, 0.8), "glow")
        k.box(C["red"], (0.12, 1.8, 0.1), (x + 0.55, -1.2, 0.95))
        k.box(C["white"], (0.12, 0.4, 0.11), (x + 0.55, -1.5, 0.95))
    for x in (-2.7, 2.7):
        k.box(C["steel"], (0.2, 0.2, 2.4), (x, 0, 0.12))
    k.box(C["steel_dark"], (5.8, 2.0, 0.25), (0, 0, 2.5))
    k.box(C["yellow"], (5.8, 2.0, 0.1), (0, 0, 2.75))
    k.box("#ffffff", (3.6, 0.08, 0.35), (0, -1.05, 2.3), "neon")


def sg_checkpoint(k):
    """Security group: a checkpoint ring of bollards and chains with a guard booth and blue beacon."""
    for i in range(14):
        a = i / 14 * math.tau
        x, y = math.cos(a) * 2.5, math.sin(a) * 2.5
        k.cyl(C["yellow"] if i % 2 else C["black"], 0.13, 0.85, (x, y, 0), verts=8)
        k.sphere(C["black"], 0.13, (x, y, 0.85), segments=8, rings=4)
    k.torus(C["steel_dark"], 2.5, 0.03, (0, 0, 0.7), segments=28)
    k.box(C["white"], (1.2, 1.0, 1.7), (0, -1.6, 0))
    k.box("#ffffff", (1.22, 0.7, 0.55), (0, -1.6, 0.95), "glow")
    k.box(C["slate"], (1.4, 1.2, 0.15), (0, -1.6, 1.7))
    k.sphere("#ffffff", 0.2, (0, -1.6, 2.05), "neon")


def iam_city_hall(k):
    """IAM role: Los Angeles City Hall. A pale Art Deco block with a columned arcade, a tall stepped tower and a gold pyramid
    cap that glows at night, flags on the steps and palms either side. It decides who may act. As in Dragnet and Chinatown."""
    k.box(C["stone"], (5.6, 4.6, 0.3), (0, 0, 0))
    for i in range(3):
        k.box(C["stone_dark"], (3.6, 0.45, 0.12), (0, -2.3 - i * 0.22, 0.3 - i * 0.1))
    k.box(C["cream"], (5.0, 3.4, 1.6), (0, 0.3, 0.3))
    for x in (-1.5, -0.9, -0.3, 0.3, 0.9, 1.5):
        k.cyl(C["white"], 0.14, 1.5, (x, -1.2, 0.3), verts=8)
        k.box("#ffffff", (0.3, 0.06, 0.8), (x, -1.42, 0.7), "glow")
    k.box(C["cream"], (3.4, 2.8, 2.2), (0, 0.3, 1.9))
    for x in (-1.2, -0.6, 0.0, 0.6, 1.2):
        k.box("#ffffff", (0.3, 0.06, 0.9), (x, -1.12, 2.4), "glow")
    k.box(C["cream"], (2.2, 2.2, 3.6), (0, 0.3, 4.1))
    for x in (-0.9, -0.3, 0.3, 0.9):
        k.box(C["stone"], (0.14, 0.1, 3.6), (x, -0.82, 4.1))
    k.window_bands(2.2, 2.2, 4.3, 3, 1.1, band=0.4)
    k.box(C["cream"], (1.8, 1.8, 1.2), (0, 0.3, 7.7))
    k.box(C["cream"], (1.3, 1.3, 0.9), (0, 0.3, 8.9))
    k.box("#ffffff", (1.4, 1.4, 0.1), (0, 0.3, 8.8), "glow")
    k.cone(C["gold"], 1.0, 1.3, (0, 0.3, 9.8), verts=4)
    k.sphere("#ffffff", 0.14, (0, 0.3, 11.2), "neon")
    for x in (-2.3, 2.3):
        k.cyl(C["steel"], 0.04, 2.6, (x, -2.4, 0.3), verts=6)
        k.box(C["blue"] if x < 0 else C["red"], (0.7, 0.04, 0.45), (x + 0.35, -2.4, 2.4))
    palm(k, -2.6, -2.0, 3.4)
    palm(k, 2.6, -2.0, 3.0)


def kms_bank_vault(k):
    """KMS key: a granite reserve bank with a gleaming round vault door behind its columns."""
    k.box(C["stone_dark"], (5.4, 4.4, 3.4), (0, 0.3, 0))
    for z in (0.8, 1.6, 2.4):
        k.box(C["stone"], (5.46, 4.46, 0.08), (0, 0.3, z))
    k.box(C["stone"], (5.7, 4.7, 0.35), (0, 0.3, 3.4))
    for x in (-1.9, -0.65, 0.65, 1.9):
        k.cyl(C["white"], 0.2, 2.9, (x, -2.25, 0.25), verts=10)
    k.box(C["stone"], (4.6, 0.6, 0.25), (0, -2.25, 0))
    k.cyl(C["steel"], 1.05, 0.25, (0, -1.95, 1.6), verts=24, rot=(math.pi / 2, 0, 0))
    k.torus("#ffffff", 1.05, 0.07, (0, -2.1, 1.6), "glow", rot=(math.pi / 2, 0, 0))
    for a in range(6):
        ang = a / 6 * math.tau
        k.box(C["gold"], (0.08, 0.1, 0.7), (math.cos(ang) * 0.4, -2.12, 1.6 + math.sin(ang) * 0.4), rot=(0, ang, 0))
    k.box("#ffffff", (1.4, 0.06, 0.3), (0, -2.0, 3.0), "neon")


def edge_broadcast_tower(k):
    """CloudFront / Route 53 / WAF: a lattice broadcast tower with dishes, sending content to the world."""
    k.box(C["brick"], (3.2, 3.2, 1.6), (0, 0, 0))
    k.window_grid(3.2, 3.2, 0.0, 1, 1.4, 3)
    top = 9.2
    for sx, sy in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
        base = 1.1
        k.box(C["red"], (0.1, 0.1, top - 1.6), (sx * base * 0.55, sy * base * 0.55, 1.6), rot=(sy * math.radians(-6), sx * math.radians(6), 0))
    for z in (3.0, 4.6, 6.2, 7.6):
        s = 1.25 - (z - 1.6) / (top - 1.6) * 0.9
        k.box(C["white"], (s, 0.06, 0.06), (0, -s / 2, z))
        k.box(C["white"], (s, 0.06, 0.06), (0, s / 2, z))
        k.box(C["white"], (0.06, s, 0.06), (-s / 2, 0, z))
        k.box(C["white"], (0.06, s, 0.06), (s / 2, 0, z))
    for z, rot in ((4.2, 0.5), (6.0, -0.6)):
        k.dome(C["white"], 0.55, (0.6, 0, z), segments=14, height_scale=0.35, rot=(0, math.pi / 2 + rot, 0))
    k.cyl(C["steel"], 0.05, 1.5, (0, 0, top), verts=6)
    k.sphere("#ffffff", 0.16, (0, 0, top + 1.6), "glow")


def messaging_subway(k):
    """SQS / SNS / EventBridge: a subway entrance with green globe lamps and a newsstand. Messages ride below."""
    k.box(C["paving"], (5.6, 4.6, 0.15), (0, 0, 0))
    k.box(C["black"], (2.4, 3.2, 0.1), (-1.0, 0.2, 0.12))
    for i in range(6):
        k.box(C["concrete"], (2.2, 0.4, 0.1), (-1.0, -1.2 + i * 0.5, 0.0 - i * 0.12))
    for x in (-2.25, 0.25):
        k.box(C["metro"], (0.08, 3.2, 1.0), (x, 0.2, 0.15))
        k.cyl(C["metro"], 0.05, 1.5, (x, -1.45, 0.15), verts=6)
        k.sphere("#ffffff", 0.2, (x, -1.45, 1.8), "neon")
    k.box(C["metro"], (2.6, 0.08, 0.5), (-1.0, -1.45, 1.1))
    k.box(C["metro"], (1.5, 1.4, 1.6), (1.6, 0.6, 0.15))
    k.box("#ffffff", (1.52, 0.9, 0.7), (1.6, 0.4, 0.6), "glow")
    k.box(C["red"], (1.9, 0.6, 0.1), (1.6, -0.25, 1.75), rot=(math.radians(-18), 0, 0))
    for i, color in enumerate((C["yellow"], C["blue"], C["pink"])):
        k.box(color, (0.35, 0.08, 0.5), (1.15 + i * 0.45, -0.15, 0.5))


def monitoring_union_station(k):
    """CloudWatch: Union Station. A long mission-revival arcade with a red barrel-tile roof and a slim clock tower whose four
    glowing faces watch the whole district, palms and a neon sign. Inspired by Union Station in Blade Runner and Bugsy."""
    k.box(C["stone_dark"], (5.6, 2.8, 0.2), (0, 0.2, 0))
    k.box(C["stucco"], (5.4, 1.8, 1.7), (0, 0.4, 0.2))
    for x in (-2.0, -1.2, -0.4, 0.4, 1.2, 2.0):
        arch_win(k, x, -0.52, 0.45, 0.45, 0.9)
    k.prism(C["terracotta"], 5.6, 2.1, 0.7, (0, 0.4, 1.9))
    k.box(C["stucco"], (1.3, 1.3, 4.4), (1.8, 0.4, 0.2))
    k.box(C["stone_dark"], (1.45, 1.45, 0.18), (1.8, 0.4, 3.0))
    arch_win(k, 1.8, -0.27, 3.3, 0.4, 0.9)
    for ang in (0, math.pi / 2, math.pi, 1.5 * math.pi):
        k.cyl("#ffffff", 0.36, 0.06, (1.8 + math.sin(ang) * 0.67, 0.4 - math.cos(ang) * 0.67, 4.1), "glow", verts=16, rot=(math.pi / 2, 0, ang))
    k.box(C["stone_dark"], (1.5, 1.5, 0.2), (1.8, 0.4, 4.6))
    k.cone(C["terracotta"], 1.1, 1.5, (1.8, 0.4, 4.8), verts=4)
    k.cyl(C["gold"], 0.04, 0.8, (1.8, 0.4, 6.3), verts=6)
    k.sphere("#ffffff", 0.12, (1.8, 0.4, 7.15), "neon")
    k.box("#ffffff", (2.2, 0.06, 0.3), (-1.0, -0.52, 1.5), "neon")
    palm(k, -2.7, -1.0, 3.6)
    palm(k, 0.5, -1.2, 3.2)


def generic_taqueria(k):
    """Any other AWS resource: a corner taqueria. Cream stucco, a terracotta cap, a big mural, a striped turquoise and white
    awning, a glowing TACOS sign, bright umbrellas on the sidewalk and a palm. Inspired by the taco stands of LA's Boyle Heights."""
    k.box(C["stucco"], (4.2, 4.0, 3.0), (0, 0, 0))
    k.box(C["terracotta"], (4.4, 4.2, 0.2), (0, 0, 3.0))
    mural(k, 0, -2.03, 1.75, 3.6, 1.1)
    k.box("#ffffff", (3.0, 0.06, 0.9), (0, -2.03, 0.4), "glow")
    for i in range(8):
        k.box(C["turq"] if i % 2 else C["white"], (0.5, 0.9, 0.1), (-1.75 + i * 0.5, -2.45, 1.45), rot=(math.radians(-14), 0, 0))
    k.box("#ffffff", (1.8, 0.06, 0.4), (0, -2.06, 2.55), "neon")
    for x in (-1.4, 1.4):
        k.cyl(C["steel"], 0.04, 0.9, (x, -3.0, 0.0), verts=6)
        k.cone(C["coral"] if x < 0 else C["yellow"], 0.55, 0.3, (x, -3.0, 0.9), verts=8)
    mural(k, 2.13, 0, 0.5, 3.2, 1.8, side="right")
    palm(k, -2.5, -2.6, 3.4)


# ---------------------------------------------------------------- plumbing and structure
def subnet_lot(k):
    """Subnet: a downtown pocket park in the shade of palms. Paved plaza, a round stone planter, grass beds, two benches and a lamp.
    Inspired by Pershing Square and the small plazas along Grand Avenue."""
    k.box(C["paving"], (5.2, 5.2, 0.12), (0, 0, 0))
    k.box(C["leaf"], (1.6, 1.2, 0.05), (-1.6, 1.5, 0.12))
    k.box(C["leaf"], (1.6, 1.2, 0.05), (1.6, 1.5, 0.12))
    k.cyl(C["stone"], 0.9, 0.4, (0, 0, 0.12), verts=16)
    k.cyl(C["leaf"], 0.85, 0.06, (0, 0, 0.5), verts=16)
    palm(k, 0, 0, 3.4, 1.0, 0.5)
    palm(k, -1.6, 1.5, 2.8, 0.9, 0.17)
    palm(k, 1.6, 1.5, 3.0, 0.9, 0.17)
    for x in (-1.8, 1.8):
        k.box(C["wood"], (1.1, 0.4, 0.1), (x, -1.7, 0.5))
        k.box(C["black"], (0.08, 0.35, 0.5), (x - 0.45, -1.7, 0.12))
        k.box(C["black"], (0.08, 0.35, 0.5), (x + 0.45, -1.7, 0.12))
    k.cyl(C["black"], 0.05, 2.2, (2.0, -0.4, 0.12), verts=6)
    k.sphere("#ffffff", 0.16, (2.0, -0.4, 2.4), "glow")


def street_sign(k):
    """Route table: a corner signal mast with crossed street signs. It tells packets which way to turn."""
    k.cyl(C["black"], 0.08, 3.2, (0, 0, 0), verts=8)
    k.box(C["green"], (1.4, 0.05, 0.3), (0.5, 0, 2.6))
    k.box(C["green"], (0.05, 1.4, 0.3), (0, 0.5, 2.9))
    k.box(C["black"], (1.6, 0.08, 0.08), (0.8, 0, 3.15))
    k.box(C["black"], (0.3, 0.3, 0.8), (1.5, 0, 2.4))
    for i, z in enumerate((3.05, 2.8, 2.55)):
        k.sphere("#ffffff", 0.08, (1.5, -0.17, z), "neon" if i == 2 else "glow")


def fire_hydrant(k):
    """Associations and attachments: a red fire hydrant. Small, everywhere, holding things together."""
    k.cyl(C["red"], 0.32, 0.9, (0, 0, 0), verts=12)
    k.dome(C["red"], 0.33, (0, 0, 0.9), segments=12)
    k.cyl(C["steel"], 0.12, 0.25, (0, 0, 1.2), verts=8)
    for a in (0, math.pi):
        k.cyl(C["red"], 0.12, 0.25, (math.cos(a) * 0.32, 0, 0.55), verts=8, rot=(0, math.pi / 2, 0))
    k.box(C["paving"], (1.0, 1.0, 0.06), (0, 0, 0))


def payphone(k):
    """Elastic IP: a city phone booth with a number that stays put when you move."""
    k.box(C["blue"], (1.2, 1.2, 2.4), (0, 0, 0))
    k.box("#ffffff", (1.0, 0.06, 1.5), (0, -0.62, 0.6), "glow")
    k.box("#ffffff", (0.9, 0.05, 0.25), (0, -0.63, 2.1), "neon")
    k.box(C["steel"], (1.3, 1.3, 0.15), (0, 0, 2.4))


def vpc_boundary(k):
    """VPC: the district gateway arch. Two brick pylons with lamps and a glowing welcome sign."""
    for x in (-2.1, 2.1):
        k.box(C["terracotta"], (0.9, 0.9, 3.4), (x, 0, 0))
        k.box(C["stone"], (1.1, 1.1, 0.25), (x, 0, 3.4))
        k.cyl(C["black"], 0.05, 0.4, (x, 0, 3.65), verts=6)
        k.sphere("#ffffff", 0.2, (x, 0, 4.2), "glow")
    k.box(C["steel_dark"], (4.4, 0.4, 0.5), (0, 0, 3.0))
    k.box("#ffffff", (3.0, 0.08, 0.35), (0, -0.25, 3.07), "neon")


def taxi_stand(k):
    """Target group: a rideshare pickup spot. The load balancer sends riders to whichever car is waiting."""
    convertible(k)
    k.cyl(C["black"], 0.05, 2.2, (-1.6, -1.0, 0), verts=6)
    k.box(C["cab"], (0.7, 0.05, 0.5), (-1.6, -1.0, 2.0))


def region_marker(k):
    """Region: a granite obelisk monument at the edge of each region's island."""
    k.box(C["stone_dark"], (1.8, 1.8, 0.5), (0, 0, 0))
    k.box(C["stone"], (1.2, 1.2, 0.6), (0, 0, 0.5))
    k.cyl(C["lime"], 0.45, 4.5, (0, 0, 1.1), verts=4, top=0.25, rot=(0, 0, math.pi / 4))
    k.cone(C["gold"], 0.32, 0.5, (0, 0, 5.6), verts=4)
    for x, y in ((-0.8, -0.8), (0.8, -0.8), (-0.8, 0.8), (0.8, 0.8)):
        k.sphere("#ffffff", 0.12, (x, y, 0.65), "glow")


def az_marker(k):
    """Availability zone: a neighbourhood corner. Blue mailbox and a district sign on a lamp post."""
    k.box(C["blue"], (0.5, 0.5, 0.9), (0.6, 0, 0))
    k.dome(C["blue"], 0.25, (0.6, 0, 0.9), segments=10)
    k.cyl(C["green"], 0.05, 2.4, (-0.3, 0, 0), verts=6)
    k.box(C["green"], (0.9, 0.05, 0.3), (0.1, 0, 2.0))
    k.sphere("#ffffff", 0.15, (-0.3, 0, 2.55), "glow")


# ---------------------------------------------------------------- street props (decoration only)
def convertible(k):
    """A teal convertible cruising the boulevard with a yellow surfboard standing in the back, the way every LA film has it."""
    k.box(C["turq"], (2.3, 1.0, 0.5), (0, 0, 0.25))
    k.box(C["turq_dark"], (0.9, 0.92, 0.2), (-0.35, 0, 0.75))
    k.box(C["black"], (0.6, 0.7, 0.1), (-0.55, 0, 0.78))
    k.box(C["glass_dark"], (0.1, 0.95, 0.4), (0.35, 0, 0.75), rot=(0, 0.6, 0))
    for y in (-0.3, 0.3):
        k.box("#ffffff", (0.2, 0.1, 0.1), (1.12, y, 0.4), "glow")
    k.box(C["yellow"], (0.08, 0.28, 1.2), (-0.95, 0, 0.5), rot=(0, 0.25, 0))
    wheels(k, (-0.75, 0.75), 0.5, r=0.2)


def food_cart(k):
    k.box(C["steel"], (1.4, 0.8, 0.75), (0, 0, 0.3))
    k.box("#ffffff", (1.0, 0.04, 0.3), (0, -0.42, 0.65), "glow")
    wheels(k, (-0.45,), 0.4, r=0.22)
    k.cyl(C["steel"], 0.03, 1.4, (0, 0, 1.05), verts=6)
    k.cone(C["coral"], 1.0, 0.45, (0, 0, 2.3), verts=8, rot=(0, 0, math.pi / 8))
    k.cone(C["turq"], 0.7, 0.33, (0, 0, 2.38), verts=8, rot=(0, 0, math.pi / 8))
    k.cyl(C["steel"], 0.04, 0.75, (0.75, 0, 0), verts=6)


def cafe(k):
    k.box(C["stucco"], (4.6, 2.2, 2.4), (0, 1.0, 0))
    k.box("#ffffff", (3.4, 0.06, 1.0), (0, -0.12, 0.3), "glow")
    k.box(C["coral"], (4.6, 1.0, 0.1), (0, -0.6, 1.6), rot=(math.radians(-15), 0, 0))
    k.box("#ffffff", (1.6, 0.06, 0.32), (0, -0.14, 2.0), "neon")
    gable(k, C["terracotta"], 4.6, 2.2, 2.4, pitch=22)
    for i, x in enumerate((-1.6, 0.0, 1.6)):
        k.cyl(C["white"], 0.4, 0.05, (x, -1.9, 0.7), verts=10)
        k.cyl(C["steel"], 0.04, 0.7, (x, -1.9, 0), verts=6)
        k.cone((C["turq"], C["white"], C["turq"])[i], 0.75, 0.35, (x, -1.9, 1.55), verts=8)
        k.cyl(C["steel"], 0.03, 0.85, (x, -1.9, 0.7), verts=6)


def shop_row(k):
    facades = [(C["stucco"], C["coral"]), (C["turq"], C["gold"]), (C["cream"], C["magenta"])]
    for i, (wall, awn) in enumerate(facades):
        x = -1.7 + i * 1.7
        h = 2.4 + (i % 2) * 0.8
        k.box(wall, (1.65, 3.2, h), (x, 0.4, 0))
        k.box(C["stone"], (1.75, 3.3, 0.15), (x, 0.4, h))
        k.box("#ffffff", (1.2, 0.06, 0.8), (x, -1.22, 0.3), "glow")
        k.box(awn, (1.5, 0.7, 0.08), (x, -1.55, 1.3), rot=(math.radians(-15), 0, 0))
        k.box("#ffffff", (0.9, 0.05, 0.22), (x, -1.23, 1.6), "neon" if i % 2 else "glow")


exec(open(os.path.join(REPO, "worlds/modern-city/blender/fill_models.py")).read())
exec(open(os.path.join(REPO, "worlds/modern-city/blender/actor_models.py")).read())

FACTORIES = {
    "ec2-stucco-lowrise.glb": ec2_stucco,
    "ec2-deco-loft.glb": ec2_deco_loft,
    "ec2-glass-tower.glb": ec2_glass_tower,
    "ec2-crown-tower.glb": ec2_crown_tower,
    "rds-dome.glb": rds_dome,
    "dynamodb-refinery.glb": dynamodb_refinery,
    "s3-warehouse.glb": s3_warehouse,
    "lambda-food-truck.glb": lambda_food_truck,
    "containers-port.glb": containers_port,
    "lb-interchange.glb": lb_interchange,
    "igw-ribbon-bridge.glb": igw_ribbon_bridge,
    "nat-tollbooth.glb": nat_tollbooth,
    "sg-checkpoint.glb": sg_checkpoint,
    "iam-city-hall.glb": iam_city_hall,
    "kms-bank-vault.glb": kms_bank_vault,
    "edge-broadcast-tower.glb": edge_broadcast_tower,
    "messaging-subway.glb": messaging_subway,
    "monitoring-union-station.glb": monitoring_union_station,
    "generic-taqueria.glb": generic_taqueria,
    "subnet-lot.glb": subnet_lot,
    "street-sign.glb": street_sign,
    "fire-hydrant.glb": fire_hydrant,
    "payphone.glb": payphone,
    "vpc-boundary.glb": vpc_boundary,
    "taxi-stand.glb": taxi_stand,
    "region-island.glb": region_marker,
    "az-district.glb": az_marker,
    "prop-convertible.glb": convertible,
    "prop-food-cart.glb": food_cart,
    "prop-cafe.glb": cafe,
    "prop-shop-row.glb": shop_row,
    "actor-pedestrian.glb": actor_pedestrian,
    "actor-car.glb": actor_car,
    "actor-pet.glb": actor_pet,
    "actor-bird.glb": actor_bird,
    "fill-dingbat.glb": fill_dingbat,
    "fill-office.glb": fill_office,
    "fill-warehouse.glb": fill_warehouse,
    "fill-palm-grove.glb": fill_palm_grove,
    "fill-parking.glb": fill_parking,
    "fill-billboard.glb": fill_billboard,
    "fill-skyline-glass.glb": fill_skyline_glass,
    "fill-skyline-deco.glb": fill_skyline_deco,
}

# Resource key -> (file, scale). Keys match worlds/modern-city/resources.md.
LANDMARK = 0.42
SMALL = 0.36
MODELS = {
    "structure:region": ("region-island.glb", LANDMARK),
    "structure:az": ("az-district.glb", LANDMARK),
    "structure:vpc": ("vpc-boundary.glb", LANDMARK),
    "structure:subnet": ("subnet-lot.glb", LANDMARK),
    "family:compute": ("ec2-deco-loft.glb", LANDMARK),
    "family:containers": ("containers-port.glb", LANDMARK),
    "family:serverless": ("lambda-food-truck.glb", LANDMARK),
    "family:database": ("rds-dome.glb", LANDMARK),
    "family:storage": ("s3-warehouse.glb", LANDMARK),
    "family:gateway": ("igw-ribbon-bridge.glb", LANDMARK),
    "family:loadbalancer": ("lb-interchange.glb", LANDMARK),
    "family:edge": ("edge-broadcast-tower.glb", LANDMARK),
    "family:messaging": ("messaging-subway.glb", LANDMARK),
    "family:security": ("kms-bank-vault.glb", LANDMARK),
    "family:monitoring": ("monitoring-union-station.glb", LANDMARK),
    "family:generic": ("generic-taqueria.glb", LANDMARK),
    "aws_instance": ("ec2-deco-loft.glb", LANDMARK),
    "aws_instance.tiny": ("ec2-stucco-lowrise.glb", LANDMARK),
    "aws_instance.small": ("ec2-deco-loft.glb", LANDMARK),
    "aws_instance.large": ("ec2-glass-tower.glb", LANDMARK),
    "aws_instance.huge": ("ec2-crown-tower.glb", LANDMARK),
    "aws_s3_bucket": ("s3-warehouse.glb", LANDMARK),
    "aws_db_instance": ("rds-dome.glb", LANDMARK),
    "aws_dynamodb_table": ("dynamodb-refinery.glb", LANDMARK),
    "aws_lambda_function": ("lambda-food-truck.glb", LANDMARK),
    "aws_lb": ("lb-interchange.glb", LANDMARK),
    "aws_nat_gateway": ("nat-tollbooth.glb", LANDMARK),
    "aws_internet_gateway": ("igw-ribbon-bridge.glb", LANDMARK),
    "aws_security_group": ("sg-checkpoint.glb", LANDMARK),
    "aws_iam_role": ("iam-city-hall.glb", LANDMARK),
    "aws_kms_key": ("kms-bank-vault.glb", LANDMARK),
    "aws_sqs_queue": ("messaging-subway.glb", LANDMARK),
    "aws_route53_zone": ("edge-broadcast-tower.glb", LANDMARK),
    "aws_vpc": ("vpc-boundary.glb", LANDMARK),
    "aws_subnet": ("subnet-lot.glb", LANDMARK),
    "aws_route_table": ("street-sign.glb", SMALL),
    "aws_route_table_association": ("fire-hydrant.glb", SMALL),
    "aws_lb_target_group_attachment": ("fire-hydrant.glb", SMALL),
    "aws_db_subnet_group": ("fire-hydrant.glb", SMALL),
    "aws_eip": ("payphone.glb", SMALL),
    "aws_lb_target_group": ("taxi-stand.glb", SMALL),
}
PROPS = [
    {"key": "prop:convertible", "file": "prop-convertible.glb", "placement": "road", "perDistrict": 3, "scale": 0.34},
    {"key": "prop:taco-cart", "file": "prop-food-cart.glb", "placement": "sidewalk", "perDistrict": 2, "scale": 0.3},
    {"key": "prop:juice-shack", "file": "prop-cafe.glb", "placement": "lot", "perDistrict": 1, "scale": 0.44},
    {"key": "prop:shop-row", "file": "prop-shop-row.glb", "placement": "lot", "perDistrict": 1, "scale": 0.44},
]
AMBIENT_ACTORS = [
    {"key": "actor:pedestrian", "file": "actor-pedestrian.glb", "kind": "walker", "placement": "sidewalk", "perDistrict": 4, "speed": 0.42, "scale": 0.42, "when": "always", "motion": "stride", "wander": 0.12},
    {"key": "actor:car", "file": "actor-car.glb", "kind": "vehicle", "placement": "lane", "perDistrict": 2, "speed": 1.1, "scale": 0.42, "when": "always", "motion": "cruise", "wander": 0.04},
    {"key": "actor:pet", "file": "actor-pet.glb", "kind": "walker", "placement": "sidewalk", "perDistrict": 2, "speed": 0.5, "scale": 0.46, "when": "always", "motion": "trot", "wander": 0.28},
    {"key": "actor:bird", "file": "actor-bird.glb", "kind": "flyer", "placement": "sky", "perDistrict": 3, "speed": 1.25, "scale": 0.5, "when": "day", "motion": "glide", "wander": 0.22},
]

FILL_CFG = {
    "path": {"color": "#3b3e48", "width": 1.2},
    "density": {"edge": 0.95, "open": 0.72},
    "items": [
        {"file": "models/fill-dingbat.glb", "zone": "open", "weight": 3, "scale": 0.34},
        {"file": "models/fill-office.glb", "zone": "open", "weight": 2, "scale": 0.36},
        {"file": "models/fill-warehouse.glb", "zone": "open", "weight": 2, "scale": 0.38},
        {"file": "models/fill-parking.glb", "zone": "open", "weight": 2, "scale": 0.36},
        {"file": "models/fill-billboard.glb", "zone": "open", "weight": 1, "scale": 0.38},
        {"file": "models/fill-palm-grove.glb", "zone": "any", "weight": 3, "scale": 0.4},
        {"file": "models/fill-skyline-glass.glb", "zone": "edge", "weight": 2, "scale": 0.42},
        {"file": "models/fill-skyline-deco.glb", "zone": "edge", "weight": 2, "scale": 0.42},
    ],
}

kit = Kit(OUT, glow="#ffd479", neon="#5ff0e6")
info = {i["file"]: i for i in kit.build_all(FACTORIES)}

scene = {'background': '#a6d8f5', 'ground': '#8fa874', 'earth': '#c47a52', 'base': '#e9dcc3', 'roof': '#cfd3dc', 'accent': '#ff7f6e', 'glow': '#ffd479', 'skyLight': '#d6ecff', 'groundLight': '#9a8452', 'keyLight': '#ffe2b0', 'keyIntensity': 2.5, 'fillIntensity': 0.9, 'decor': 'blossom', 'fog': 1.0}
night_scene = {'background': '#0a1230', 'ground': '#2c3b3a', 'earth': '#2a2f4a', 'base': '#3a4660', 'roof': '#2a5470', 'accent': '#ff6fa3', 'glow': '#ffd479', 'skyLight': '#637cd2', 'groundLight': '#28355d', 'keyLight': '#b2c5ff', 'keyIntensity': 2.0, 'fillIntensity': 1.0, 'decor': 'blossom', 'fog': 1.0, 'changeGlow': 0.08}
SKY_CFG = {'top': '#3b9bdd', 'horizon': '#c8edff', 'bottom': '#cceaf6', 'sun': {'color': '#fff4c7', 'halo': '#ffd479', 'size': 10, 'direction': [-0.55, 0.25, -0.65]}, 'clouds': {'color': '#f7fbff', 'count': 10, 'opacity': 0.38, 'speed': 0.22}}
NIGHT_SKY_CFG = {'top': '#03091f', 'horizon': '#172b58', 'bottom': '#090d25', 'moon': {'color': '#dbe8ff', 'halo': '#6aa7ff', 'size': 8, 'direction': [-0.55, 0.26, -0.65]}, 'stars': {'color': '#e8f3ff', 'count': 520, 'size': 0.2, 'opacity': 0.9}, 'clouds': {'color': '#6680a7', 'count': 5, 'opacity': 0.11, 'speed': 0.1}}

library = {
    "version": 1,
    "id": WORLD,
    "name": "Modern City",
    "referenceImages": ["docs/images/City-Theme.jpeg"],
    "globe": {"space": "#061a38", "ocean": "#1f78c8", "land": "#82ae55", "coast": "#dff5b2", "ice": "#f4fbff", "atmosphere": "#86d7ff", "stars": "#e3f6ff", "spin": 0.28},
    "palette": {"sky": "#a6d8f5", "ground": "#8fa874", "earth": "#c47a52", "base": "#e9dcc3", "roof": "#cfd3dc", "accent": "#ff7f6e", "glow": "#ffd479"},
    "scene": scene,
    "nightScene": night_scene,
    "streets": {
        "road": "#34363f", "sidewalk": "#d6cfbf", "marking": "#f2c94c", "crosswalk": "#f3efe6",
        "lampPost": "#4a5563", "lampGlow": "#ffd479", "lightPools": False,
        "tree": "#4c9a52", "trunk": "#8a6a4a", "treeStyle": "palm",
    },
    "lighting": {"preset": "day"},
    "camera": {"elevation": 36, "yaw": 45, "minDistance": 7, "maxDistance": 140},
    "models": {
        key: {"file": "models/" + f, "scale": s, "yOffset": 0, "height": round(info[f]["height"] * s, 2)}
        for key, (f, s) in MODELS.items()
    },
    "props": [
        {"file": "models/" + p["file"], "placement": p["placement"], "perDistrict": p["perDistrict"], "scale": p["scale"]}
        for p in PROPS
    ],
    "ambient": {
        "actors": [
            {key: value for key, value in actor.items() if key != "key"} | {"file": "models/" + actor["file"]}
            for actor in AMBIENT_ACTORS
        ]
    },
    "fill": FILL_CFG,
    "preview": "preview.webp",
    "sky": SKY_CFG,
    "nightSky": NIGHT_SKY_CFG,
}
with open(os.path.join(REPO, "public/worlds", WORLD, "library.json"), "w") as fh:
    json.dump(library, fh, indent=2)
    fh.write("\n")

print("EXPORTED", len(info))
for f, i in sorted(info.items()):
    print(f"{f:30s} {i['bytes']:>7d} B  tris {i['triangles']:>5d}  h {i['height']:>5.1f}  fp {i['footprint']:>4.1f}")
