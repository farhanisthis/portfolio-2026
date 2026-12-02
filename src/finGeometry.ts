import * as THREE from 'three'
import { ease, FIN_COUNT, mix, stationReveals, stations } from './path'
import type { Pose } from './path'

const TAU = 2 * Math.PI
const SECTIONS = 14
const SIDES = 10
const PIPE_SLICES = 140
const PIPE_SIDES = 8
const railOffsets = [-0.64, 0.64]
const neutral = new THREE.Color('#9ab1ba')
const underside = new THREE.Color('#526b76')
const stationColor = new THREE.Color('#cfaa72')

function pathAmount(u: number, pose: Pose) {
  return ease(0.43 + u * 0.1, 0.76 + u * 0.128, pose.progress)
}

function spinePoint(u: number, pose: Pose, out: THREE.Vector3) {
  const p = pathAmount(u, pose)
  const a = (u - .5) * mix(2.48 * Math.PI, 1.86 * Math.PI, pose.opening) + mix(0.27, -0.1, pose.opening)
  const compact = 0.83 + 0.17 * Math.sin(u * Math.PI)
  const x = mix(2.29 * compact, 4.86, pose.opening) * Math.sin(a) + 0.23 * Math.sin(2 * a)
  const y = mix(1.22 * compact, 2.45, pose.opening) * Math.cos(a) + mix(0.56 * (u - 0.5), -0.08, pose.opening)
  const z = mix(3.35 * (u - 0.5) + 0.56 * Math.sin(2 * a), 0.42 * Math.sin(2 * a) - 0.3, pose.opening)
  const wave = 0.31 * Math.cos((u - stations[0]) * TAU / (stations[1] - stations[0]))
  let spread = 0
  let rise = 0
  stations.forEach((station, index) => {
    const distance = u - station
    const bay = ease(stationReveals[index] - 0.12, stationReveals[index] + 0.04, pose.progress)
    if (Math.abs(distance) < 0.09) {
      spread += Math.sin(distance / 0.09 * Math.PI) * 0.19 * bay
      rise += Math.cos(distance / 0.09 * Math.PI / 2) * 0.132 * bay
    }
  })
  const pathX = (u - 0.5) * 13.15 + spread
  const pathY = 0.36 - 1.65 * u + wave + rise
  const pathZ = 0.8 * Math.sin(u * TAU - 0.35) - 1.12 + u * 0.7
  return out.set(
    mix(x, pathX, p),
    mix(y, pathY, p),
    mix(z, pathZ, p),
  )
}

const center = new THREE.Vector3()
const tangent = new THREE.Vector3()
const span = new THREE.Vector3()
const across = new THREE.Vector3()
const point = new THREE.Vector3()
const cameraFacing = new THREE.Vector3(0, 0, 1)
const vertical = new THREE.Vector3(0, 1, 0)

function finFrame(u: number, pose: Pose) {
  const unfold = pathAmount(u, pose)
  const a = (u - 0.5) * mix(2.48 * Math.PI, 1.86 * Math.PI, pose.opening) + mix(0.27, -0.1, pose.opening)
  spinePoint(u, pose, center)
  spinePoint(u + 0.0005, pose, tangent).sub(center).normalize()

  // The same cross section turns from a wound blade into an oblique section through the path.
  span.set(0.63 * Math.sin(a), 0.78 * Math.cos(a), 0.66 + 0.22 * Math.sin(a * 3))
  span.lerp(cameraFacing, unfold).addScaledVector(vertical, unfold * (-0.48 + 0.34 * Math.cos(u * TAU * 3)))
  span.addScaledVector(tangent, -span.dot(tangent)).normalize()
  across.crossVectors(tangent, span).normalize()
  const bay = stations.reduce((peak, station) => Math.max(peak, Math.exp(-Math.pow((u - station) / 0.066, 2))), 0)
  const rhythm = 0.055 * Math.sin(3 * TAU * u + 0.5)
  const width = mix(mix(0.78 + 0.34 * Math.sin(u * Math.PI) + rhythm, 0.47 + rhythm, pose.opening), 0.64 + 0.56 * bay, unfold)
  return { width, unfold }
}

function finPoint(v: number, width: number, unfold: number, out: THREE.Vector3) {
  const curve = Math.sin(v * 1.45) * width
  const camber = (1 - Math.cos(v * Math.PI / 2)) * mix(0.42, 0.29, unfold)
  return out.copy(center).addScaledVector(span, curve).addScaledVector(across, camber)
}

