"""Bake the authored Peel control lattice to a closed, indexed GLB.

The cyclic cubic lattice defines C2 longitudinal controls for position and section.
All controls use design-space units. The review page imports the baked mesh.
"""
import json
from pathlib import Path
import struct

import numpy as np

# Center x/y/z, major and minor section radius, and section roll in radians.
# The deep upper return rolls its broad face away from the aperture; the lower
# shoulder turns that face back toward the viewer.
LATTICE = np.array([
    [-1.35,  .72,  .10, .36, .14, -.51],
    [-1.49,  .14,  .28, .53, .18, -.31],
    [-1.22, -.66,  .45, .55, .19,  .03],
    [ -.56,-1.25,  .35, .37, .15,  .61],
    [  .29,-1.35,  .02, .29, .13, 1.14],
    [ 1.05, -.92, -.29, .44, .15,  .83],
    [ 1.50, -.18, -.45, .51, .18,  .30],
    [ 1.33,  .55, -.19, .37, .16, -.21],
    [  .76, 1.14,  .28, .26, .12, -.60],
    [  .03, 1.37,  .60, .31, .14, -.91],
    [ -.64, 1.23,  .52, .42, .15, -.81],
    [-1.06, 1.08,  .30, .41, .14, -.65],
], dtype=np.float64)
RINGS, SIDES = 224, 64


def cubic_periodic(samples):
    count = len(LATTICE)
    coordinate = samples * count
    segment = np.floor(coordinate).astype(int)
    t = (coordinate - segment)[:, None]
    controls = [LATTICE[(segment + i) % count] for i in (-1, 0, 1, 2)]
    a, b, c, d = controls
    weights = [(1-t)**3, 3*t**3-6*t**2+4, -3*t**3+3*t**2+3*t+1, t**3]
    row = sum(control * weight for control, weight in zip(controls, weights)) / 6
    return row


def unit(v):
    return v / np.linalg.norm(v, axis=-1, keepdims=True)


def surface():
    u = np.arange(RINGS) / RINGS
    row = cubic_periodic(u)
    center = row[:, :3]
    tangent = unit(cubic_periodic(u + .0001)[:, :3] - cubic_periodic(u - .0001)[:, :3])
    across = unit(np.cross(tangent, [0, 0, 1]))
    crown = unit(np.cross(across, tangent))
    roll = row[:, 5:6]
    major = across * np.cos(roll) + crown * np.sin(roll)
    minor = crown * np.cos(roll) - across * np.sin(roll)
    theta = (np.arange(SIDES) * 2 * np.pi / SIDES)[None, :, None]
    # Convex asymmetric sections place a softer crown opposite a narrow rolled edge.
    section = np.cos(theta) + .07 * np.cos(theta * 2)
    vault = np.sin(theta) * (1 - .19 * np.cos(theta))
    vertices = center[:, None, :] + (
        major[:, None, :] * row[:, None, 3:4] * section
        + minor[:, None, :] * row[:, None, 4:5] * vault
    )
    rings = np.arange(RINGS)[:, None]
    sides = np.arange(SIDES)[None, :]
    a = rings * SIDES + sides
    b = rings * SIDES + (sides + 1) % SIDES
    c = ((rings + 1) % RINGS) * SIDES + sides
    d = ((rings + 1) % RINGS) * SIDES + (sides + 1) % SIDES
    faces = np.stack((a, c, b, b, c, d), axis=-1).reshape(-1, 3)
    du = np.roll(vertices, -1, axis=0) - np.roll(vertices, 1, axis=0)
    dv = np.roll(vertices, -1, axis=1) - np.roll(vertices, 1, axis=1)
    normals = unit(np.cross(du, dv))
    return vertices.reshape(-1, 3), normals.reshape(-1, 3), faces


def verify(vertices, normals, faces):
    triangles = vertices[faces]
    cross = np.cross(triangles[:, 1] - triangles[:, 0], triangles[:, 2] - triangles[:, 0])
    assert np.min(np.linalg.norm(cross, axis=1)) > 1e-7
    assert np.min(np.sum(unit(cross) * normals[faces[:, 0]], axis=1)) > .88
    edges = np.sort(np.concatenate((faces[:, [0, 1]], faces[:, [1, 2]], faces[:, [2, 0]])), axis=1)
    unique, counts = np.unique(edges, axis=0, return_counts=True)
    assert np.all(counts == 2)
    signed = np.einsum('ij,ij->i', triangles[:, 0], np.cross(triangles[:, 1], triangles[:, 2])).sum() / 6
    assert signed > 0
    assert len(vertices) - len(unique) + len(faces) == 0
    return {'vertices': len(vertices), 'triangles': len(faces), 'volume': round(float(signed), 4),
            'minimumNormalAgreement': round(float(np.min(np.sum(unit(cross) * normals[faces[:, 0]], axis=1))), 4)}


def write_glb(path, vertices, normals, faces):
    data = [vertices.astype('<f4'), normals.astype('<f4'), faces.astype('<u2').reshape(-1)]
    buffers = [value.tobytes() for value in data]
    content = b''.join(buffers)
    views = []
    start = 0
    for i, chunk in enumerate(buffers):
        views.append({'buffer': 0, 'byteOffset': start, 'byteLength': len(chunk), 'target': 34962 if i < 2 else 34963})
        start += len(chunk)
    gltf = {
        'asset': {'version': '2.0', 'generator': 'Peel control lattice baker'},
        'scene': 0, 'scenes': [{'nodes': [0]}],
        'nodes': [{'mesh': 0, 'name': 'Peel'}],
        'meshes': [{'primitives': [{'attributes': {'POSITION': 0, 'NORMAL': 1}, 'indices': 2}]}],
        'buffers': [{'byteLength': len(content)}], 'bufferViews': views,
        'accessors': [
            {'bufferView': 0, 'componentType': 5126, 'count': len(vertices), 'type': 'VEC3',
             'min': vertices.min(axis=0).tolist(), 'max': vertices.max(axis=0).tolist()},
            {'bufferView': 1, 'componentType': 5126, 'count': len(vertices), 'type': 'VEC3'},
            {'bufferView': 2, 'componentType': 5123, 'count': faces.size, 'type': 'SCALAR'},
        ],
    }
    document = json.dumps(gltf, separators=(',', ':')).encode()
    document += b' ' * (-len(document) % 4)
    binary = content + b'\0' * (-len(content) % 4)
    total = 12 + 8 + len(document) + 8 + len(binary)
    path.write_bytes(struct.pack('<4sII', b'glTF', 2, total) +
                     struct.pack('<I4s', len(document), b'JSON') + document +
                     struct.pack('<I4s', len(binary), b'BIN\0') + binary)


if __name__ == '__main__':
    verts, norms, tris = surface()
    print(json.dumps(verify(verts, norms, tris)))
    write_glb(Path(__file__).with_name('peel.glb'), verts, norms, tris)
