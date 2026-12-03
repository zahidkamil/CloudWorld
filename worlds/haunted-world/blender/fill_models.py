"""Haunted World ambient fabric: the graveyards, groves, ruins and ridge that fill the ground between the estate's districts.

This file is read by build_library.py (it shares its helpers, the colour table `C` and `W`), not run on its own.
Every model is original. The look of each is described, with its film or place reference, in resources.md as `fill:*`.
"""


def fill_graveyard(k):
    """A family graveyard: leaning headstones, a Celtic cross, a spiked iron fence, candle stubs and rising teal wisps."""
    k.box(C["earth"], (5.4, 4.8, 0.12), (0, 0, 0))
    k.box(C["frost"], (1.0, 4.8, 0.14), (2.0, 0, 0))
    stones = ((-1.9, -0.9), (-0.7, -1.1), (0.5, -0.8), (-1.6, 0.7), (-0.2, 0.9), (1.2, 0.5), (-2.2, 1.7))
    for i, (x, y) in enumerate(stones):
        tombstone(k, x, y, 0.12, 0.55 + (i % 2) * 0.15, 0.7 + (i % 3) * 0.15, (i % 3 - 1) * 0.12)
    k.box(C["stone_light"], (0.16, 0.12, 1.5), (1.9, 1.2, 0.12))
    k.box(C["stone_light"], (0.7, 0.12, 0.16), (1.9, 1.2, 1.0))
    iron_spikes(k, -2.5, 2.5, -2.2, 0.12, 12, 0.7)
    for x, y in ((-1.2, -1.6), (0.9, -1.5), (-2.3, 0.0)):
        candle(k, x, y, 0.12, 0.3)
    for a, (x, y) in enumerate(((-1.0, 0.0), (1.4, -0.2))):
        k.sphere(W, 0.17, (x, y, 1.0 + a * 0.4), "neon", scale=(1, 1, 1.7), segments=8, rings=5)


def fill_mausoleum(k):
    """A moss-stained mausoleum: four stone columns, a slate gabled roof, a glowing door with teal runes and candle urns."""
    k.box(C["stone_dark"], (4.4, 4.0, 0.3), (0, 0, 0))
    k.box(C["stone"], (3.0, 2.6, 2.0), (0, 0.3, 0.3))
    k.prism(C["slate"], 3.4, 3.0, 1.2, (0, 0.3, 2.3), ridge="x")
    for x in (-1.3, -0.45, 0.45, 1.3):
        k.cyl(C["stone_light"], 0.14, 2.0, (x, -1.25, 0.3), verts=8)
    k.box(C["stone_light"], (3.2, 0.5, 0.25), (0, -1.25, 2.3))
    stone_door(k, 0, -1.02, 0.9, 1.5, glow=True)
    k.box(W, (0.5, 0.06, 0.1), (0, -1.05, 1.95), "neon")
    for x in (-1.9, 1.9):
        k.cyl(C["stone_light"], 0.2, 0.6, (x, -1.6, 0.3), verts=8)
        candle(k, x, -1.6, 0.9, 0.3)
    k.sphere(C["moss"], 0.5, (-1.6, 1.0, 0.6), scale=(1.4, 1, 0.7), segments=8, rings=5)


def fill_cypress(k):
    """A stand of dark cypress around a mossy clearing, with a lantern burning among the trunks and one pale wisp."""
    k.cyl(C["moss"], 2.4, 0.1, (0, 0, 0), verts=14)
    for x, y, s in ((-1.6, -0.8, 1.7), (-0.4, 1.2, 2.1), (1.5, 0.6, 1.8), (0.9, -1.4, 1.4), (-2.0, 1.0, 1.3)):
        yew(k, x, y, s)
    k.box(C["iron"], (0.06, 0.06, 1.0), (0.2, -0.2, 0.1))
    k.box(W, (0.2, 0.2, 0.28), (0.2, -0.2, 1.1), "glow")
    k.sphere(W, 0.16, (1.2, 1.7, 1.2), "neon", scale=(1, 1, 1.7), segments=8, rings=5)


def fill_dead_grove(k):
    """Two twisted dead trees strung with orange fairy lights, a teal ghost drifting between them. Hollow-tree gothic."""
    k.cyl(C["earth"], 2.4, 0.12, (0, 0, 0), verts=12)
    for x, y, h, tilt in ((-1.0, 0.0, 3.4, 0.12), (1.3, 0.6, 2.8, -0.14)):
        k.cyl(C["bark"], 0.3, h, (x, y, 0.12), verts=7, top=0.12, rot=(tilt, -tilt * 0.5, 0))
        for i, (length, yaw, z) in enumerate(((1.4, 0.4, 0.55), (1.2, 2.2, 0.7), (1.0, 4.0, 0.82))):
            k.cyl(C["bark"], 0.09, length, (x, y, h * z), verts=5, top=0.02, rot=(0, 0.9, yaw + i))
            k.sphere(W, 0.08, (x + math.cos(yaw + i) * 0.7, y + math.sin(yaw + i) * 0.7, h * z + 0.5), "glow", segments=6, rings=4)
    k.sphere(W, 0.3, (0.1, -0.7, 1.1), "neon", scale=(1, 1, 1.7), segments=10, rings=6)
    k.cone(W, 0.24, 0.6, (0.1, -0.7, 0.4), "neon", verts=6, rot=(math.pi, 0, 0))


