import * as THREE from 'three'
import { lerp } from './studies'
import type { Pose, Study } from './studies'

const TAU = 2 * Math.PI
const UP = new THREE.Vector3(0, 0, 1)
const INNER = new THREE.Vector3(0, 1, 0)

function makeSurface(slices: number, sides: number, closed: boolean) {
  const geometry = new THREE.BufferGeometry()
  const rings = closed ? slices : slices + 1
  const positions = new THREE.BufferAttribute(new Float32Array(rings * sides * 3), 3)
  positions.setUsage(THREE.DynamicDrawUsage)
  const indices = []
  for (let ring = 0; ring < slices; ring++) {
    for (let side = 0; side < sides; side++) {
      const nextRing = (ring + 1) % rings
      const nextSide = (side + 1) % sides
      const a = ring * sides + side
      const b = ring * sides + nextSide
      const c = nextRing * sides + side
      const d = nextRing * sides + nextSide
      indices.push(a, b, c, b, d, c)
    }
  }
  if (!closed) {
    const last = (rings - 1) * sides
    for (let side = 1; side < sides - 1; side++) {
      indices.push(0, side + 1, side, last, last + side, last + side + 1)
    }
  }
  geometry.setIndex(indices)
  geometry.setAttribute('position', positions)
  return { geometry, positions, rings, sides, slices }
}

type Surface = ReturnType<typeof makeSurface>

function ribbonPoint(theta: number, { open, travel }: Pose, result: THREE.Vector3) {
  const a = theta + 0.32
  const x = lerp(2.75 * Math.sin(2 * a), 4.6 * Math.cos(a) + 0.31 * Math.sin(3 * a), open)
  const y = lerp(1.57 * Math.sin(a) + 0.29 * Math.cos(2 * a), 2.21 * Math.sin(a) + 0.20 * Math.sin(2 * a), open)
  const z = lerp(0.98 * Math.cos(a) + 0.51 * Math.sin(3 * a), 0.3 * Math.cos(2 * a), open)
  return result.set(
    x * (1 + travel * 0.09),
    (y * (1 - travel * 0.44) - travel * 1.38) + x * lerp(0.21, 0.055, open),
    z - travel * (1.04 + 1.16 * Math.sin(a)),
  )
}

function strataPoint(theta: number, pose: Pose, layer: number, result: THREE.Vector3) {
  const open = Math.min(1, pose.open * (1 + layer * 0.045))
  const angle = theta + layer * 0.094
  const radius = 1 + (0.13 - 0.068 * open) * Math.cos(3 * angle + 0.47 * layer)
  const x = Math.cos(angle) * radius * lerp(0.68 + layer * 0.53, 4.04 + layer * 0.24, open)
  const y = Math.sin(angle) * radius * lerp(0.38 + layer * 0.27, 1.93 + layer * 0.15, open)
  return result.set(
    x * (1 - 0.055 * layer * pose.travel),
    y * (1 - 0.54 * pose.travel) + x * lerp(-0.19, -0.032, open) - pose.travel * (0.93 + layer * 0.09),
    0.68 - layer * 0.21 + Math.sin(3 * angle + layer * 0.18) * lerp(0.36, 0.16, open) - pose.travel * (0.75 + layer * 0.33),
  )
}

const point = new THREE.Vector3()
const nextPoint = new THREE.Vector3()
const tangent = new THREE.Vector3()
const width = new THREE.Vector3()
const normal = new THREE.Vector3()

