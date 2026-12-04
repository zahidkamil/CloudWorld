"""Haunted World ambient actors: an original classic-monster Halloween ensemble.

This file is read by build_library.py and shares its helpers, palette `C`, emissive placeholder `W`, and `BAT`.
The silhouettes draw on gothic and Halloween cinema without copying any film character. Each moving piece is marked
with `kit.part(...)`; models face Blender -Y, which exports as three.js +Z.
"""


def _glowing_eyes(k, x, y, z, spacing=0.1, role="glow", radius=0.035):
    for ex in (-spacing, spacing):
        k.sphere(W, radius, (x + ex, y, z), role, segments=6, rings=4)


def actor_zombie(k):
    """A friendly shambling graveyard zombie in a torn indigo undertaker coat, mismatched boots and lantern eyes."""
    k.part("legL", k.box(C["stone_dark"], (0.2, 0.25, 0.72), (-0.15, 0, 0), rot=(0.08, 0, -0.04)))
    k.part("legR", k.box(C["black"], (0.2, 0.25, 0.62), (0.15, 0.03, 0), rot=(-0.1, 0, 0.06)))
    body = [
        k.box(C["siding"], (0.62, 0.34, 0.75), (0, 0, 0.68), rot=(0.06, 0, -0.06)),
        k.box(C["velvet"], (0.5, 0.07, 0.16), (0, -0.2, 1.13), rot=(0.08, 0, 0)),
        k.sphere("#7d9278", 0.24, (0.04, -0.01, 1.58), scale=(0.9, 0.86, 1.05), segments=10, rings=6),
        k.box(C["black"], (0.44, 0.22, 0.12), (0.02, 0.04, 1.74), rot=(0.08, 0, -0.08)),
        k.box(C["bone"], (0.18, 0.05, 0.08), (0.06, -0.23, 1.45), rot=(0, 0, 0.1)),
    ]
    k.part("body", *body)
    k.part("body", *_glow_parts(k, [(0.0, -0.22, 1.61), (0.14, -0.21, 1.6)], "glow"))
    k.part("armL", k.box("#7d9278", (0.17, 0.2, 0.72), (-0.43, -0.2, 0.85), rot=(-0.75, 0, -0.08)))
    k.part("armR", k.box("#7d9278", (0.17, 0.2, 0.65), (0.43, 0.02, 0.82), rot=(0.12, 0, 0.12)))
    k.part("coat", k.box(C["siding_dark"], (0.72, 0.08, 0.42), (0, 0.18, 0.6), rot=(-0.12, 0, 0)))


def _glow_parts(k, centers, role):
    return [k.sphere(W, 0.04, center, role, segments=6, rings=4) for center in centers]


def actor_bat(k):
    """A broad-winged indigo bat with scalloped membranes, tall ears and bright teal eyes."""
    body = [
        k.sphere(BAT, 0.25, (0, 0, 0.36), scale=(0.72, 1.18, 1.0), segments=10, rings=6),
        k.sphere(BAT, 0.17, (0, -0.25, 0.45), segments=9, rings=5),
        k.cone(BAT, 0.09, 0.25, (-0.1, -0.24, 0.56), verts=5, rot=(0.18, 0, -0.12)),
        k.cone(BAT, 0.09, 0.25, (0.1, -0.24, 0.56), verts=5, rot=(0.18, 0, 0.12)),
    ]
    k.part("body", *body)
    _glowing_eyes(k, 0, -0.41, 0.48, spacing=0.07, role="neon", radius=0.035)
    for eye in [o for o in k.collection.objects if o.get("cw_role") == "neon"]:
        if not eye.get("cw_part"):
            k.part("body", eye)
    left = k.mesh(
        BAT,
        [(0, 0, 0.42), (-0.5, -0.08, 0.64), (-1.05, 0.02, 0.36), (-0.78, 0.1, 0.05), (-0.45, 0.05, 0.24)],
        [(0, 1, 2, 3, 4)],
    )
    right = k.mesh(
        BAT,
        [(0, 0, 0.42), (0.5, -0.08, 0.64), (1.05, 0.02, 0.36), (0.78, 0.1, 0.05), (0.45, 0.05, 0.24)],
        [(0, 4, 3, 2, 1)],
    )
    k.part("wingL", left)
    k.part("wingR", right)
    k.part("tail", k.cone(BAT, 0.16, 0.38, (0, 0.22, 0.28), verts=5, rot=(-math.pi / 2, 0, 0)))


