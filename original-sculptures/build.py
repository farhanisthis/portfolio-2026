"""Author and bake the three static masters and reversible study shape keys."""
import json
from math import cos, pi, sin, sqrt
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ROOT = Path(__file__).resolve().parent
# Centre x/y/z, section half-width and half-depth, roll in degrees.
MASTERS = {
    "a": ("Spur", [
        [(-1.94,.83,-.15,.25,.14,4),(-1.35,.84,-.09,.29,.16,8),
         (-.75,.68,.03,.38,.18,11),(-.37,.17,.25,.39,.19,16),
         (-.10,-.55,.43,.38,.20,22),(.58,-.98,.54,.44,.19,31),
         (1.24,-.89,.42,.39,.19,35),(1.61,-.50,.18,.30,.16,39),
         (1.68,-.07,.01,.23,.14,43)],
        [(-.84,.57,.01,.21,.14,10),(-.55,.79,.10,.25,.15,15),
         (-.27,1.19,.28,.25,.14,20),(.25,1.36,.40,.24,.13,14),
         (.76,1.18,.34,.20,.12,16)],
    ]),
    "b": ("Fold", [
        [(-1.75,-.85,.81,.48,.145,9),(-1.10,-.90,.88,.59,.16,16),
         (-.24,-.82,.81,.66,.15,27),(.67,-.69,.74,.68,.145,37),
         (1.34,-.40,.43,.61,.16,47),(1.51,.08,-.16,.48,.155,65),
         (1.20,.49,-.66,.51,.15,83),(.45,.62,-.77,.56,.155,104),
         (-.36,.68,-.58,.57,.15,123),(-1.02,.92,-.20,.42,.145,137),
         (-1.44,1.28,.40,.31,.13,146)],
    ]),
    "c": ("Interlock", [
        [(-1.77,.89,-.18,.28,.15,5),(-1.27,.92,-.10,.33,.16,8),
         (-.88,.73,.04,.32,.16,18),(-.68,.35,.18,.27,.15,28),
         (-.58,-.08,.30,.23,.15,37),(-.32,-.40,.36,.212,.135,39)],
        [(-.12,-.40,.34,.245,.14,39),(.39,-.42,.25,.30,.16,34),
         (.72,-.22,.13,.29,.16,27),(.98,.22,.04,.29,.15,19),
         (1.35,.53,-.02,.28,.15,12),(1.86,.59,-.18,.25,.14,8)],
        [(-1.11,-.42,.40,.18,.12,34),(-.96,-.80,.53,.24,.14,41),
         (-.50,-1.10,.64,.29,.15,48),(.17,-1.11,.65,.29,.145,54),
         (.79,-.88,.53,.26,.13,61),(1.19,-.62,.38,.22,.12,67)],
    ]),
}
SIDES = 40
STEPS = 12


def interpolate(knots, coordinate):
    index = min(len(knots)-2, int(coordinate))
    t = coordinate - index
    p0, p1, p2, p3 = [knots[min(len(knots)-1,max(0,index+i))] for i in (-1,0,1,2)]
    return tuple(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t)
                 for a,b,c,d in zip(p0,p1,p2,p3))


def ring_profile(value):
    return abs(value)**.69 * (1 if value>=0 else -1)


def make_loft(title, knots):
    # Parallel-transport the section frame, then apply the independently authored roll.
    stations = (len(knots)-1)*STEPS
    vertices = [tuple(knots[0][:3])]
    previous = None
    side = None
    for row in range(1,stations):
        index = row/STEPS
        x,y,z,width,depth,roll = interpolate(knots,index)
        centre = Vector((x,y,z))
        following = Vector(interpolate(knots,min(len(knots)-1,index+.018))[:3])
        before = Vector(interpolate(knots,max(0,index-.018))[:3])
        tangent = (following-before).normalized()
        if previous is None:
            side = tangent.cross(Vector((0,0,1))).normalized()
        else:
            side = previous.rotation_difference(tangent) @ side
        previous = tangent
        normal = side.cross(tangent).normalized()
        a = roll*pi/180
        major = side*cos(a)+normal*sin(a)
        minor = normal*cos(a)-side*sin(a)
        cap = min(1,row/6.5,(stations-row)/6.5)
        radius = sqrt(cap*(2-cap))
        for i in range(SIDES):
            phi = 2*pi*i/SIDES
            vertex = centre + radius*(major*width*ring_profile(cos(phi))+minor*depth*ring_profile(sin(phi)))
            vertices.append(tuple(vertex))
    vertices.append(tuple(knots[-1][:3]))
    faces = []
    for i in range(SIDES):
        j = (i+1)%SIDES
        faces.append((0,1+i,1+j))
        for row in range(stations-2):
            start=1+row*SIDES
            faces.append((start+i,start+SIDES+i,start+SIDES+j,start+j))
        last=1+(stations-2)*SIDES
        faces.append((len(vertices)-1,last+j,last+i))
    mesh=bpy.data.meshes.new(title)
    mesh.from_pydata(vertices,[],faces)
    winding=bmesh.new()
    winding.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(winding,faces=list(winding.faces))
    winding.to_mesh(mesh)
    winding.free()
    object_=bpy.data.objects.new(title,mesh)
    bpy.context.collection.objects.link(object_)
    return object_


