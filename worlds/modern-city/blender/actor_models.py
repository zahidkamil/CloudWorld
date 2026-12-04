"""Modern City ambient actors: original low-poly people, traffic, pets and birds.

This file is read by build_library.py and shares its colour table `C`. Each moving piece is marked with
`kit.part(...)`; the shared Blender kit preserves those names so CloudWorld can instance and animate them.
All models face Blender -Y, which exports as three.js +Z.
"""


def actor_pedestrian(k):
    """A colourful LA pedestrian with a satchel, articulated arms and legs, and a readable street-scale silhouette."""
    k.part("legL", k.box(C["indigo"], (0.16, 0.2, 0.72), (-0.13, 0, 0)))
    k.part("legR", k.box(C["black"], (0.16, 0.2, 0.72), (0.13, 0, 0)))
    body = [
        k.box(C["coral"], (0.55, 0.3, 0.68), (0, 0, 0.7)),
        k.sphere(C["brown"], 0.22, (0, -0.01, 1.56), scale=(0.86, 0.86, 1.05), segments=10, rings=6),
        k.box(C["black"], (0.42, 0.2, 0.12), (0, 0.03, 1.7)),
        k.box(C["turq"], (0.28, 0.1, 0.45), (0.32, 0.11, 0.82)),
        k.box(C["yellow"], (0.5, 0.06, 0.08), (0, -0.18, 1.22)),
    ]
    k.part("body", *body)
    k.part("armL", k.box(C["brown"], (0.14, 0.16, 0.62), (-0.36, 0, 0.76), rot=(0.08, 0, -0.08)))
    k.part("armR", k.box(C["brown"], (0.14, 0.16, 0.62), (0.36, 0, 0.76), rot=(-0.08, 0, 0.08)))


def _car_wheel(k, name, x, y):
    wheel = k.cyl(C["black"], 0.22, 0.14, (x, y, 0.17), verts=12, rot=(0, math.pi / 2, 0))
    hub = k.cyl(C["steel"], 0.09, 0.15, (x, y, 0.17), verts=10, rot=(0, math.pi / 2, 0))
    k.part(name, wheel, hub)


def actor_car(k):
    """A compact coral electric taxi with a white roof, panoramic glass, cyan destination light and spinning wheels."""
    body = [
        k.box(C["coral"], (0.96, 2.15, 0.43), (0, 0, 0.2)),
        k.box(C["coral"], (0.84, 0.72, 0.3), (0, -0.66, 0.63)),
        k.box(C["white"], (0.8, 0.88, 0.48), (0, 0.18, 0.63)),
        k.box(C["glass_dark"], (0.7, 0.08, 0.34), (0, -0.29, 0.71), rot=(0.2, 0, 0)),
        k.box(C["glass"], (0.7, 0.08, 0.3), (0, 0.66, 0.69), rot=(-0.18, 0, 0)),
        k.box(C["black"], (0.42, 0.32, 0.12), (0, 0.14, 1.11)),
    ]
    k.part("body", *body)
    k.part(
        "body",
        k.box("#ffffff", (0.58, 0.05, 0.12), (0, -1.1, 0.43), "glow"),
        k.box("#ffffff", (0.36, 0.05, 0.1), (0, -0.02, 1.18), "neon"),
    )
    _car_wheel(k, "wheelFrontL", -0.5, -0.66)
    _car_wheel(k, "wheelFrontR", 0.5, -0.66)
    _car_wheel(k, "wheelRearL", -0.5, 0.65)
    _car_wheel(k, "wheelRearR", 0.5, 0.65)


def actor_pet(k):
    """A friendly golden street dog with a turquoise collar, floppy ears, articulated legs and a wagging tail."""
    body = [
        k.sphere(C["yellow"], 0.48, (0, 0.08, 0.58), scale=(0.62, 1.0, 0.58), segments=10, rings=6),
        k.sphere(C["yellow"], 0.34, (0, -0.48, 0.72), scale=(0.8, 0.82, 0.9), segments=10, rings=6),
        k.sphere(C["cream"], 0.19, (0, -0.74, 0.65), scale=(0.82, 1.15, 0.65), segments=8, rings=5),
        k.box(C["brown"], (0.12, 0.09, 0.3), (-0.25, -0.48, 0.72), rot=(0.18, 0, -0.2)),
        k.box(C["brown"], (0.12, 0.09, 0.3), (0.25, -0.48, 0.72), rot=(0.18, 0, 0.2)),
        k.box(C["turq"], (0.62, 0.1, 0.1), (0, -0.24, 0.58)),
        k.sphere(C["black"], 0.07, (0, -0.94, 0.67), segments=8, rings=5),
    ]
    k.part("body", *body)
    for name, x, y in (
        ("legFrontL", -0.2, -0.28),
        ("legFrontR", 0.2, -0.28),
        ("legRearL", -0.2, 0.36),
        ("legRearR", 0.2, 0.36),
    ):
        k.part(name, k.box(C["yellow"], (0.13, 0.15, 0.42), (x, y, 0)))
    k.part("tail", k.box(C["yellow"], (0.12, 0.52, 0.12), (0, 0.62, 0.67), rot=(0.65, 0, 0)))


def actor_bird(k):
    """A white-and-coral city gull with a dark eye mask, fan tail and broad articulated wings."""
    body = [
        k.sphere(C["white"], 0.32, (0, 0, 0.32), scale=(0.68, 1.2, 0.68), segments=10, rings=6),
        k.sphere(C["white"], 0.2, (0, -0.36, 0.38), segments=9, rings=5),
        k.cone(C["yellow"], 0.11, 0.28, (0, -0.53, 0.36), verts=6, rot=(math.pi / 2, 0, 0)),
        k.box(C["black"], (0.3, 0.08, 0.08), (0, -0.46, 0.43)),
    ]
    k.part("body", *body)
    k.part("wingL", k.box(C["white"], (0.76, 0.34, 0.07), (-0.46, 0.04, 0.37), rot=(0, 0.08, -0.12)))
    k.part("wingR", k.box(C["white"], (0.76, 0.34, 0.07), (0.46, 0.04, 0.37), rot=(0, -0.08, 0.12)))
    k.part(
        "tail",
        k.box(C["coral"], (0.44, 0.42, 0.06), (0, 0.38, 0.31)),
        k.box(C["white"], (0.12, 0.5, 0.07), (0, 0.4, 0.34)),
    )