def actor_dracula(k):
    """An elegant vampire lord in black evening clothes, a crimson-lined cape, gold medallion and high collar."""
    k.part("legL", k.box(C["black"], (0.18, 0.24, 0.78), (-0.14, 0, 0)))
    k.part("legR", k.box(C["black"], (0.18, 0.24, 0.78), (0.14, 0, 0)))
    body = [
        k.box(C["black"], (0.62, 0.34, 0.82), (0, 0, 0.76)),
        k.box(C["bone"], (0.26, 0.06, 0.34), (0, -0.2, 1.18)),
        k.sphere(C["bone"], 0.22, (0, -0.01, 1.75), scale=(0.86, 0.82, 1.05), segments=10, rings=6),
        k.box(C["black"], (0.43, 0.2, 0.15), (0, 0.03, 1.9)),
        k.box(C["velvet"], (0.55, 0.08, 0.22), (0, 0.08, 1.46), rot=(-0.25, 0, 0)),
        k.sphere(C["gold"], 0.08, (0, -0.25, 1.37), segments=8, rings=5),
    ]
    k.part("body", *body)
    k.part("body", *_glow_parts(k, [(-0.08, -0.2, 1.79), (0.08, -0.2, 1.79)], "glow"))
    k.part("armL", k.box(C["black"], (0.17, 0.22, 0.72), (-0.42, 0, 0.84), rot=(0.05, 0, -0.08)))
    k.part("armR", k.box(C["black"], (0.17, 0.22, 0.72), (0.42, 0, 0.84), rot=(-0.05, 0, 0.08)))
    cape = k.mesh(
        C["velvet"],
        [(-0.42, 0.13, 1.48), (0.42, 0.13, 1.48), (0.62, 0.25, 0.22), (0, 0.32, 0.02), (-0.62, 0.25, 0.22)],
        [(0, 1, 2, 3, 4)],
    )
    k.part("cape", cape)


def actor_vampire(k):
    """A moonlit vampire countess with a bell-shaped velvet gown, winged collar, silver hair and teal eyes."""
    k.part("legL", k.box(C["black"], (0.15, 0.2, 0.42), (-0.12, 0, 0)))
    k.part("legR", k.box(C["black"], (0.15, 0.2, 0.42), (0.12, 0, 0)))
    body = [
        k.cyl(C["velvet"], 0.5, 1.12, (0, 0, 0.36), verts=10, top=0.24),
        k.box(C["black"], (0.5, 0.28, 0.46), (0, 0, 1.24)),
        k.sphere(C["bone"], 0.2, (0, -0.01, 1.87), scale=(0.86, 0.82, 1.05), segments=10, rings=6),
        k.sphere(C["frost"], 0.22, (0, 0.07, 2.0), scale=(1.05, 0.82, 0.7), segments=10, rings=6),
        k.box(C["gold"], (0.4, 0.07, 0.08), (0, -0.18, 1.62)),
    ]
    k.part("body", *body)
    k.part("body", *_glow_parts(k, [(-0.075, -0.19, 1.91), (0.075, -0.19, 1.91)], "neon"))
    k.part("armL", k.box(C["bone"], (0.14, 0.18, 0.65), (-0.38, -0.02, 1.03), rot=(-0.12, 0, -0.16)))
    k.part("armR", k.box(C["bone"], (0.14, 0.18, 0.65), (0.38, -0.02, 1.03), rot=(0.12, 0, 0.16)))
    k.part("cape", k.box(C["slate_dark"], (0.82, 0.08, 1.28), (0, 0.2, 0.52), rot=(-0.12, 0, 0)))