function updateSweep(surface: Surface, pose: Pose, type: 'ribbon' | 'strata', layer: number) {
  const traveling = pose.travel
  for (let ring = 0; ring < surface.rings; ring++) {
    const theta = TAU * ring / surface.slices
    if (type === 'ribbon') {
      ribbonPoint(theta, pose, point)
      ribbonPoint(theta + 0.002, pose, nextPoint)
    } else {
      strataPoint(theta, pose, layer, point)
      strataPoint(theta + 0.002, pose, layer, nextPoint)
    }
    tangent.subVectors(nextPoint, point).normalize()
    width.crossVectors(UP, tangent).normalize()
    if (width.lengthSq() < 0.05) width.crossVectors(INNER, tangent).normalize()
    const twist = type === 'ribbon'
      ? lerp(0.89 * Math.sin(theta * 2) + 0.25, 0.42 * Math.sin(theta * 2), pose.open)
      : theta + 0.14 * layer + 0.14 * Math.sin(3 * theta)
    width.applyAxisAngle(tangent, twist)
    normal.crossVectors(tangent, width).normalize()
    const broad = type === 'ribbon'
      ? lerp(0.62 + 0.24 * Math.cos(theta * 3), 0.29 + 0.08 * Math.cos(theta * 2), pose.open)
      : lerp(0.23 + 0.044 * layer, 0.12 + 0.021 * layer, pose.open)
    const thick = type === 'ribbon' ? 0.13 + 0.055 * Math.sin(theta * 2 + 0.6) : 0.089 + layer * 0.009
    for (let side = 0; side < surface.sides; side++) {
      const a = TAU * side / surface.sides
      const broadOffset = Math.cos(a) * broad * (1 - traveling * 0.14)
      const deepOffset = Math.sin(a) * thick
      surface.positions.setXYZ(
        ring * surface.sides + side,
        point.x + width.x * broadOffset + normal.x * deepOffset,
        point.y + width.y * broadOffset + normal.y * deepOffset,
        point.z + width.z * broadOffset + normal.z * deepOffset,
      )
    }
  }
}

function updateOrigami(surface: Surface, pose: Pose, layer: number) {
  const sign = layer === 0 ? 1 : -1
  for (let ring = 0; ring < surface.rings; ring++) {
    const u = ring / surface.slices * 2 - 1
    const arc = Math.max(0, 1 - u * u)
    const fold = Math.atan(3.4 * Math.sin(u * 8.5 + sign * 0.7)) / Math.atan(3.4)
    for (let side = 0; side < surface.sides; side++) {
      const angle = TAU * side / surface.sides
      const across = (1 + Math.cos(angle)) / 2
      const leftRight = u * lerp(3.3, 4.85, pose.open)
      const opening = lerp(0.19 + 0.54 * u * sign, 1.55 + 0.45 * arc, pose.open)
      const arch = sign * (opening + across * lerp(0.91, 0.53, pose.open) * (0.25 + 0.75 * arc))
      const crease = fold * (0.095 + 0.23 * across) * lerp(1, 0.55, pose.open)
      const y = arch + crease + leftRight * lerp(0.2, 0.065, pose.open)
      surface.positions.setXYZ(
        ring * surface.sides + side,
        leftRight * (0.82 + across * 0.18) + 0.22 * sign,
        y * (1 - pose.travel * 0.35) - pose.travel * 1.1,
        lerp(1.1 * arc, -0.36 * arc, pose.open) + across * (0.98 + pose.travel * 1.15)
          + fold * across * (0.39 + 0.3 * pose.travel) + Math.sin(angle) * (0.09 + across * 0.035) - pose.travel * 1.3,
      )
    }
  }
}

export function createStudy(type: Study) {
  const count = type === 'ribbon' ? 1 : type === 'strata' ? 6 : 2
  const surfaces = Array.from({ length: count }, () => makeSurface(type === 'strata' ? 144 : 192, type === 'origami' ? 32 : 24, type !== 'origami'))
  return {
    geometries: surfaces.map(({ geometry }) => geometry),
    update(pose: Pose) {
      surfaces.forEach((surface, index) => {
        if (type === 'origami') updateOrigami(surface, pose, index)
        else updateSweep(surface, pose, type, index)
        surface.positions.needsUpdate = true
        surface.geometry.computeVertexNormals()
      })
    },
  }
}
