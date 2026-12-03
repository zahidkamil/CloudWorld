"""Modern City ambient fabric: the LA blocks, groves, lots and skyline that fill the ground between districts.

This file is read by build_library.py (it shares its helpers and the colour table `C`), not run on its own.
Every model is original. The look of each is described, with its film or place reference, in resources.md as `fill:*`.
"""


def fill_dingbat(k):
    """LA dingbat apartment: a stucco box floating over open carport columns, a neon starburst sign, palms either side."""
    k.box(C["paving"], (5.4, 4.8, 0.1), (0, 0, 0))
    k.box(C["black"], (4.6, 0.3, 1.25), (0, 1.9, 0.1))
    for x in (-2.2, -0.75, 0.75, 2.2):
        k.box(C["white"], (0.22, 0.22, 1.25), (x, -1.9, 0.1))
    for x, col in ((-1.4, C["coral"]), (0.0, C["turq"]), (1.4, C["yellow"])):  # cars parked under the building
        k.box(col, (0.95, 0.5, 0.36), (x, 1.2, 0.14))
        k.box(C["glass_dark"], (0.5, 0.44, 0.22), (x - 0.05, 1.2, 0.48))
    k.box(C["stucco"], (5.0, 4.4, 1.9), (0, 0, 1.35))
    k.window_grid(5.0, 4.4, 1.5, 1, 1.6, 4, sides="front")
    k.box(C["stone"], (5.15, 4.55, 0.2), (0, 0, 3.25))
    for a in (0, math.pi / 4, math.pi / 2, 3 * math.pi / 4):  # neon starburst
        k.box("#ffffff", (0.9, 0.05, 0.06), (-1.4, -2.28, 2.45), "neon", rot=(0, a, 0))
    k.box(C["terracotta"], (1.4, 0.1, 0.4), (1.2, -2.26, 2.75))
    hvac(k, 1.2, 0.4, 3.45)
    palm(k, -2.5, -2.3, 3.2)
    palm(k, 2.5, -2.3, 3.6)


def fill_office(k):
    """Five-storey cream office block with glowing floor bands, a ground-floor shop, a bracketed cap and rooftop plant."""
    k.box(C["paving"], (5.4, 5.0, 0.1), (0, 0, 0))
    k.box(C["cream"], (4.2, 3.8, 5.4), (0, 0, 0.1))
    k.window_bands(4.2, 3.8, 1.0, 4, 1.2, band=0.5)
    storefront(k, 4.2, -1.9, C["turq_dark"])
    for x in (-2.1, 2.1):
        for y in (-1.9, 1.9):
            k.box(C["stone"], (0.26, 0.26, 5.4), (x, y, 0.1))
    k.box(C["stone"], (4.6, 4.2, 0.28), (0, 0, 5.5))
    hvac(k, -1.0, 0.6, 5.78)
    hvac(k, 1.0, -0.4, 5.78)
    water_tower(k, 1.3, 1.1, 5.78, 0.8)
    palm(k, -2.8, -2.2, 3.0)


def fill_warehouse(k):
    """Arts District warehouse: red brick, a sawtooth roof, roll-up doors, a huge painted mural and a neon sign."""
    k.box(C["paving"], (5.4, 4.6, 0.1), (0, 0, 0))
    k.box(C["brick"], (4.8, 3.6, 2.4), (0, 0, 0.1))
    for i in range(3):
        k.prism(C["slate"], 1.6, 3.8, 0.9, (-1.6 + i * 1.6, 0, 2.5), ridge="y")
    mural(k, 0, -1.83, 0.7, 4.2, 1.6)
    for x in (-1.9, 1.9):
        k.box(C["steel_dark"], (1.0, 0.08, 1.3), (x, -1.83, 0.1))
    k.box("#ffffff", (1.6, 0.06, 0.3), (0, -1.84, 2.25), "neon")
    k.box(C["brick_dark"], (0.7, 0.7, 1.4), (-1.7, 0.8, 2.5))
    palm(k, 2.7, -2.0, 3.0)


def fill_palm_grove(k):
    """A little palm grove: a dry lawn, a round paved circle with a bench, five palms of different heights."""
    k.box(C["leaf"], (5.2, 4.8, 0.12), (0, 0, 0))
    k.cyl(C["paving"], 1.3, 0.05, (0, 0, 0.12), verts=20)
    for x, y, h in ((-1.9, -1.2, 3.8), (-0.6, 1.5, 3.2), (1.4, 1.2, 4.2), (2.0, -1.2, 3.0), (-2.1, 1.4, 2.8)):
        palm(k, x, y, h, 1.0, 0.12)
    k.box(C["wood"], (1.2, 0.4, 0.1), (0, -0.6, 0.5))
    k.box(C["black"], (0.08, 0.35, 0.5), (-0.5, -0.6, 0.17))
    k.box(C["black"], (0.08, 0.35, 0.5), (0.5, -0.6, 0.17))
    k.cyl(C["black"], 0.05, 1.9, (0.0, 1.0, 0.17), verts=6)
    k.sphere("#ffffff", 0.16, (0.0, 1.0, 2.1), "glow")


