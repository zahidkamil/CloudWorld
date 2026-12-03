"""Render transparent model thumbnails for the in-app resource legend.

Run through Blender MCP after world GLBs are built:
    exec(compile(open('<repo>/worlds/_shared/blender/render_legend.py').read(), ..., 'exec'))

Reads each built world's library.json, renders every unique `models` GLB (not props/fill) from a matching three-quarter
view, and writes public/worlds/<id>/legend/<model>.png. Convert to WebP with the command documented in the skill.
"""
import contextlib
import io
import json
import math
import os

import bpy
from mathutils import Vector

REPO = "/Users/zahidkamil/Documents/Learning/KiroweenHackathon/CloudWorld/CloudWorld"
WORLDS = ("modern-city", "haunted-world")
SIZE = 256


def clear_scene():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for collection in list(bpy.data.collections):
        if collection.name != "Collection" and collection.users == 0:
            bpy.data.collections.remove(collection)


def area(name, location, energy, size, color):
    data = bpy.data.lights.new(name, "AREA")
    data.energy = energy
    data.shape = "DISK"
    data.size = size
    data.color = color
    obj = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = location
    return obj


def setup_scene():
    scene = bpy.context.scene
    try:
        scene.render.engine = "BLENDER_EEVEE_NEXT"
    except TypeError:
        pass
    scene.render.resolution_x = SIZE
    scene.render.resolution_y = SIZE
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.film_transparent = True
    scene.render.image_settings.color_depth = "8"
    scene.view_settings.look = "AgX - Medium High Contrast"
    world = bpy.data.worlds.new("Legend World")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.025, 0.035, 0.07, 1)
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.24
    scene.world = world
    cam_data = bpy.data.cameras.new("Legend Camera")
    cam_data.type = "ORTHO"
    cam = bpy.data.objects.new("Legend Camera", cam_data)
    scene.collection.objects.link(cam)
    scene.camera = cam
    area("Key", (5, -7, 9), 850, 5.5, (1.0, 0.86, 0.68))
    area("Fill", (-5, -2, 5), 520, 4.0, (0.45, 0.65, 1.0))
    area("Rim", (2, 5, 7), 700, 3.2, (0.35, 0.85, 1.0))
    return cam


def bounds(objects):
    lo = Vector((1e9, 1e9, 1e9))
    hi = Vector((-1e9, -1e9, -1e9))
    for obj in objects:
        if obj.type != "MESH":
            continue
        for corner in obj.bound_box:
            p = obj.matrix_world @ Vector(corner)
            lo.x, lo.y, lo.z = min(lo.x, p.x), min(lo.y, p.y), min(lo.z, p.z)
            hi.x, hi.y, hi.z = max(hi.x, p.x), max(hi.y, p.y), max(hi.z, p.z)
    return lo, hi


def render_model(cam, world, file):
    scene = bpy.context.scene
    model_path = os.path.join(REPO, "public/worlds", world, file)
    before = set(bpy.data.objects)
    with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
        bpy.ops.import_scene.gltf(filepath=model_path)
    objects = [o for o in bpy.data.objects if o not in before]
    meshes = [o for o in objects if o.type == "MESH"]
    if not meshes:
        return None
    lo, hi = bounds(meshes)
    centre = (lo + hi) / 2
    size = hi - lo
    # Fronts in CloudWorld models face -Y. Eye is front-right-above, matching the in-app isometric camera.
    direction = Vector((0.85, -1.25, 0.78)).normalized()
    cam.location = centre + direction * max(size.length, 4.0) * 2.0
    cam.rotation_euler = (centre - cam.location).to_track_quat("-Z", "Y").to_euler()
    cam.data.ortho_scale = max(size.x * 1.3, size.y * 1.3, size.z * 1.16, 1.4)
    cam.data.lens = 55
    out_dir = os.path.join(REPO, "public/worlds", world, "legend")
    os.makedirs(out_dir, exist_ok=True)
    name = os.path.basename(file).rsplit(".", 1)[0]
    path = os.path.join(out_dir, name + ".png")
    scene.render.filepath = path
    with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
        bpy.ops.render.render(write_still=True)
    for obj in objects:
        bpy.data.objects.remove(obj, do_unlink=True)
    return path


clear_scene()
camera = setup_scene()
rendered = []
for world in WORLDS:
    library = json.load(open(os.path.join(REPO, "public/worlds", world, "library.json")))
    files = sorted({model["file"] for model in library["models"].values()})
    for i, file in enumerate(files, 1):
        path = render_model(camera, world, file)
        if path:
            rendered.append(path)
            print(f"{world} {i}/{len(files)} {os.path.basename(path)}")
print("RENDERED", len(rendered))