def weld_spur(objects):
    bpy.ops.object.select_all(action='DESELECT')
    for object_ in objects:object_.select_set(True)
    bpy.context.view_layer.objects.active=objects[0]
    bpy.ops.object.join()
    subject=bpy.context.object
    remesh=subject.modifiers.new("Continuous branch junction",'REMESH')
    remesh.mode='VOXEL'
    remesh.voxel_size=.024
    bpy.ops.object.modifier_apply(modifier=remesh.name)
    relax=subject.modifiers.new("Junction relaxation",'SMOOTH')
    relax.factor=.62
    relax.iterations=12
    bpy.ops.object.modifier_apply(modifier=relax.name)
    budget=subject.modifiers.new("Interactive surface budget",'DECIMATE')
    budget.ratio=.57
    bpy.ops.object.modifier_apply(modifier=budget.name)
    return [subject]


def smooth_and_morph(object_):
    for poly in object_.data.polygons:
        poly.use_smooth=True
    object_.shape_key_add(name='Basis')
    bend=object_.shape_key_add(name='Bend')
    stretch=object_.shape_key_add(name='Stretch')
    compression=object_.shape_key_add(name='Compression')
    for index,vertex in enumerate(object_.data.vertices):
        x,y,z=vertex.co
        bend.data[index].co=(x, y+.087*x*x-.12, z+.09*x*y)
        stretch.data[index].co=(1.145*x+.055*y,.936*y,.94*z)
        compression.data[index].co=(.875*x-.037*y,1.055*y,1.055*z)
    for key in (bend,stretch,compression):
        key.value=0
        key.slider_max=1


def preview_material():
    finish=bpy.data.materials.new("Iridescent studio dark")
    finish.diffuse_color=(.13,.095,.22,1)
    finish.use_nodes=True
    node=finish.node_tree.nodes.get('Principled BSDF')
    node.inputs['Base Color'].default_value=(.085,.048,.15,1)
    node.inputs['Metallic'].default_value=.5
    node.inputs['Roughness'].default_value=.19
    node.inputs['Coat Weight'].default_value=.52
    node.inputs['Coat Roughness'].default_value=.16
    return finish


def make_studio():
    scene=bpy.context.scene
    scene.world=bpy.data.worlds.new('Review world')
    scene.world.use_nodes=True
    scene.world.node_tree.nodes.get('Background').inputs['Strength'].default_value=.13
    camera=bpy.data.objects.new('Three-quarter camera',bpy.data.cameras.new('Camera'))
    bpy.context.collection.objects.link(camera)
    camera.location=(2.55,1.3,6.9)
    camera.rotation_euler=(-camera.location).to_track_quat('-Z','Y').to_euler()
    scene.camera=camera
    for name,position,color,power,width,height in (
        ('Lavender key',(-3.7,3.4,3.8),(.56,.45,1),460,3.7,2.1),
        ('Magenta strip',(4,1.0,2.0),(1,.20,.56),390,.70,3.9),
        ('Warm lower fill',(1,-3.7,2),(1,.56,.28),260,2.0,.85),
        ('White strip',(-.55,4.7,1.7),(.87,.93,1),300,2.7,.33),
        ('Blue rear',(-3,1,-3),(.30,.44,1),420,2.2,2.2),
    ):
        source=bpy.data.lights.new(name,'AREA')
        source.shape='RECTANGLE'
        source.color=color
        source.energy=power
        source.size=width
        source.size_y=height
        obj=bpy.data.objects.new(name,source)
        bpy.context.collection.objects.link(obj)
        obj.location=position
        obj.rotation_euler=(-obj.location).to_track_quat('-Z','Y').to_euler()
    scene.render.engine='CYCLES'
    scene.cycles.samples=48
    scene.cycles.use_denoising=True


def bake(id_, name, lofts):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    parts=[make_loft(name+(f' section {i+1}' if len(lofts)>1 else ''),knots) for i,knots in enumerate(lofts)]
    if id_=='a':
        parts=weld_spur(parts)
        parts[0].name=name
    finish=preview_material()
    for object_ in parts:
        smooth_and_morph(object_)
        object_.data.materials.append(finish)
    bpy.ops.object.select_all(action='DESELECT')
    for object_ in parts:
        object_.select_set(True)
    bpy.context.view_layer.objects.active=parts[0]
    bpy.ops.export_scene.gltf(filepath=str(ROOT/'models'/f'{id_}.glb'), export_yup=False,
        export_format='GLB', export_animations=False, export_materials='NONE',
        use_selection=True, export_morph=True, export_morph_normal=True)
    make_studio()
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'models'/f'{id_}.blend'))
    stats={'parts':len(parts),'vertices':0,'triangles':0,'nonmanifoldEdges':0,
           'nonAdjacentOverlaps':0,'interPartOverlaps':0}
    trees=[]
    for obj in parts:
        obj.data.calc_loop_triangles()
        mesh=bmesh.new()
        mesh.from_mesh(obj.data)
        stats['vertices']+=len(obj.data.vertices)
        stats['triangles']+=len(obj.data.loop_triangles)
        stats['nonmanifoldEdges']+=sum(not edge.is_manifold for edge in mesh.edges)
        mesh.free()
        triangles=[face.vertices[:] for face in obj.data.loop_triangles]
        tree=BVHTree.FromPolygons([tuple(v.co) for v in obj.data.vertices],triangles,all_triangles=True)
        stats['interPartOverlaps']+=sum(len(tree.overlap(other)) for other in trees)
        trees.append(tree)
        stats['nonAdjacentOverlaps']+=sum(
            a<b and not set(triangles[a]).intersection(triangles[b]) for a,b in tree.overlap(tree)
        )
    return stats


if __name__=='__main__':
    (ROOT/'models').mkdir(exist_ok=True)
    stats={id_:bake(id_,name,lofts) for id_,(name,lofts) in MASTERS.items()}
    print(json.dumps(stats,indent=2))
    (ROOT/'models'/'geometry.json').write_text(json.dumps(stats,indent=2)+'\n',encoding='utf8')