def actor_frankenstein(k):
    """A towering stitched laboratory creation with a square moss-green head, neck bolts and heavy iron boots."""
    k.part("legL", k.box(C["black"], (0.28, 0.34, 0.78), (-0.2, 0, 0)))
    k.part("legR", k.box(C["black"], (0.28, 0.34, 0.78), (0.2, 0, 0)))
    body = [
        k.box(C["stone_dark"], (0.86, 0.48, 0.92), (0, 0, 0.72)),
        k.box("#78917d", (0.58, 0.4, 0.5), (0, 0, 1.64)),
        k.box(C["black"], (0.62, 0.42, 0.16), (0, 0.03, 2.12)),
        k.box(C["iron"], (0.9, 0.16, 0.12), (0, 0.18, 1.56)),
        k.cyl(C["iron"], 0.07, 0.32, (-0.38, 0, 1.66), verts=8, rot=(0, math.pi / 2, 0)),
        k.cyl(C["iron"], 0.07, 0.32, (0.38, 0, 1.66), verts=8, rot=(0, math.pi / 2, 0)),
        k.box(C["velvet"], (0.2, 0.05, 0.07), (0, -0.23, 1.78)),
    ]
    k.part("body", *body)
    k.part("body", *_glow_parts(k, [(-0.12, -0.22, 1.94), (0.12, -0.22, 1.94)], "glow"))
    k.part("armL", k.box("#78917d", (0.25, 0.3, 0.92), (-0.58, 0, 0.82), rot=(0.04, 0, -0.08)))
    k.part("armR", k.box("#78917d", (0.25, 0.3, 0.92), (0.58, 0, 0.82), rot=(-0.04, 0, 0.08)))


def actor_mummy(k):
    """An ancient linen-wrapped mummy with layered frost-white bandages, outstretched arms and a teal scarab."""
    k.part("legL", k.box(C["bone"], (0.2, 0.26, 0.72), (-0.14, 0, 0), rot=(0.06, 0, -0.03)))
    k.part("legR", k.box(C["frost"], (0.2, 0.26, 0.66), (0.14, 0.02, 0), rot=(-0.08, 0, 0.04)))
    body = [
        k.box(C["bone"], (0.58, 0.34, 0.82), (0, 0, 0.66)),
        k.sphere(C["bone"], 0.23, (0, -0.01, 1.65), scale=(0.86, 0.82, 1.08), segments=10, rings=6),
    ]
    for z in (0.78, 0.98, 1.18, 1.48, 1.66, 1.82):
        body.append(k.box(C["frost"], (0.63 if z < 1.4 else 0.45, 0.06, 0.08), (0, -0.19, z), rot=(0, 0, (z * 0.7) % 0.22 - 0.11)))
    k.part("body", *body)
    k.part("body", k.box(W, (0.18, 0.05, 0.22), (0, -0.22, 1.29), "neon"))
    k.part("armL", k.box(C["frost"], (0.18, 0.22, 0.78), (-0.42, -0.2, 0.88), rot=(-0.75, 0, -0.08)))
    k.part("armR", k.box(C["bone"], (0.18, 0.22, 0.74), (0.42, -0.18, 0.86), rot=(-0.68, 0, 0.08)))
    k.part("bandage", k.box(C["frost"], (0.1, 0.72, 0.08), (0.28, 0.35, 0.92), rot=(0.5, 0.2, 0.25)))


def actor_witch(k):
    """A broom-riding indigo witch with a crooked hat, moonlit cape and a pumpkin lantern under the broom."""
    body = [
        k.cyl(C["siding_dark"], 0.32, 0.82, (0, 0, 0.58), verts=8, top=0.2),
        k.sphere("#8f9a82", 0.19, (0, -0.03, 1.58), segments=9, rings=5),
        k.cyl(C["slate_dark"], 0.42, 0.08, (0, -0.01, 1.74), verts=12),
        k.cone(C["slate"], 0.3, 0.72, (0.05, 0.02, 1.82), verts=9, rot=(0.12, -0.08, 0.08)),
        k.cyl(C["wood"], 0.05, 2.5, (0, 0.55, 0.42), verts=7, rot=(math.pi / 2, 0, 0)),
        k.cone(C["bark"], 0.28, 0.7, (0, 1.5, 0.42), verts=10, rot=(-math.pi / 2, 0, 0)),
    ]
    k.part("body", *body)
    k.part("body", k.sphere(W, 0.13, (0, -0.72, 0.38), "glow", segments=8, rings=5))
    k.part("armL", k.box("#8f9a82", (0.14, 0.18, 0.58), (-0.3, -0.12, 1.05), rot=(-0.55, 0, -0.14)))
    k.part("armR", k.box("#8f9a82", (0.14, 0.18, 0.58), (0.3, -0.12, 1.05), rot=(-0.55, 0, 0.14)))
    k.part("cape", k.box(C["velvet"], (0.78, 0.08, 0.9), (0, 0.2, 0.72), rot=(-0.22, 0, 0)))