def fill_parking(k):
    """A downtown surface lot: asphalt with painted stalls, parked cars in LA colours and two tall glowing light poles."""
    k.box(C["asphalt"], (5.4, 4.8, 0.1), (0, 0, 0))
    for i in range(6):
        for y in (1.2, -1.2):
            k.box(C["white"], (0.07, 1.6, 0.02), (-2.4 + i * 0.96, y, 0.1))
    k.box(C["yellow"], (5.0, 0.07, 0.02), (0, 0, 0.1))
    cars = ((-1.9, 1.2, C["coral"]), (-0.9, 1.2, C["turq"]), (0.1, -1.2, C["white"]), (1.1, 1.2, C["indigo"]), (2.0, -1.2, C["yellow"]))
    for x, y, col in cars:
        k.box(col, (0.55, 1.1, 0.34), (x, y, 0.12))
        k.box(C["glass_dark"], (0.46, 0.55, 0.22), (x, y, 0.44))
    for x in (-2.4, 2.4):
        k.cyl(C["steel_dark"], 0.06, 2.6, (x, 0.0, 0.1), verts=6)
        k.box("#ffffff", (0.5, 0.2, 0.1), (x, 0.0, 2.7), "glow")
    k.box(C["blue"], (0.5, 0.06, 0.5), (-2.5, -2.3, 0.9))
    k.cyl(C["steel"], 0.04, 0.9, (-2.5, -2.3, 0.1), verts=5)


def fill_billboard(k):
    """A roadside billboard on twin steel posts with a lit catwalk and a glowing neon panel, a Sunset Strip landmark."""
    k.box(C["paving"], (3.4, 2.4, 0.1), (0, 0, 0))
    for x in (-1.5, 1.5):
        k.box(C["steel_dark"], (0.2, 0.2, 3.6), (x, 0, 0.1))
    k.box(C["black"], (4.6, 0.2, 1.9), (0, 0, 3.0))
    k.box("#ffffff", (4.2, 0.06, 1.5), (0, -0.12, 3.2), "neon")
    k.box(C["coral"], (1.4, 0.07, 0.9), (-1.2, -0.17, 3.45))
    k.box(C["turq"], (1.4, 0.07, 0.9), (1.2, -0.17, 3.45))
    k.box(C["steel"], (4.6, 0.5, 0.06), (0, -0.4, 2.95))
    for x in (-1.6, 0, 1.6):
        k.box("#ffffff", (0.2, 0.2, 0.1), (x, -0.62, 4.95), "glow")
        k.box(C["black"], (0.06, 0.06, 0.4), (x, -0.4, 4.9))


def fill_skyline_glass(k):
    """A distant glass tower for the skyline: a slim blue shaft with glowing floors, a stepped crown and a red beacon."""
    k.box(C["concrete"], (3.6, 3.6, 0.3), (0, 0, 0))
    k.box(C["glass"], (2.8, 2.8, 11.5), (0, 0, 0.3))
    k.window_bands(2.8, 2.8, 0.7, 10, 1.1, band=0.5)
    for x in (-1.4, 1.4):
        for y in (-1.4, 1.4):
            k.box(C["steel"], (0.14, 0.14, 11.5), (x, y, 0.3))
    k.box(C["glass_dark"], (2.0, 2.0, 1.6), (0, 0, 11.8))
    k.box("#ffffff", (2.3, 2.3, 0.1), (0, 0, 11.75), "neon")
    k.box(C["steel"], (1.2, 1.2, 0.6), (0, 0, 13.4))
    k.cyl(C["steel"], 0.06, 3.0, (0, 0, 14.0), verts=6)
    k.sphere("#ffffff", 0.14, (0, 0, 17.1), "glow")


def fill_skyline_deco(k):
    """A distant stepped Art Deco tower: three cream tiers, vertical fins, a gold pyramid crown and a spire."""
    k.box(C["concrete"], (3.6, 3.6, 0.3), (0, 0, 0))
    for size, z, h in ((3.0, 0.3, 5.0), (2.2, 5.3, 4.0), (1.5, 9.3, 3.0)):
        k.box(C["cream"], (size, size, h), (0, 0, z))
        k.window_bands(size, size, z + 0.3, int(h / 1.0), 1.0, band=0.45)
        for i in range(4):
            t = -size / 2 + i * size / 3
            k.box(C["stone"], (0.14, 0.1, h), (t, -size / 2 - 0.02, z))
        k.box(C["stone"], (size + 0.2, size + 0.2, 0.18), (0, 0, z + h))
    k.cone(C["gold"], 1.1, 1.7, (0, 0, 12.5), verts=4)
    k.cyl(C["steel"], 0.05, 2.2, (0, 0, 14.2), verts=6)
    k.sphere("#ffffff", 0.12, (0, 0, 16.4), "neon")