function makeMesh(parts: number, sections: number, sides: number, colored: boolean) {
  const vertices = (sections + 1) * sides
  const geometry = new THREE.BufferGeometry()
  const positions = new THREE.BufferAttribute(new Float32Array(parts * vertices * 3), 3)
  positions.setUsage(THREE.DynamicDrawUsage)
  const indices: number[] = []
  for (let part = 0; part < parts; part++) {
    const offset = part * vertices
    for (let ring = 0; ring < sections; ring++) {
      for (let side = 0; side < sides; side++) {
        const next = (side + 1) % sides
        const a = offset + ring * sides + side
        const b = offset + ring * sides + next
        const c = a + sides
        const d = b + sides
        indices.push(a, b, c, b, d, c)
      }
    }
    for (let side = 1; side < sides - 1; side++) {
      indices.push(offset, offset + side + 1, offset + side)
      const end = offset + sections * sides
      indices.push(end, end + side, end + side + 1)
    }
  }
  geometry.setIndex(indices)
  geometry.setAttribute('position', positions)
  const colors = colored ? new THREE.BufferAttribute(new Float32Array(parts * vertices * 3), 3) : null
  if (colors) {
    colors.setUsage(THREE.DynamicDrawUsage)
    geometry.setAttribute('color', colors)
  }
  return { geometry, positions, colors }
}

function refresh(mesh: ReturnType<typeof makeMesh>) {
  mesh.positions.needsUpdate = true
  if (mesh.colors) mesh.colors.needsUpdate = true
  mesh.geometry.computeVertexNormals()
}

export function createStructure() {
  const fins = makeMesh(FIN_COUNT, SECTIONS, SIDES, true)
  const rails = makeMesh(railOffsets.length, PIPE_SLICES, PIPE_SIDES, false)
  const tint = new THREE.Color()

  return {
    fins: fins.geometry,
    rails: rails.geometry,
    update(pose: Pose) {
      let vertex = 0
      for (let index = 0; index < FIN_COUNT; index++) {
        const u = index / (FIN_COUNT - 1)
        const { width, unfold } = finFrame(u, pose)
        const accent = stations.some((station) => Math.abs(u - station) < 0.012)
        for (let step = 0; step <= SECTIONS; step++) {
          const v = step / SECTIONS * 2 - 1
          finPoint(v, width, unfold, point)
          const taper = 0.26 + 0.74 * Math.sqrt(Math.max(0, 1 - v * v))
          for (let side = 0; side < SIDES; side++) {
            const angle = side / SIDES * TAU
            const breadth = 1 + 0.06 * Math.sin(TAU * u * 3)
            const axial = Math.cos(angle) * taper * mix(0.114, 0.104, unfold) * breadth
            const thickness = Math.sin(angle) * (0.027 + 0.031 * taper) * breadth
            fins.positions.setXYZ(vertex,
              point.x + tangent.x * axial + across.x * thickness,
              point.y + tangent.y * axial + across.y * thickness,
              point.z + tangent.z * axial + across.z * thickness,
            )
            tint.copy(neutral).lerp(underside, (1 - Math.sin(angle)) * 0.24)
            if (accent) tint.lerp(stationColor, ease(0.48, 0.86, unfold))
            fins.colors?.setXYZ(vertex++, tint.r, tint.g, tint.b)
          }
        }
      }
      refresh(fins)

      vertex = 0
      for (const offset of railOffsets) {
        for (let step = 0; step <= PIPE_SLICES; step++) {
          const { width, unfold } = finFrame(step / PIPE_SLICES, pose)
          finPoint(offset, width, unfold, point)
          for (let side = 0; side < PIPE_SIDES; side++) {
            const angle = side / PIPE_SIDES * TAU
            const a = 0.044 * Math.cos(angle)
            const b = 0.044 * Math.sin(angle)
            rails.positions.setXYZ(vertex++, point.x + span.x * a + across.x * b, point.y + span.y * a + across.y * b, point.z + span.z * a + across.z * b)
          }
        }
      }
      refresh(rails)
    },
  }
}

export function stationPosition(u: number, pose: Pose, out: THREE.Vector3) {
  const { width, unfold } = finFrame(u, pose)
  return finPoint(railOffsets[0], width, unfold, out)
}
