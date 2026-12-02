import * as THREE from 'three'
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js'

export type StudyId = 'A' | 'B' | 'C' | 'D' | 'E'
export type Theme = 'dark' | 'ivory'
export const stops = [0, .25, .5, .75, 1]
export const phaseNames = ['Sculpture', 'Identity', 'Three steps', 'Project', 'Final hold']
export const infoCenters = [-3.6, 0, 3.6]
export const tau = Math.PI * 2
export const mix = THREE.MathUtils.lerp

export function smooth(start: number, end: number, value: number) {
  return THREE.MathUtils.smoothstep(value, start, end)
}

export function sequence(progress: number) {
  const index = Math.min(3, Math.floor(progress * 4))
  return [index, smooth(.12, .86, progress * 4 - index)] as const
}

export type Study = {
  root: THREE.Group
  update: (progress: number) => void
  layout?: (host: HTMLElement, lockup: HTMLElement, camera: THREE.Camera) => void
  theme: (theme: Theme) => void
  dispose: () => void
}

export function surfaceMaterial(color: string, roughness: number, metalness: number) {
  return new THREE.MeshPhysicalMaterial({ color, roughness, metalness, clearcoat: .18, side: THREE.DoubleSide })
}

function finish(root: THREE.Group, update: Study['update'], materials: THREE.MeshPhysicalMaterial[],
  dark: string[], ivory: string[]): Study {
  return {
    root,
    update,
    theme(theme) {
      materials.forEach((material, i) => material.color.set((theme === 'ivory' ? ivory : dark)[i % dark.length]))
    },
    dispose() {
      const geometries = new Set<THREE.BufferGeometry>()
      root.traverse(object => {
        if (object instanceof THREE.Mesh) geometries.add(object.geometry)
      })
      geometries.forEach(geometry => geometry.dispose())
      materials.forEach(material => material.dispose())
    },
  }
}

function position(mesh: THREE.Object3D, a: readonly number[], b: readonly number[], k: number) {
  mesh.position.set(mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k))
  mesh.rotation.set(mix(a[3], b[3], k), mix(a[4], b[4], k), mix(a[5], b[5], k))
  mesh.scale.setScalar(mix(a[6], b[6], k))
}

function grid(rows: number, columns: number) {
  const geometry = new THREE.BufferGeometry()
  const values = new THREE.Float32BufferAttribute(new Float32Array((rows + 1) * (columns + 1) * 3), 3)
  values.setUsage(THREE.DynamicDrawUsage)
  const triangles: number[] = []
  for (let row = 0; row < rows; row++) for (let col = 0; col < columns; col++) {
    const a = row * (columns + 1) + col
    const c = a + columns + 1
    triangles.push(a, a + 1, c, a + 1, c + 1, c)
  }
  geometry.setAttribute('position', values)
  geometry.setIndex(triangles)
  return { geometry, values }
}

export function folding(): Study {
  const root = new THREE.Group()
  const materials = ['#9cb2bd', '#ded2b6', '#55747a'].map(color => surfaceMaterial(color, .34, .63))
  const layers = Array.from({ length: 9 }, (_, i) => {
    const { geometry, values } = grid(25, 12)
    const mesh = new THREE.Mesh(geometry, materials[i % 3])
    mesh.frustumCulled = false
    root.add(mesh)
    const level = i - 4
    const station = infoCenters[Math.floor(i / 3)]
    const top = i < 5 ? 1 : -1
    const side = i % 3 - 1
    const poses = [
      [level * .145, level * .195, level * .26, .11 + level * .05, -.22 + level * .085, .45 + level * .065, 1.08],
      [top * (4.18 + .15 * side), top * 1.28 + side * .31, -Math.abs(level) * .22, .37, top * .52, top * .40, .62],
      [station + side * .16, -1.02 + side * .21, side * -.23, .32, .16 + side * .24, .14 * side, .42],
      [1.74 + side * .34, top * 1.78 + side * .11, -.42 - Math.abs(level) * .18, top * -.38, top * .13, -.12, .88],
      [1.89 + side * .44, top * 1.83 + side * .12, -.74 - Math.abs(level) * .21, top * -.52, top * .18, -.17, .98],
    ]
    return { mesh, geometry, values, poses, level }
  })

  function update(progress: number) {
    const [index, blend] = sequence(progress)
    const bends = [1.5, .72, 1.0, .54, .32]
    const curl = mix(bends[index], bends[index + 1], blend)
    for (const { mesh, geometry, values, poses, level } of layers) {
      position(mesh, poses[index], poses[index + 1], blend)
      for (let row = 0; row <= 25; row++) {
        const u = row / 25
        const length = (u - .5) * 5.5
        const width = .95 * Math.sin(Math.PI * (.14 + .72 * u)) ** .65
        for (let col = 0; col <= 12; col++) {
          const v = col / 6 - 1
          const crease = Math.hypot(v - .26 * Math.sin(u * 5.5 + level * .21), .075)
          const wave = (u - .5) * 1.6
          values.setXYZ(row * 13 + col, length + v * .32, width * v * Math.cos(wave) + curl * .52 * crease,
            v * width * Math.sin(wave) + curl * (.62 * Math.cos(u * Math.PI * 1.6) - .58 * crease))
        }
      }
      values.needsUpdate = true
      geometry.computeVertexNormals()
    }
  }
  return finish(root, update, materials, ['#a9bec6', '#d5bea1', '#688d92'], ['#455f68', '#8d674b', '#658181'])
}

