"""Build three authored implicit sculptures in Blender's background mode."""
import base64
import bmesh
import bpy
import gzip
import json
import math
import struct
import sys
from pathlib import Path

import numpy as np
from mathutils import Euler, Vector


# Coordinates are front x, depth y, height z. Scales are anisotropic field radii.
# The final positive field in each design is the bud used in its release study.
DESIGNS = {
    "a": {
        "name": "Mantle", "release": (1.25, -.18, -.58), "pivot": (.46, -.05, .68),
        "entries": [
            ((-.31, .02, .48), (1.28, .91, 1.41), -.46, 2.1),
            ((-.55, .24, 1.14), (.89, .79, .91), -.29, 1.8),
            ((.16, -.41, .20), (.76, .94, .87), -.43, 1.9),
            ((.37, .29, -.50), (.72, .75, 1.12), -.41, 1.9),
            ((-.92, .09, -.38), (.86, .65, .67), .19, 1.5),
            ((-.69, .29, -.79), (.61, .72, .61), .20, 1.5),
            ((.65, .11, -1.04), (.72, .66, .77), -.33, 1.72),
            ((.59, -.06, .67), (.79, .63, .61), .24, 1.64),
        ],
    },
    "b": {
        "name": "Crest", "release": (1.10, -.10, .80), "pivot": (-.32, -.04, .62),
        "entries": [
            ((-.45, .34, -.40), (1.83, .72, .65), .02, 2.0),
            ((-1.45, .18, -.22), (1.03, .55, .45), .54, 1.8),
            ((-2.02, -.06, .26), (.66, .37, .39), .54, 1.74),
            ((-.83, .40, .06), (.98, .68, .77), -.38, 1.79),
            ((-.35, .18, .44), (1.05, .72, .79), -.50, 1.80),
            ((.12, -.17, .73), (.87, .66, .90), -.54, 1.90),
            ((.74, -.23, .38), (1.17, .59, .63), -.66, 1.80),
            ((1.37, -.10, .02), (1.02, .44, .41), -.53, 1.77),
            ((1.77, -.10, -.30), (.72, .43, .42), -.48, 1.78),
            ((.18, -.59, -.45), (.77, .69, .56), -.19, -1.82),
            ((.47, -.04, 1.15), (.63, .52, .58), -.26, 1.72),
        ],
    },
    "c": {
        "name": "Tandem", "release": (.81, -.30, -1.13), "pivot": (-.52, -.05, .19),
        "entries": [
            ((-.48, .04, .72), (1.12, .95, 1.09), .25, 2.12),
            ((-.96, .49, .64), (.77, .75, .70), .10, 1.65),
            ((-.42, -.40, .54), (.75, .75, .80), .30, 1.60),
            ((.02, .14, .38), (.73, .63, .75), .72, 1.6),
            ((.41, .23, -.26), (.72, .62, .76), -.01, 1.55),
            ((.74, -.19, -.35), (.77, .72, .70), .56, 1.82),
            ((.55, -.28, -.91), (.59, .63, .62), -.24, 1.7),
        ],
    },
}
FUSION_STEPS = 28


def shape(design, quality, release=0):
    field = bpy.data.metaballs.new(design["name"] + " field")
    field.resolution = quality
    field.render_resolution = quality
    field.threshold = .68
    object_ = bpy.data.objects.new(design["name"], field)
    bpy.context.collection.objects.link(object_)
    for i, (centre, radii, roll, strength) in enumerate(design["entries"]):
        element = field.elements.new(type='ELLIPSOID')
        centre = Vector(centre)
        if i == len(design["entries"]) - 1:
            centre += Vector(design["release"]) * release
        element.co = centre
        element.radius = 1.13
        element.size_x, element.size_y, element.size_z = radii
        element.rotation = Euler((0, roll, 0)).to_quaternion()
        element.stiffness = abs(strength)
        element.use_negative = strength < 0

    bpy.context.view_layer.objects.active = object_
    object_.select_set(True)
    bpy.ops.object.convert(target='MESH')
    object_ = bpy.context.object
    if field.users == 0:
        bpy.data.metaballs.remove(field)
    if design["name"] == "Crest" and quality < .08:
        remesh = object_.modifiers.new("Concave surface refinement", 'REMESH')
        remesh.mode = 'VOXEL'
        remesh.voxel_size = .042
        bpy.ops.object.modifier_apply(modifier=remesh.name)
    smooth = object_.modifiers.new("Relax the reconstructed surface", 'SMOOTH')
    smooth.factor = .57
    smooth.iterations = 7 if quality < .08 else 4
    bpy.ops.object.modifier_apply(modifier=smooth.name)
    triangulate = object_.modifiers.new("Stable triangle topology", 'TRIANGULATE')
    bpy.ops.object.modifier_apply(modifier=triangulate.name)
    limit = 16000 if quality < .08 else 6200
    if len(object_.data.polygons) > limit:
        decimate = object_.modifiers.new("Review triangle budget", 'DECIMATE')
        decimate.ratio = limit / len(object_.data.polygons)
        bpy.ops.object.modifier_apply(modifier=decimate.name)
    for face in object_.data.polygons:
        face.use_smooth = True
    return object_


