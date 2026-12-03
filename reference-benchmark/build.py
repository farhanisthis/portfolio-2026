"""Reconstruct the selected opening silhouette and render the controlled Cycles study."""
from pathlib import Path
from math import cos, sin, pi
import json

import bpy
import bmesh
from mathutils import Vector

ROOT = Path(__file__).resolve().parent
RES = (1200, 750)
SCALE = 140.0

# Front contour landmarks in the source frame. The rear plane adds the visible
# upper-right shoulder. The reference window/viewer is not part of the scene.
PROFILE = [
    (928, 350), (962, 357), (980, 387), (984, 481),
    (993, 489), (1058, 489), (1085, 502), (1098, 527),
    (1086, 552), (1063, 563), (1008, 560), (1005, 571),
    (1009, 608), (1027, 644), (1056, 672), (1101, 688),
    (1130, 716), (1141, 750), (1125, 783), (1096, 804),
    (1064, 801), (1039, 780), (1023, 748), (1016, 721),
    (991, 695), (947, 684), (909, 663), (894, 632),
    (887, 573), (880, 565), (838, 564), (811, 550),
    (800, 526), (804, 507), (821, 492), (866, 487),
    (877, 480), (875, 410), (884, 381), (902, 361),
]
NORMAL = Vector((-.43, -.25, 1)).normalized()


def outline():
    pixels = [Vector(((x-975)/SCALE, (570-y)/SCALE)) for x, y in PROFILE]
    count = len(pixels)
    result = []
    for i, p1 in enumerate(pixels):
        p0, p2, p3 = [pixels[(i + offset) % count] for offset in (-1, 1, 2)]
        direction = (p2 - p0).normalized()
        onward = (p3 - p1).normalized()
        span = (p2-p1).length
        p1h = p1 + direction * min(span,(p1-p0).length*1.7) / 3.0
        p2h = p2 - onward * min(span,(p3-p2).length*1.7) / 3.0
        for j in range(5):
            t = j / 5
            a = 1 - t
            v = a**3*p1 + 3*a*a*t*p1h + 3*a*t*t*p2h + t**3*p2
            result.append(Vector((v.x, v.y, .43*v.x+.25*v.y)))
    return result


def bevel_mesh():
    base = outline()
    count = len(base)
    # The front and rear rollover soften into the same straight side wall.
    cross = [
        (1-sin(i/10*pi/2), .245*(1-cos(i/10*pi/2)))
        for i in range(11)
    ]
    cross += [(1-cos(i/10*pi/2), .64+.19*sin(i/10*pi/2)) for i in range(11)]
    vertices = []
    for inset,depth in cross:
        for i, p in enumerate(base):
            chord = (base[(i+1)%count]-base[(i-1)%count]).normalized()
            inner = chord.cross(NORMAL).normalized()
            # Narrow the bevel at deep concave joints and broaden the low return.
            previous = (p-base[(i-1)%count]).normalized()
            following = (base[(i+1)%count]-p).normalized()
            turn = previous.cross(following).dot(NORMAL)
            width = .159 + .021 * max(0, min(1, -p.y))
            width *= (1 - .12*min(1,max(0,turn*25)))
            shoulder = max(0, min(1, (p.y+.50)/1.15))
            shoulder *= shoulder * (3 - 2*shoulder)
            v = p + inner * (width + .023) * inset - NORMAL * depth * (1+.43*shoulder)
            vertices.append((v.x-.062, 1.030*v.y-.052, v.z))
    faces = []
    for ring in range(len(cross)-1):
        for i in range(count):
            nxt = (i+1)%count
            faces.append((ring*count+i,ring*count+nxt,(ring+1)*count+nxt,(ring+1)*count+i))
    faces.extend([tuple(range(count)),tuple((len(cross)-1)*count+i for i in range(count))])
    mesh = bpy.data.meshes.new("Reconstructed contour")
    mesh.from_pydata(vertices, [], faces)
    winding = bmesh.new()
    winding.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(winding,faces=list(winding.faces))
    winding.to_mesh(mesh)
    winding.free()
    subject = bpy.data.objects.new("Reference contour study",mesh)
    bpy.context.collection.objects.link(subject)
    for face in mesh.polygons:
        face.use_smooth = len(face.vertices)==4
    return subject


def area(name, xyz, target, color, watts, width, height):
    light = bpy.data.lights.new(name,'AREA')
    light.shape = 'RECTANGLE'
    light.size,light.size_y = width,height
    light.color = color
    light.energy = watts
    lamp = bpy.data.objects.new(name,light)
    bpy.context.collection.objects.link(lamp)
    lamp.location = xyz
    lamp.rotation_euler = (Vector(target)-lamp.location).to_track_quat('-Z','Y').to_euler()
    return lamp