def fill_chapel(k):
    """A ruined chapel: a broken back wall with one glowing pointed window, fallen stone, a buttress and a teal rune circle."""
    k.box(C["cobble"], (5.4, 4.6, 0.15), (0, 0, 0))
    k.box(C["stone"], (4.4, 0.6, 3.2), (0, 1.6, 0.15))
    k.box(C["stone_dark"], (1.4, 0.7, 0.5), (1.6, 1.6, 3.35))
    arch_window(k, 0, 1.27, 1.0, 0.9, 1.6)
    k.box(C["stone"], (0.6, 3.0, 2.4), (-2.0, 0.2, 0.15))
    k.box(C["stone"], (0.6, 2.0, 1.2), (2.0, 0.6, 0.15))
    k.box(C["stone_dark"], (0.5, 0.9, 2.6), (-1.3, 1.1, 0.15), rot=(0, 0, 0))
    for x, y, a in ((-0.6, -0.3, 0.3), (0.9, -0.8, 1.1), (1.4, 0.2, 2.0), (-1.2, -1.2, 0.7)):
        k.box(C["stone"], (0.5, 0.4, 0.28), (x, y, 0.15), rot=(0, 0, a))
    k.cyl(W, 0.8, 0.04, (0, -0.4, 0.15), "neon", verts=16)
    for x in (-0.8, 0.8):
        candle(k, x, -0.4, 0.19, 0.35)


def fill_pumpkin_cart(k):
    """A farmer's wagon heaped with pumpkins, two carved and glowing, beside a hanging lantern on an iron post."""
    k.box(C["earth"], (4.8, 3.6, 0.1), (0, 0, 0))
    k.box(C["wood"], (2.8, 1.5, 0.5), (0, 0, 0.55))
    for x in (-0.9, 0.9):
        for y in (-0.85, 0.85):
            k.cyl(C["wood_dark"], 0.5, 0.12, (x, y + (0.06 if y < 0 else -0.06), 0.5), verts=12, rot=(math.pi / 2, 0, 0))
    k.box(C["wood_dark"], (1.8, 0.14, 0.14), (2.2, 0, 0.55))
    for i, (x, y) in enumerate(((-0.8, -0.3), (0.0, 0.3), (0.8, -0.2), (0.3, -0.5), (-0.4, 0.4))):
        jack_o_lantern(k, x, y, 1.05, 0.34, lit=(i < 2))
    k.box(C["iron"], (0.1, 0.1, 2.4), (-2.0, -1.0, 0.1))
    k.box(C["iron"], (0.7, 0.08, 0.08), (-1.65, -1.0, 2.45))
    hanging_lantern(k, -1.3, -1.0, 2.45)


def fill_thorn_hedge(k):
    """A thorn hedge curving round a stone urn of fire: black-green bushes, iron-sharp thorns and tiny glowing teal roses."""
    k.box(C["earth"], (5.2, 3.6, 0.1), (0, 0, 0))
    for i in range(11):
        a = math.pi * i / 10
        x, y = math.cos(a) * 2.2, math.sin(a) * 1.2 - 0.6
        k.sphere("#1f3a33", 0.5 + 0.08 * (i % 3), (x, y, 0.65), scale=(1, 1, 1.1), segments=8, rings=5)
        k.cone(C["iron"], 0.05, 0.28, (x * 1.04, y * 1.04 + 0.05, 1.2), verts=4)
        if i % 3 == 0:
            k.sphere(W, 0.09, (x * 0.98, y - 0.35, 0.9), "neon", segments=6, rings=4)
    k.cyl(C["stone_light"], 0.35, 0.6, (0, -0.4, 0.1), verts=10, top=0.28)
    k.cone(W, 0.26, 0.55, (0, -0.4, 0.7), "glow", verts=6)


def fill_castle_ridge(k):
    """A distant castle on a crag for the horizon: a jagged rock, a crenellated keep, witch-hat towers and a few lit windows."""
    k.cyl(C["earth"], 2.8, 1.6, (0, 0, 0), verts=9, top=1.9)
    k.box(C["stone_dark"], (2.4, 2.0, 5.0), (0, 0, 1.5))
    crenellate(k, C["stone_dark"], 2.4, 2.0, 6.5, size=0.3, gap=0.3, cx=0, cy=0)
    for x, y, h, r in ((-1.5, -0.7, 4.4, 0.5), (1.5, -0.6, 3.6, 0.45), (1.3, 0.9, 5.2, 0.5)):
        turret(k, x, y, 1.5, r, h, 2.0, slits=False, verts=8)
    k.cyl(C["slate_dark"], 1.0, 3.2, (0, 0, 6.8), verts=4, top=0.0, rot=(0, 0, math.pi / 4))
    k.cyl(C["iron"], 0.04, 1.0, (0, 0, 9.9), verts=5)
    for x, z in ((-0.5, 3.4), (0.6, 4.4), (-0.4, 5.4)):
        arch_window(k, x, -1.03, z, 0.3, 0.7)
    k.sphere(W, 0.12, (0, 0, 10.9), "neon")