def dimensions(mesh):
    values = np.array([v.co[:] for v in mesh.vertices], dtype=np.float32)
    lower, upper = values.min(axis=0), values.max(axis=0)
    return (lower + upper) / 2, 3.75 / float(max(upper - lower))


def normalize(mesh, origin, scale):
    for vert in mesh.vertices:
        vert.co = (vert.co - Vector(origin)) * scale
    mesh.update()


def num_islands(mesh):
    neighbours = [[] for _ in mesh.vertices]
    for edge in mesh.edges:
        a, b = edge.vertices
        neighbours[a].append(b)
        neighbours[b].append(a)
    remaining = set(range(len(neighbours)))
    count = 0
    while remaining:
        count += 1
        flood = [remaining.pop()]
        while flood:
            for i in neighbours[flood.pop()]:
                if i in remaining:
                    remaining.remove(i)
                    flood.append(i)
    return count


def audit(mesh):
    topology = bmesh.new()
    topology.from_mesh(mesh)
    result = {
        "triangles": len(mesh.polygons), "vertices": len(mesh.vertices),
        "components": num_islands(mesh),
        "nonManifoldEdges": sum(not e.is_manifold for e in topology.edges),
        "volume": round(topology.calc_volume(signed=True), 5),
    }
    topology.free()
    return result


def morphs(object_, design):
    object_.shape_key_add(name="Basis")
    focus = Vector(design["pivot"])
    for title in ("Stretch", "Compress", "Transfer", "Bud"):
        key = object_.shape_key_add(name=title)
        for point, vertex in zip(key.data, object_.data.vertices):
            x, y, z = vertex.co
            if title == "Stretch":
                point.co = (.90*x + .20*z, .92*y, 1.22*z)
            elif title == "Compress":
                point.co = (1.19*x - .11*z, 1.08*y, .80*z)
            elif title == "Transfer":
                swell = math.tanh((x-z)*.95)
                point.co = (x+.20*swell, y*(1+.23*swell), z-.15*swell)
            else:
                offset = vertex.co - focus
                influence = math.exp(-offset.length_squared / .70)
                point.co = (x+.34*influence, y-.45*influence, z+.24*influence)
        key.value = 0


def export_glb(object_, path):
    bpy.ops.object.select_all(action='DESELECT')
    object_.select_set(True)
    bpy.context.view_layer.objects.active = object_
    bpy.ops.export_scene.gltf(filepath=str(path), export_format='GLB', use_selection=True,
                              export_morph=True, export_morph_normal=True,
                              export_animations=False, export_apply=False)


def remove(object_):
    data = object_.data
    bpy.data.objects.remove(object_, do_unlink=True)
    if data.users == 0:
        bpy.data.meshes.remove(data)


def web_axes(values):
    return values[:, [0, 2, 1]] * [1, 1, -1]


def frame_bytes(mesh):
    values = np.array([v.co[:] for v in mesh.vertices], dtype=np.float32)
    normals = np.array([v.normal[:] for v in mesh.vertices], dtype=np.float32)
    indices = np.array([p.vertices[:] for p in mesh.polygons], dtype='<u2')
    grid = np.clip(np.rint(web_axes(values) * 8192), -32767, 32767).astype('<i2')
    directions = np.clip(np.rint(web_axes(normals)*127), -127, 127).astype('i1')
    return struct.pack('<II', len(values), indices.size) + grid.tobytes() + directions.tobytes() + indices.tobytes()


def bake(key, output, preview):
    design = DESIGNS[key]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    master = shape(design, .039)
    origin, scale = dimensions(master.data)
    normalize(master.data, origin, scale)
    measure = audit(master.data)
    assert measure["components"] == 1 and measure["nonManifoldEdges"] == 0 and measure["volume"] > 0
    print("MASTER", key, measure, flush=True)
    measure["candidate"] = design["name"]
    morphs(master, design)
    export_glb(master, output / (key + ".glb"))
    remove(master)
    if preview:
        return measure

    data = bytearray(struct.pack('<I', FUSION_STEPS))
    islands = []
    for i in range(FUSION_STEPS):
        phase = i / (FUSION_STEPS - 1)
        release = phase * phase * (3 - 2 * phase)
        frame = shape(design, .092, release)
        normalize(frame.data, origin, scale)
        islands.append(num_islands(frame.data))
        data.extend(frame_bytes(frame.data))
        remove(frame)
    print("RELEASE", key, islands, flush=True)
    assert islands[0] == 1 and islands[-1] == 2 and set(islands) == {1, 2}
    compressed = gzip.compress(data, compresslevel=8, mtime=0)
    encoded = base64.b64encode(compressed).decode("ascii")
    (output / (key + "-fusion.json")).write_text(json.dumps(encoded), encoding="utf-8")
    measure["releaseSamples"] = FUSION_STEPS
    measure["releaseComponents"] = islands
    return measure


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else []
    output = Path(__file__).parent / "models"
    output.mkdir(exist_ok=True)
    candidates = [x for x in args if x in DESIGNS] or list(DESIGNS)
    preview = "--preview" in args
    stats_path = output / "geometry.json"
    stats = json.loads(stats_path.read_text()) if stats_path.exists() else {}
    for key in candidates:
        stats[key] = bake(key, output, preview)
    stats_path.write_text(json.dumps(stats, indent=2) + "\n", encoding="utf-8")
