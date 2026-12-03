import * as THREE from 'three'
import { ease, journeyDepth, mix, readingBay, stations, uncoil } from './path'
import type { Pose } from './path'
import { lateBay, pieceCount, prepareFlow, shapePiece } from './storyGeometry'
import type { ExhibitFrame } from './storyGeometry'
import { storyShape } from './storyTiming'

const TAU = 2 * Math.PI
const SECTIONS = 29
const SIDES = 28
const titanium = new THREE.Color('#abbac4')
const innerTitanium = new THREE.Color('#8195a1')
const porcelain = new THREE.Color('#e0e4dd')
const innerPorcelain = new THREE.Color('#91a5aa')
const studioShell = new THREE.Color('#bdc0ba')
const studioFold = new THREE.Color('#839b9f')
const frameShell = new THREE.Color('#52616d')
const frameFold = new THREE.Color('#a6b0b7')

function spinePoint(u: number, pose: Pose, out: THREE.Vector3) {
  const p = uncoil(u, pose)
  const a = (u - .5) * mix(2.48 * Math.PI, 1.86 * Math.PI, pose.opening) + mix(0.27, -0.1, pose.opening)
  const compact = 0.83 + 0.17 * Math.sin(u * Math.PI)
  const x = mix(2.29 * compact, 4.88, pose.opening) * Math.sin(a) + 0.38 * Math.sin(2 * a + .2) + pose.passage * Math.sin(a) * 0.42
  const y = mix(1.22 * compact, 2.76, pose.opening) * Math.cos(a) + mix(0.56 * (u - 0.5), -0.05, pose.opening) + Math.sin(a * 2 + 0.28) * 0.28 * pose.opening
  const z = mix(3.35 * (u - 0.5) + 0.56 * Math.sin(2 * a), 0.61 * Math.sin(2 * a) - 0.3 + .30 * Math.cos(a * 3), pose.opening)
    + pose.passage * (2.7 * Math.sin(a + 0.24) + 1.2 * Math.cos(a))
  let spread = 0
  let rise = 0
  let bend = 0
  stations.forEach((station, index) => {
    const distance = u - station
    const bay = readingBay(index, pose)
    const pocket = Math.exp(-Math.pow(distance / 0.085, 2))
    spread += distance * pocket * bay * 2.5
    rise += pocket * bay * [-0.32, -0.37, -0.12][index]
    bend += pocket * bay * [0.82, -0.39, 1.13][index]
  })
  const pathX = (u - 0.5) * 13.7 + spread
  const pathY = -0.60 - .52 * u + .24 * Math.tanh((u - .34) * 10) - .26 * Math.tanh((u - .72) * 12) + rise
  const pathZ = journeyDepth - 1.5 + u * 2.0 + .34 * Math.sin(u * TAU) + bend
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

function ribbonFrame(u: number, pose: Pose) {
  const unfold = uncoil(u, pose)
  const a = (u - 0.5) * mix(2.48 * Math.PI, 1.86 * Math.PI, pose.opening) + mix(0.27, -0.1, pose.opening)
  spinePoint(u, pose, center)
  spinePoint(u + 0.0005, pose, tangent).sub(center).normalize()

  // The same cross section turns from a wound blade into an oblique section through the path.
  span.set(0.63 * Math.sin(a), 0.78 * Math.cos(a), 0.66 + 0.22 * Math.sin(a * 3))
  const bayFold = stations.reduce((fold, station, index) => fold + readingBay(index, pose) * Math.exp(-Math.pow((u - station) / 0.09, 2)) * [-0.47, 0.3, -0.4][index], 0)
  span.lerp(cameraFacing, unfold).addScaledVector(vertical, unfold * (-0.41 + 0.39 * Math.cos(u * TAU * 2.3) + bayFold))
  span.addScaledVector(tangent, -span.dot(tangent)).normalize()
  across.crossVectors(tangent, span).normalize()
  const bay = stations.reduce((peak, station) => Math.max(peak, Math.exp(-Math.pow((u - station) / 0.066, 2))), 0)
  let shoulder = 0
  let recess = 0
  let splay = 0
  stations.forEach((station, index) => {
    const distance = Math.abs(u - station)
    const reveal = readingBay(index, pose)
    const height = reveal * Math.exp(-Math.pow((distance - 0.102) / 0.048, 2))
    shoulder += height
    recess += reveal * Math.exp(-Math.pow(distance / 0.071, 2))
    splay += height * Math.sign(u - station)
  })
  const rhythm = 0.12 * Math.sin(2 * TAU * u + 0.5) + 0.07 * Math.sin(3 * TAU * u)
  const roundedEnd = 0.28 + 0.72 * ease(0, 0.085, Math.min(u, 1 - u))
  const width = mix(
    mix(0.93 + 0.43 * Math.sin(u * Math.PI) + rhythm, 0.54 + 1.45 * rhythm, pose.opening),
    0.73 + 0.44 * bay + rhythm - 0.35 * recess,
    unfold,
  ) * roundedEnd
  return { width, unfold, shoulder, recess, splay }
}

function ribbonPoint(v: number, frame: ReturnType<typeof ribbonFrame>, out: THREE.Vector3) {
  const { width, unfold, shoulder, recess, splay } = frame
  const curve = Math.sin(v * 1.45) * width
  const camber = mix((1 - Math.cos(v * Math.PI / 2)) * .28, .14 * Math.abs(v) + .29 * v ** 6, unfold) + v * v * v * 0.09
  const rearEdge = Math.pow(Math.max(0, -v), 1.2) * unfold
  const liftedEdge = rearEdge * shoulder
  out.copy(center).addScaledVector(span, curve).addScaledVector(across, camber)
  out.x += rearEdge * splay * 0.48
  out.y += liftedEdge * 0.52 - recess * unfold * 0.29
  out.z -= liftedEdge * 0.58
  return out
}

function makeMesh() {
  const vertices = pieceCount * (SECTIONS + 1) * SIDES
  const geometry = new THREE.BufferGeometry()
  const positions = new THREE.BufferAttribute(new Float32Array(vertices * 3), 3)
  const colors = new THREE.BufferAttribute(new Float32Array(vertices * 3), 3)
  positions.setUsage(THREE.DynamicDrawUsage)
  colors.setUsage(THREE.DynamicDrawUsage)
  const indices: number[] = []
  const continuous: number[] = []
  for (let piece = 0; piece < pieceCount; piece++) {
    const start = piece * (SECTIONS + 1) * SIDES
    for (let ring = 0; ring < SECTIONS; ring++) {
      for (let side = 0; side < SIDES; side++) {
        const next = (side + 1) % SIDES
        const a = start + ring * SIDES + side
        const b = start + ring * SIDES + next
        indices.push(a, b, a + SIDES, b, b + SIDES, a + SIDES)
        // Weld the first ring of each segment to the preceding ring in the liquid poses.
        const joint = piece > 0 && ring === 0 ? SIDES : 0
        continuous.push(a - joint, b - joint, a + SIDES, b - joint, b + SIDES, a + SIDES)
      }
    }
    const end = start + SECTIONS * SIDES
    for (let side = 1; side < SIDES - 1; side++) {
      indices.push(start, start + side + 1, start + side, end, end + side, end + side + 1)
      if (piece === 0) continuous.push(start, start + side + 1, start + side)
      if (piece === pieceCount - 1) continuous.push(end, end + side, end + side + 1)
    }
  }
  geometry.setIndex(indices)
  geometry.setAttribute('position', positions)
  geometry.setAttribute('color', colors)
  let joined = false
  const index = geometry.getIndex()!
  function join(next: boolean) {
    if (joined === next) return
    joined = next
    const source = joined ? continuous : indices
    index.array.set(source)
    // computeVertexNormals traverses the entire index even with a draw range.
    index.array.fill(0, source.length)
    index.needsUpdate = true
    geometry.setDrawRange(0, source.length)
  }
  return { geometry, positions, colors, join }
}

function refresh(mesh: ReturnType<typeof makeMesh>, colorChanged: boolean) {
  mesh.positions.needsUpdate = true
  if (colorChanged) mesh.colors.needsUpdate = true
  mesh.geometry.computeVertexNormals()
}

export function createStructure() {
  const shell = makeMesh()
  const fold = makeMesh()
  const shellTint = new THREE.Color()
  const foldTint = new THREE.Color()
  let previousAtmosphere = -1
  let previousStudio = -1
  let previousFrame = -1

  return {
    shell: shell.geometry,
    fold: fold.geometry,
    update(pose: Pose, exhibit?: ExhibitFrame) {
      const shape = storyShape(pose.beat)
      const studio = ease(5.9, 6.8, pose.beat) * (1 - ease(11.78, 12.67, pose.beat)) + ease(13.43, 14.4, pose.beat)
      const frameAmount = shape.gallery * (1 - shape.modules)
      const colorChanged = previousAtmosphere !== pose.atmosphere || previousStudio !== studio || previousFrame !== frameAmount
      if (colorChanged) {
        shellTint.copy(titanium).lerp(porcelain, pose.atmosphere).lerp(studioShell, studio).lerp(frameShell, frameAmount)
        foldTint.copy(innerTitanium).lerp(innerPorcelain, pose.atmosphere).lerp(studioFold, studio).lerp(frameFold, frameAmount)
        previousAtmosphere = pose.atmosphere
        previousStudio = studio
        previousFrame = frameAmount
      }
      let vertex = 0
      for (let ring = 0; ring < pieceCount * (SECTIONS + 1); ring++) {
        const piece = Math.floor(ring / (SECTIONS + 1))
        const t = (ring % (SECTIONS + 1)) / SECTIONS
        const u = (piece + t) / pieceCount
        const frame = shape.gather < 1 ? ribbonFrame(u, pose) : undefined
        const flow = shape.gather > 0 ? prepareFlow(u, shape, exhibit) : undefined
        const bay = frame && shape.recent > 0 ? lateBay((u - .5) * 14.1) : undefined
        const unfold = frame?.unfold ?? 0
        const ribbonCenter = mix(0.12 * Math.sin(u * TAU), 0.39, unfold)
        const gap = mix(0.33 + 0.13 * Math.cos(u * TAU * 2), 0.23, unfold)
        for (let side = 0; side < SIDES; side++) {
          const phase = side / SIDES * TAU
          const lateral = Math.cos(phase)
          const height = Math.sin(phase)
          if (frame) ribbonPoint(lateral, frame, point).addScaledVector(across, height * mix(.078, .048, unfold))
          shapePiece(point, shape, bay, lateral, height, false, flow)
          shell.positions.setXYZ(vertex, point.x, point.y, point.z)
          if (colorChanged) shell.colors.setXYZ(vertex, shellTint.r, shellTint.g, shellTint.b)

          if (frame) {
            ribbonPoint(ribbonCenter + lateral * mix(0.69, 0.52, unfold), frame, point)
            point.addScaledVector(across, gap + height * 0.057)
            point.y -= unfold * 0.28
          }
          shapePiece(point, shape, bay, lateral, height, true, flow)
          fold.positions.setXYZ(vertex, point.x, point.y, point.z)
          if (colorChanged) fold.colors.setXYZ(vertex, foldTint.r, foldTint.g, foldTint.b)
          vertex++
        }
      }
      shell.join(shape.gather > 0)
      fold.join(shape.gather > 0)
      refresh(shell, colorChanged)
      refresh(fold, colorChanged)
    },
  }
}

export function stationPosition(u: number, pose: Pose, out: THREE.Vector3) {
  return surfacePosition(u, -0.64, pose, out)
}

export function surfacePosition(u: number, crossSection: number, pose: Pose, out: THREE.Vector3) {
  return ribbonPoint(crossSection, ribbonFrame(u, pose), out)
}
