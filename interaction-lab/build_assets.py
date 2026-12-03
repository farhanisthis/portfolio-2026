"""Build the editable Curiosity Field object family and its browser GLB.

blender --background --python-exit-code 1 --python interaction-lab/build_assets.py
"""
from math import cos, sin, pi, sqrt, copysign
from pathlib import Path
import bmesh
import bpy

ROOT = Path(__file__).resolve().parent
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)

def material(name, rgba, roughness, metal=0, transmission=0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*rgba, 1)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = (*rgba, 1)
    bsdf.inputs['Metallic'].default_value = metal
    bsdf.inputs['Roughness'].default_value = roughness
    bsdf.inputs['Transmission Weight'].default_value = transmission
    return mat

porcelain = material('Ivory Porcelain', (.84,.76,.62), .29)
lilac = material('Glazed Amethyst', (.49,.37,.65), .28)
anodized = material('Anodized Champagne', (.52,.30,.119), .30, .95)
titanium = material('Anodized Midnight', (.095,.08,.16), .27, .93)
optical = material('Amber Optical', (.76,.46,.14), .20, .04, .94)
inset = material('Porcelain Inlay', (.252,.153,.31), .28)

def parent(name):
    item = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(item)
    return item

def mesh(name, vertices, faces, surface, owner, detail=None, accents=()):
    data = bpy.data.meshes.new(name)
    # Author in screen-facing XYZ and map to Blender's Z-up convention.
    data.from_pydata([(x,-z,y) for x,y,z in vertices], [], faces)
    data.update()
    model = bpy.data.objects.new(name,data)
    bpy.context.collection.objects.link(model)
    model.parent = owner
    data.materials.append(surface)
    if detail:
        data.materials.append(detail)
        for index in accents:
            data.polygons[index].material_index = 1
    for face in data.polygons:
        face.use_smooth = True
    bm = bmesh.new()
    bm.from_mesh(data)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bad = sum(not edge.is_manifold for edge in bm.edges)
    volume = bm.calc_volume(signed=True)
    if bad or volume <= 0:
        raise ValueError(f'{name} has invalid topology ({bad} edges; volume {volume})')
    bm.to_mesh(data)
    bm.free()
    return model

def signed_pow(v, power):
    return copysign(abs(v)**power, v)

def ring(name, owner, surface, outline, span=(0,2*pi), closed=True, depth=.32, shift=(0,0,0), detail=None, line=False):
    # Swept radial section with a broad face and a rounded inset lip.
    n, m = 84, 28
    verts, faces, accents = [], [], []
    for i in range(n if closed else n+1):
        t = span[0] + (span[1]-span[0])*i/n
        cx,cy,wx,wy,zf = outline(t)
        taper = 1 if closed else .63 + .37*sin(pi*i/n)**.55
        for j in range(m):
            a=2*pi*j/m
            across=signed_pow(cos(a), .69)
            z=signed_pow(sin(a), .76)*depth*taper
            verts.append((cx+wx*across*taper+shift[0],cy+wy*across*taper+shift[1],zf+z+shift[2]))
    for i in range(n):
        nxt=(i+1)%n if closed else i+1
        for j in range(m):
            if line and j in (12,13): accents.append(len(faces))
            faces.append((i*m+j,nxt*m+j,nxt*m+(j+1)%m,i*m+(j+1)%m))
    if not closed:
        faces.append(tuple(reversed(range(m))))
        faces.append(tuple(n*m+j for j in range(m)))
    return mesh(name,verts,faces,surface,owner,detail,accents)

def lens(name, owner, surface, profile, width=1, height=1, ripple=.08, twist=.15, reeds=0):
    n=90
    verts=[(0,0,profile[0][1])]
    for radius,z in profile[1:-1]:
        for i in range(n):
            t=2*pi*i/n
            warped=radius*(1+ripple*cos(3*t+twist)+reeds*radius**6*cos(30*t))
            verts.append((cos(t)*warped*width,sin(t)*warped*height,z+.053*sin(t+twist)*radius**2))
    verts.append((0,0,profile[-1][1]))
    rings=len(profile)-2
    faces=[(0,1+(i+1)%n,1+i) for i in range(n)]
    for ring_index in range(rings-1):
        a=1+n*ring_index
        b=a+n
        faces.extend((a+i,a+(i+1)%n,b+(i+1)%n,b+i) for i in range(n))
    a=1+n*(rings-1)
    faces.extend((a+i,a+(i+1)%n,len(verts)-1) for i in range(n))
    return mesh(name,verts,faces,surface,owner)

