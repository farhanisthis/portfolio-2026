import * as THREE from 'three'
import { ease, FIN_COUNT, journeyDepth, mix, readingBay, stations, uncoil } from './path'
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
const porcelain = new THREE.Color('#c1b8a4')

function spinePoint(u: number, pose: Pose, out: THREE.Vector3) {
  const p = uncoil(u, pose)
  const a = (u - .5) * mix(2.48 * Math.PI, 1.86 * Math.PI, pose.opening) + mix(0.27, -0.1, pose.opening)
  const compact = 0.83 + 0.17 * Math.sin(u * Math.PI)
  const x = mix(2.29 * compact, 4.88, pose.opening) * Math.sin(a) + 0.31 * Math.sin(2 * a) + pose.passage * Math.sin(a) * 0.42
  const y = mix(1.22 * compact, 2.67, pose.opening) * Math.cos(a) + mix(0.56 * (u - 0.5), -0.05, pose.opening) + Math.sin(a*2 + 0.28) * 0.18 * pose.opening
  const z = mix(3.35 * (u - 0.5) + 0.56 * Math.sin(2 * a), 0.52 * Math.sin(2 * a) - 0.3, pose.opening)
    + pose.passage * (2.7 * Math.sin(a + 0.24) + 1.2 * Math.cos(a))
  let spread = 0
  let rise = 0
  let bend = 0
  stations.forEach((station, index) => {
    const distance = u - station
    const bay = readingBay(index, pose)
    const pocket = Math.exp(-Math.pow(distance / 0.085, 2))
    spread += distance * pocket * bay * 2.5
    rise += pocket * bay * [0.13, -0.37, -0.12][index]
    bend += pocket * bay * [0.82, -0.39, 1.13][index]
  })
  const pathX = (u - 0.5) * 13.7 + spread
  const pathY = -0.09 - 1.45 * u + Math.sin((u + 0.08) * TAU) * 0.25 + rise
  const pathZ = journeyDepth + 0.89 * Math.sin(u * TAU - 0.35) - 1.18 + u * 0.72 + bend
  return out.set(
    mix(x, pathX, p),
    mix(y, pathY, p),
    mix(z, pathZ, Math.max(p, ease(0.20, 0.52, pose.progress) * (0.4 + 0.55 * Math.sin(Math.PI * u) ** 2))),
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
  const unfold = uncoil(u, pose)
  const a = (u - 0.5) * mix(2.48 * Math.PI, 1.86 * Math.PI, pose.opening) + mix(0.27, -0.1, pose.opening)
  spinePoint(u, pose, center)
  spinePoint(u + 0.0005, pose, tangent).sub(center).normalize()

  // The same cross section turns from a wound blade into an oblique section through the path.
  span.set(0.63 * Math.sin(a), 0.78 * Math.cos(a), 0.66 + 0.22 * Math.sin(a * 3))
  const bayFold = stations.reduce((fold, station, index) => fold + readingBay(index, pose) * Math.exp(-Math.pow((u-station)/0.09, 2)) * [-0.47, 0.3, -0.4][index], 0)
  span.lerp(cameraFacing, unfold).addScaledVector(vertical, unfold * (-0.41 + 0.39 * Math.cos(u * TAU * 2.3) + bayFold))
  span.addScaledVector(tangent, -span.dot(tangent)).normalize()
  across.crossVectors(tangent, span).normalize()
  const bay = stations.reduce((peak, station) => Math.max(peak, Math.exp(-Math.pow((u - station) / 0.066, 2))), 0)
  let shoulder = 0
  let splay = 0
  stations.forEach((station, index) => {
    const distance = Math.abs(u - station)
    const height = readingBay(index, pose) * Math.exp(-Math.pow((distance - 0.104) / 0.025, 2))
    shoulder += height
    splay += height * Math.sign(u - station)
  })
  const rhythm = 0.12 * Math.sin(2 * TAU * u + 0.5) + 0.07 * Math.sin(3 * TAU * u)
  const width = mix(mix(0.78 + 0.34 * Math.sin(u * Math.PI) + rhythm, 0.47 + rhythm, pose.opening), 0.63 + 0.82 * bay + rhythm, unfold)
  return { width, unfold, shoulder, splay }
}

function finPoint(v: number, frame: ReturnType<typeof finFrame>, out: THREE.Vector3) {
  const { width, unfold, shoulder, splay } = frame
  const curve = Math.sin(v * 1.45) * width
  const camber = (1 - Math.cos(v * Math.PI / 2)) * mix(0.36, 0.58, unfold) + v * v * v * 0.11
  const rearEdge = Math.pow(Math.max(0, -v), 1.5) * unfold
  const liftedEdge = rearEdge * shoulder
  out.copy(center).addScaledVector(span, curve).addScaledVector(across, camber)
  out.x += rearEdge * splay * 0.86
  out.y += liftedEdge * 1.26
  out.z -= liftedEdge * 0.54
  return out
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
        const frame = finFrame(u, pose)
        const { unfold, shoulder } = frame
        const accent = stations.some((station) => Math.abs(u - station) < 0.012)
        for (let step = 0; step <= SECTIONS; step++) {
          const v = step / SECTIONS * 2 - 1
          finPoint(v, frame, point)
          const taper = 0.26 + 0.74 * Math.sqrt(Math.max(0, 1 - v * v))
          for (let side = 0; side < SIDES; side++) {
            const angle = side / SIDES * TAU
            const breadth = 1 + 0.12 * Math.sin(TAU * u * 3) + shoulder * 0.25
            const axial = Math.cos(angle) * taper * mix(0.114, 0.104, unfold) * breadth
            const thickness = Math.sin(angle) * (0.027 + 0.031 * taper) * breadth
            fins.positions.setXYZ(vertex,
              point.x + tangent.x * axial + across.x * thickness,
              point.y + tangent.y * axial + across.y * thickness,
              point.z + tangent.z * axial + across.z * thickness,
            )
            tint.copy(neutral).lerp(underside, (1 - Math.sin(angle)) * 0.24).lerp(porcelain, pose.atmosphere * 0.83)
            if (accent) tint.lerp(stationColor, ease(0.48, 0.86, unfold))
            fins.colors?.setXYZ(vertex++, tint.r, tint.g, tint.b)
          }
        }
      }
      refresh(fins)

      vertex = 0
      for (const offset of railOffsets) {
        for (let step = 0; step <= PIPE_SLICES; step++) {
          finPoint(offset, finFrame(step / PIPE_SLICES, pose), point)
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
  return finPosition(u, railOffsets[0], pose, out)
}

export function finPosition(u: number, crossSection: number, pose: Pose, out: THREE.Vector3) {
  return finPoint(crossSection, finFrame(u, pose), out)
}
