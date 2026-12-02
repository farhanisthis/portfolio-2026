import { Color, DoubleSide, Mesh, MeshBasicMaterial, PlaneGeometry, PMREMGenerator, Scene } from 'three'
import type { WebGLRenderer } from 'three'

const panels = [
  { color: '#fff7ef', intensity: 4.6, position: [-4, 4, 4], rotation: [.6, -.45, .2], scale: [8, 3.5, 1] },
  { color: '#cadbe7', intensity: 3.1, position: [4.9, 1, 0], rotation: [0, Math.PI / 2, .28], scale: [5, 2.8, 1] },
  { color: '#e5e9ee', intensity: 2.7, position: [0, 1.6, -5], rotation: [0, 0, 0], scale: [5.6, 2.6, 1] },
  { color: '#dedfd6', intensity: 1.2, position: [0, -5, 0], rotation: [-Math.PI / 2, 0, 0], scale: [8, 5, 1] },
] as const

export function createStudioLighting(renderer: WebGLRenderer) {
  const studio = new Scene()
  studio.background = new Color('#374148')
  const geometry = new PlaneGeometry()
  const materials = panels.map(panel => {
    const material = new MeshBasicMaterial({
      color: new Color(panel.color).multiplyScalar(panel.intensity),
      side: DoubleSide,
      toneMapped: false,
    })
    const light = new Mesh(geometry, material)
    const [x, y, z] = panel.position
    const [rx, ry, rz] = panel.rotation
    const [sx, sy, sz] = panel.scale
    light.position.set(x, y, z)
    light.rotation.set(rx, ry, rz)
    light.scale.set(sx, sy, sz)
    studio.add(light)
    return material
  })
  const generator = new PMREMGenerator(renderer)
  try {
    return generator.fromScene(studio, .028, .1, 28, { size: 128 })
  } finally {
    generator.dispose()
    geometry.dispose()
    materials.forEach(material => material.dispose())
  }
}