def actor_skeleton(k):
    """A moon-white stop-motion skeleton with a rib cage, round skull, articulated limbs and orange eye sparks."""
    k.part("legL", k.box(C["bone"], (0.1, 0.12, 0.82), (-0.14, 0, 0)))
    k.part("legR", k.box(C["bone"], (0.1, 0.12, 0.82), (0.14, 0, 0)))
    body = [
        k.box(C["bone"], (0.1, 0.12, 0.68), (0, 0, 0.78)),
        k.box(C["bone"], (0.48, 0.16, 0.12), (0, 0, 1.39)),
        k.box(C["bone"], (0.38, 0.18, 0.14), (0, 0, 0.78)),
        k.sphere(C["bone"], 0.23, (0, -0.01, 1.76), scale=(0.9, 0.82, 1.0), segments=10, rings=6),
    ]
    for z in (1.02, 1.14, 1.26, 1.38):
        body.append(k.torus(C["bone"], 0.25 - (1.38 - z) * 0.2, 0.035, (0, 0, z), rot=(math.pi / 2, 0, 0), segments=10))
    k.part("body", *body)
    k.part("body", *_glow_parts(k, [(-0.08, -0.2, 1.79), (0.08, -0.2, 1.79)], "glow"))
    k.part("armL", k.box(C["bone"], (0.1, 0.12, 0.76), (-0.38, 0, 0.84), rot=(0.02, 0, -0.08)))
    k.part("armR", k.box(C["bone"], (0.1, 0.12, 0.76), (0.38, 0, 0.84), rot=(-0.02, 0, 0.08)))


def actor_werewolf(k):
    """A hunched moonlit werewolf with a long muzzle, pointed ears, clawed hands, powerful legs and a sweeping tail."""
    k.part("legL", k.box(C["bark"], (0.24, 0.3, 0.78), (-0.19, 0.04, 0), rot=(0.08, 0, -0.08)))
    k.part("legR", k.box(C["bark"], (0.24, 0.3, 0.78), (0.19, 0.04, 0), rot=(-0.08, 0, 0.08)))
    body = [
        k.sphere(C["bark"], 0.48, (0, 0.08, 1.08), scale=(0.82, 0.68, 1.12), segments=10, rings=6),
        k.sphere(C["wood_dark"], 0.3, (0, -0.34, 1.65), scale=(0.86, 1.05, 0.85), segments=10, rings=6),
        k.sphere(C["bark"], 0.18, (0, -0.6, 1.58), scale=(0.78, 1.2, 0.62), segments=8, rings=5),
        k.cone(C["bark"], 0.12, 0.34, (-0.17, -0.31, 1.85), verts=5, rot=(0.15, 0, -0.14)),
        k.cone(C["bark"], 0.12, 0.34, (0.17, -0.31, 1.85), verts=5, rot=(0.15, 0, 0.14)),
        k.box(C["bone"], (0.28, 0.05, 0.06), (0, -0.79, 1.48)),
    ]
    k.part("body", *body)
    k.part("body", *_glow_parts(k, [(-0.08, -0.57, 1.69), (0.08, -0.57, 1.69)], "glow"))
    k.part("armL", k.box(C["wood_dark"], (0.22, 0.26, 0.86), (-0.52, -0.05, 0.86), rot=(0.14, 0, -0.16)))
    k.part("armR", k.box(C["wood_dark"], (0.22, 0.26, 0.86), (0.52, -0.05, 0.86), rot=(-0.14, 0, 0.16)))
    k.part("tail", k.box(C["bark"], (0.15, 0.72, 0.16), (0, 0.53, 0.86), rot=(0.7, 0, 0)))
