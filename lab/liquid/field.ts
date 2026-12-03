import type { Material } from 'three'
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js'

type Kernel = [number, number, number, number, number, number, number, number]

// The same volumes tighten, stretch off-axis, separate at the neck, and settle together.
const poses: readonly Kernel[][] = [
  [
    [-.25, -.20, -.04, .53, .30, .35, .51, 1.27], [.03, .10, .05, .53, .28, .30, .98, 1.12],
    [.27, .36, -.02, .38, .22, .22, 1.28, .99], [.25, -.19, .20, .42, .24, .23, -.32, 1.11],
    [.49, -.36, .13, .27, .17, .17, -.70, .89], [-.45, -.36, -.10, .33, .19, .25, -.10, .87],
  ],
  [
    [-.43, -.13, -.04, .43, .23, .29, .62, 1.24], [-.11, .07, .05, .53, .17, .19, .36, .90],
    [.37, .27, -.11, .47, .21, .24, .37, 1.10], [.11, -.14, .16, .41, .15, .18, -.26, .93],
    [.49, -.33, .11, .31, .14, .18, -.28, .87], [-.58, -.30, -.07, .33, .22, .23, .6, .91],
  ],
  [
    [-.55, -.12, -.02, .38, .29, .32, .90, 1.25], [-.42, .03, .03, .31, .16, .15, .68, .78],
    [.49, .28, -.15, .40, .23, .23, .63, 1.14], [.23, .07, .17, .39, .13, .18, .48, .82],
    [.49, -.13, .18, .31, .17, .19, -.73, .90], [-.65, -.32, -.12, .27, .20, .24, .64, .89],
  ],
  [
    [-.39, -.13, -.02, .50, .28, .29, .22, 1.18], [-.06, .04, .07, .53, .25, .26, .58, 1.03],
    [.40, .16, -.12, .44, .24, .26, .42, 1.11], [.12, -.24, .17, .46, .21, .22, -.19, .97],
    [.50, -.31, .05, .34, .17, .17, -.34, .84], [-.55, -.30, -.09, .32, .19, .24, .25, .90],
  ],
]
const stops = [0, .34, .63, 1]
export function ease(a: number, b: number, n: number) {
  const t = Math.max(0, Math.min(1, (n - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

export function createField(resolution: number, material: Material) {
  const mesh = new MarchingCubes(resolution, material, false, false, 42000)
  mesh.isolation = .29
  mesh.frustumCulled = false
  const count = resolution * resolution
  const axis = Float32Array.from({length: resolution}, (_, index) => 2 * index / resolution - 1)
  const bounds = (position: number, radius: number) => [
    Math.max(0, Math.floor((position - radius + 1) * resolution / 2)),
    Math.min(resolution - 1, Math.ceil((position + radius + 1) * resolution / 2)),
  ]
  let previous = -1

  function update(value: number) {
    if (value === previous) return
    previous = value
    const segment = value < stops[1] ? 0 : value < stops[2] ? 1 : 2
    const t = ease(stops[segment], stops[segment + 1], value)
    mesh.reset()
    poses[segment].forEach((from, index) => {
      const to = poses[segment + 1][index]
      const [cx, cy, cz, rx, ry, rz, angle, strength] = from.map((v, n) => v + (to[n] - v) * t)
      const c = Math.cos(angle)
      const s = Math.sin(angle)
      const [lx, hx] = bounds(cx, Math.hypot(c * rx, s * ry))
      const [ly, hy] = bounds(cy, Math.hypot(s * rx, c * ry))
      const [lz, hz] = bounds(cz, rz)
      const invX = 1 / (rx * rx), invY = 1 / (ry * ry), invZ = 1 / (rz * rz)
      for (let z = lz; z <= hz; z++) {
        const vertical = (axis[z] - cz) ** 2 * invZ
        for (let y = ly; y <= hy; y++) {
          const dy = axis[y] - cy
          for (let x = lx; x <= hx; x++) {
            const dx = axis[x] - cx
            const i = x + resolution * y + count * z
            const energy = 1 - (c * dx + s * dy) ** 2 * invX - (c * dy - s * dx) ** 2 * invY - vertical
            if (energy > 0) mesh.field[i] += strength * energy * energy * energy
          }
        }
      }
    })
    mesh.update()
  }
  update(0)
  return { mesh, update }
}