def optical():
    material = bpy.data.materials.new("Absorbing dielectric with directed optical rims")
    material.use_nodes = True
    graph = material.node_tree
    bsdf = graph.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = (.024,.009,.071,1)
    bsdf.inputs['Metallic'].default_value = .34
    bsdf.inputs['Roughness'].default_value = .205
    bsdf.inputs['IOR'].default_value = 1.49
    bsdf.inputs['Coat Weight'].default_value = .53
    bsdf.inputs['Coat Roughness'].default_value = .105
    bsdf.inputs['Transmission Weight'].default_value = .10

    geom = graph.nodes.new('ShaderNodeNewGeometry')
    pos = graph.nodes.new('ShaderNodeSeparateXYZ')
    graph.links.new(geom.outputs['Position'],pos.inputs[0])
    norm = graph.nodes.new('ShaderNodeSeparateXYZ')
    graph.links.new(geom.outputs['Normal'],norm.inputs[0])

    height = graph.nodes.new('ShaderNodeMapRange')
    height.inputs['From Min'].default_value = -1.55
    height.inputs['From Max'].default_value = 1.75
    graph.links.new(pos.outputs['Y'],height.inputs['Value'])
    ramp = graph.nodes.new('ShaderNodeValToRGB')
    scheme = [(0,(.95,.24,.075,1)),(.36,(.80,.055,.23,1)),(.65,(.47,.071,.53,1)),(1,(.25,.19,.77,1))]
    for i, (u,color) in enumerate(scheme):
        stop = ramp.color_ramp.elements[i] if i==0 else (
            ramp.color_ramp.elements[-1] if i==len(scheme)-1 else ramp.color_ramp.elements.new(u))
        stop.position,stop.color = u,color
    graph.links.new(height.outputs['Result'],ramp.inputs['Fac'])
    graph.links.new(ramp.outputs['Color'],bsdf.inputs['Emission Color'])

    def math(operation, a, b):
        node = graph.nodes.new('ShaderNodeMath')
        node.operation=operation
        for i,value in enumerate((a,b)):
            if isinstance(value,(float,int)):
                node.inputs[i].default_value=value
            else:
                graph.links.new(value,node.inputs[i])
        return node.outputs[0]
    facing = math('MAXIMUM',norm.outputs['Z'],0)
    rim = math('POWER',math('SUBTRACT',1,facing),1.20)
    edge = math('MULTIPLY',rim,.98)
    side = math('MULTIPLY',math('MAXIMUM',norm.outputs['X'],0),.24)
    strength = math('ADD',math('ADD',edge,side),.015)
    graph.links.new(strength,bsdf.inputs['Emission Strength'])
    return material


def setup():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 38
    scene.cycles.use_denoising = True
    scene.render.resolution_x,scene.render.resolution_y = RES
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.world = bpy.data.worlds.new("Black studio")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes.get('Background').inputs['Strength'].default_value = .045
    camera = bpy.data.objects.new("Matched review camera",bpy.data.cameras.new("Orthographic approximation"))
    bpy.context.collection.objects.link(camera)
    camera.location=(-175/140,-53/140,10)
    camera.data.type='ORTHO'
    camera.data.ortho_scale=RES[0]/SCALE
    scene.camera=camera
    scene.render.image_settings.file_format='PNG'
    scene.render.image_settings.color_mode='RGBA'
    return scene


def render(scene, path):
    scene.render.filepath=str(path)
    bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    scene=setup()
    subject=bevel_mesh()
    finish=optical()
    subject.data.materials.append(finish)
    area("Violet upper left",(-4,2.4,2.15),(0,.3,0),(.25,.20,1),410,2.15,3.1)
    area("Magenta edge",(4,.55,.83),(0,0,0),(1,.22,.65),285,2.6,3.6)
    area("Amber lower",(.68,-4,1.40),(.7,-.7,0),(1,.32,.12),235,2.7,1.55)
    area("Narrow white strip",(2.7,3.4,3.1),(.3,.3,0),(.89,.90,1),310,2.85,.23)
    area("Soft face fill",(-.6,1.3,5.2),(0,0,0),(.47,.34,1),80,4.8,3.5)
    bpy.ops.object.select_all(action='DESELECT')
    subject.select_set(True)
    bpy.context.view_layer.objects.active=subject
    bpy.ops.export_scene.gltf(filepath=str(ROOT/'benchmark.glb'),export_yup=False,
        export_format='GLB',use_selection=True,export_animations=False,export_materials='NONE')
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'benchmark.blend'))
    render(scene,ROOT/'cycles-raw.png')

    clay = bpy.data.materials.new("Neutral clay")
    clay.use_nodes=True
    clay.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.52,.49,.46,1)
    clay.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=.52
    subject.data.materials[0]=clay
    for lamp in bpy.data.lights:
        lamp.color=(1,1,1)
        lamp.energy*=.55
    render(scene,ROOT/'clay-raw.png')