def eye(t):
    r=.93+.095*cos(3*t+.55)+.03*sin(2*t)
    w=.27+.075*cos(t-.4)
    return (cos(t)*r*1.21,sin(t)*r*.91,cos(t)*w*1.21,sin(t)*w*.91,.12*sin(t+.3)+.085*cos(2*t+.6))
aperture=parent('Aperture')
ring('Pressed porcelain eyelet',aperture,porcelain,eye,depth=.265,detail=inset,line=True)

def bridge_form(t):
    r=.76+.085*cos(2*t+.3)
    return (cos(t)*r*1.38,sin(t)*r,.25*cos(t),.25*sin(t),.13*sin(2*t-.3))
bridge=parent('Bridge')
ring('Milled open link',bridge,anodized,bridge_form,span=(.66,5.58),closed=False,depth=.235,detail=titanium,line=True)

optic=parent('Optic')
lens('Optical triplet',optic,optical,[(0,-.24),(.23,-.244),(.5,-.242),(.75,-.23),(.88,-.20),
    (.96,-.145),(1,-.055),(.99,.055),(.95,.15),(.84,.232),(.71,.283),(.54,.319),(.36,.337),(.18,.347),(0,.35)],
    width=1.01,height=.84,ripple=.12,reeds=.015)
ring('Inset optical seat',optic,titanium,lambda t:(.844*cos(t)*(1+.12*cos(3*t+.15)),.702*sin(t)*(1+.12*cos(3*t+.15)),
    .042*cos(t),.047*sin(t),-.18),depth=.065)

pleat=parent('Pleat')
lens('Radial pleat',pleat,lilac,[(0,-.23),(.3,-.22),(.58,-.22),(.80,-.20),(.96,-.12),(1,-.035),
    (.99,.075),(.92,.14),(.79,.23),(.57,.266),(.37,.24),(.18,.205),(0,.20)],width=1.08,height=.86,ripple=.024,reeds=.026)
ring('Inside pressed rim',pleat,titanium,lambda t:(.93*cos(t),.74*sin(t),.025*cos(t),.025*sin(t),-.163),depth=.024)

fold=parent('Fold')
verts=[]
rows, sides=46,36
for i in range(rows+1):
    t=i/rows
    x=(t-.5)*2.7
    taper=max(.11, sin(pi*t)**.43)
    twist=-.53+1.13*t
    for j in range(sides):
        a=2*pi*j/sides
        y=.59*taper*signed_pow(cos(a),.84)
        z=.24*taper*signed_pow(sin(a),.72)
        verts.append((x,y*cos(twist)-z*sin(twist)+.17*cos(2*pi*t+.3),
            z*cos(twist)+y*sin(twist)+.26*sin(pi*t)-.12))
faces=[(i*sides+j,(i+1)*sides+j,(i+1)*sides+(j+1)%sides,i*sides+(j+1)%sides)
    for i in range(rows) for j in range(sides)]
faces.extend((tuple(reversed(range(sides))),tuple(rows*sides+j for j in range(sides))))
mesh('Twisted pressed porcelain',verts,faces,porcelain,fold,inset,
    [index for index in range(rows*sides) if index%sides in (17,18) and 4 < index//sides < rows-4])

stud=parent('Stud')
lens('Offset satin stud',stud,anodized,[(0,-.30),(.4,-.29),(.69,-.256),(.82,-.17),(.90,-.06),
    (.88,.06),(.80,.18),(.66,.26),(.52,.286),(.40,.29),(.28,.27),(.14,.26),(0,.254)],
    width=1.04,height=.83,ripple=.15)
lens('Vitreous stud insert',stud,lilac,[(0,.219),(.13,.222),(.30,.224),(.36,.25),(.37,.285),(.34,.32),(.24,.346),(.12,.351),(0,.352)],height=.85)

# Export at shared origins for runtime posing. Space the editable library in the .blend.
bpy.ops.export_scene.gltf(filepath=str(ROOT/'field.glb'),export_format='GLB',export_yup=True,export_materials='EXPORT')
for i, object in enumerate((aperture,fold,optic,bridge,pleat,stud)):
    object.location=((i%3-1)*3.45,0,(1-i//3)*3.3)
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'curiosity-field.blend'))