export function minimal(): Study {
  const root = new THREE.Group()
  const materials = ['#d2c0a7', '#85b0af', '#a3b4b6'].map(color => surfaceMaterial(color, .44, .47))
  const resolution = 42
  const field = new MarchingCubes(resolution, materials[0], false, false, 48000)
  field.isolation = 0
  for (let z = 0; z < resolution; z++) for (let y = 0; y < resolution; y++) for (let x = 0; x < resolution; x++) {
    const a = (2 * x / resolution - 1) * 4.5
    const b = (2 * y / resolution - 1) * 4.5
    const c = (2 * z / resolution - 1) * 4.5
    const gyroid = Math.sin(a) * Math.cos(b) + Math.sin(b) * Math.cos(c) + Math.sin(c) * Math.cos(a)
    const radius = Math.hypot(a, b, c)
    field.setCell(x, y, z, Math.min(.26 - Math.abs(gyroid), (4.03 - radius) * .86))
  }
  field.update()
  const geometry = field.geometry
  geometry.computeBoundingSphere()
  const cells = materials.map((material, i) => {
    const mesh = new THREE.Mesh(geometry, material)
    mesh.frustumCulled = false
    root.add(mesh)
    const side = i === 1 ? -1 : 1
    const poses = [
      [i === 2 ? .2 : side * 1.12, i === 2 ? 1.17 : -.24, i === 2 ? -1.84 : (i - .5) * -.75, .21 + i * .6, -.45 + i * .56, .18 + i * .48, i === 2 ? 1.5 : 2.15],
      [i === 2 ? .7 : side * 4.30, i === 2 ? -2.20 : .47 * side, -1.15 - i * .46, .31 + i * .56, .16 + i * .43, -.15 + i * .38, i === 2 ? 1.02 : 1.74],
      [infoCenters[i], -.99, -.52 - i * .18, .31 + i * .69, .55 - i * .62, -.34 + i * .19, .96],
      [i === 2 ? 4.65 : i === 0 ? 5.28 : -.98, i === 2 ? -1.84 : 1.44, i === 2 ? -.66 : -1.25, .67 + i * .53, -.48 + i * .81, .62 + .14 * i, 1.4],
      [i === 2 ? 4.80 : i === 0 ? 5.39 : -.94, i === 2 ? -1.94 : 1.50, -1.82 - i * .32, .84 + i * .51, -.49 + i * .73, .77 + i * .14, 1.56],
    ]
    return { mesh, poses }
  })
  return finish(root, progress => {
    const [index, blend] = sequence(progress)
    cells.forEach(({ mesh, poses }) => position(mesh, poses[index], poses[index + 1], blend))
  }, materials, ['#d6c5a7', '#80a5a4', '#729192'], ['#7b5f45', '#557d7d', '#8c8073'])
}

export function origami(): Study {
  const root = new THREE.Group()
  const materials = ['#d7bd8d', '#597276', '#e9e5d3'].map(color => surfaceMaterial(color, .52, .44))
  const facets = Array.from({ length: 12 }, (_, i) => {
    const group = new THREE.Group()
    const hinge = new THREE.Group()
    const index = i % 4
    const angle = i / 12 * tau
    const left = -.62 - .25 * Math.sin(angle * 2)
    const right = .84 + .18 * Math.cos(angle)
    const length = 1.35 + .38 * Math.sin(angle * 3 + .6)
    const panel = (width: number, tip: number, material: THREE.Material) => {
      const geometry = new THREE.BufferGeometry()
      geometry.setAttribute('position', new THREE.Float32BufferAttribute([0, -.44, 0, 0, length, 0, width, tip, .12], 3))
      geometry.computeVertexNormals()
      return new THREE.Mesh(geometry, material)
    }
    group.add(panel(left, .35 + .22 * Math.sin(angle), materials[i % 3]))
    hinge.add(panel(right, .32 + .20 * Math.cos(angle), materials[(i + 1) % 3]))
    group.add(hinge)
    root.add(group)
    const spread = i % 2 ? 1 : -1
    const spine = i / 11
    const station = infoCenters[Math.floor(i / 4)]
    const edge = i < 6 ? 1 : -1
    const poses = [
      [(spine - .5) * 4.25 + .46 * Math.sin(angle), Math.sin(spine * Math.PI) * 2.05 - 1.30, 1.03 * Math.sin(angle * 1.42), .44 * Math.cos(angle), .55 * Math.sin(angle), -.76 + spine * 2.25 + .28 * spread, 1.1],
      [spread * (3.23 + .28 * index), Math.sin(angle) * 1.52, -.55 - .34 * index, .16 * index, spread * .44, angle * .51, .79],
      [station + (index - 1.5) * .37, -1.16 + index * .07, -.24 * index, -.32 + index * .14, index * .37, (index - 1.5) * .59, .64],
      [1.66 + (i % 6 - 2.5) * .78, edge * (1.67 + .10 * index), -.88 - .16 * index, edge * 1.12, .38 * index, edge * .42, .78],
      [1.79 + (i % 6 - 2.5) * .80, edge * (1.77 + .12 * index), -1.13 - .20 * index, edge * 1.23, .39 * index, edge * .57, .92],
    ]
    return { group, hinge, poses, spread }
  })
  const folds = [1.36, .84, .62, 1.22, 1.68]
  return finish(root, progress => {
    const [index, blend] = sequence(progress)
    facets.forEach(({ group, hinge, poses, spread }) => {
      position(group, poses[index], poses[index + 1], blend)
      hinge.rotation.y = spread * mix(folds[index], folds[index + 1], blend)
    })
  }, materials, ['#dfc59b', '#67868a', '#d8e0d8'], ['#9f7149', '#41616b', '#8e8d85'])
}
