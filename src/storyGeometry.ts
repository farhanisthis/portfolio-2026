import { CatmullRomCurve3, Vector3 } from 'three'
import { ease, journeyDepth, mix } from './path'
import type { StoryShape } from './storyTiming'

export const pieceCount = 6
export const branchCenters = [-4.35, 0, 4.35]
export const laterStations = [-3.4, 3.05] as const
export const skillAnchors = [[-4.35, .70], [3.65, 1.03], [-1.85, -1.53]] as const
export function lateBay(x: number) {
  const left = Math.exp(-(((x - laterStations[0]) / 1.13) ** 2))
  const right = Math.exp(-(((x - laterStations[1]) / 1.32) ** 2))
  return {
    x,
    y: -1.56 + .50 * Math.tanh((x + 2.1) * .65) - .46 * left - .57 * right,
    z: journeyDepth - .17 * x + .88 * Math.tanh(x * .41),
    recess: left + right,
  }
}

type Coordinate = [number, number, number]

function spine(points: Coordinate[]) {
  return new CatmullRomCurve3(points.map(([x, y, z]) => new Vector3(x, y, z)), false, 'centripetal')
}

const gathering = spine([
  [-6.4, -1.82, -.84], [-4.6, -1.31, .10], [-2.51, -.54, .61], [-.22, -1.28, 1.14],
  [2.08, -1.59, .85], [4.26, -.70, -.55], [6.20, -1.19, -.77],
])
const pockets = spine([
  [-6.28, -.94, -.51], [-4.37, -1.29, .73], [-2.30, -.87, .19], [0, -1.46, 1.14],
  [2.35, -.90, .40], [4.40, -1.30, .64], [6.37, -.83, -.44],
])
const sill = spine([
  [-3.84, -3.31, -1.19], [-2.44, -3.12, -.80], [-.75, -2.96, -.22], [1.18, -2.75, .34],
  [3.42, -2.58, 1.02], [5.69, -2.46, .34], [6.74, -1.35, -.73],
])
export type ExhibitFrame = {
  center: Vector3
  horizontal: Vector3
  vertical: Vector3
  halfWidth: number
  halfHeight: number
}

function aperturePoint(u: number, frame: ExhibitFrame, out: Vector3) {
  const { halfWidth: w, halfHeight: h } = frame
  const radius = Math.min(10, w * .80)
  // Assign each corner its own parameter interval so its radius stays smooth during the reveal.
  const section = (u % 1) * 8
  const edge = Math.floor(section)
  const t = section - edge
  let x: number
  let y: number
  switch (edge) {
    case 0: x = mix(-w + radius, w - radius, t); y = -h; break
    case 2: x = w; y = mix(-h + radius, h - radius, t); break
    case 4: x = mix(w - radius, -w + radius, t); y = h; break
    case 6: x = -w; y = mix(h - radius, -h + radius, t); break
    default: {
      const theta = (edge - 3 + t * 2) * Math.PI / 4
      x = (edge < 4 ? w - radius : -w + radius) + radius * Math.cos(theta)
      y = (edge === 1 || edge === 7 ? -h + radius : h - radius) + radius * Math.sin(theta)
    }
  }
  return out.copy(frame.center).addScaledVector(frame.horizontal, x).addScaledVector(frame.vertical, y)
}
const contour = spine([
  [-6.16, -.44, -.64], [-4.29, -1.22, .19], [-2.67, -1.10, .27], [-.58, -.48, -.75],
  [1.28, -1.21, .38], [3.26, -1.51, .24], [5.64, -1.08, -.63],
])
const canopy = spine([
  [5.88, -3.16, -.92], [3.79, -3.65, -.35], [.03, -3.70, .48], [-3.71, -3.22, 1.09],
  [-6.28, -1.45, 1.81], [-6.42, .42, 1.64], [-4.93, 2.49, 1.26],
  [-1.28, 3.38, .69], [2.88, 3.19, -.32], [5.54, 1.89, -1.05],
])

function journeyPoint(u: number, out: Vector3) {
  const x = (u - .5) * 14.1
  const { y, z } = lateBay(x)
  return out.set(x, y, z)
}

const sample = new Vector3()
const center = new Vector3()
const tangent = new Vector3()
const span = new Vector3()
const normal = new Vector3()
const cameraNormal = new Vector3()

export function flowingCenter(u: number, shape: StoryShape, out: Vector3, exhibit?: ExhibitFrame) {
  gathering.getPoint(u, out)
  if (shape.approach > 0) out.lerp(pockets.getPoint(u, sample), shape.approach)
  if (shape.gallery > 0) {
    if (exhibit) {
      aperturePoint(u, exhibit, sample)
      sample.z -= journeyDepth
    } else {
      sill.getPoint(u, sample)
      sample.z -= shape.focus * 1.32
    }
    out.lerp(sample, shape.gallery)
  }
  if (shape.modules > 0) out.lerp(contour.getPoint(u, sample), shape.modules)
  if (shape.closing > 0) out.lerp(canopy.getPoint(u, sample), shape.closing)
  out.z += journeyDepth
  if (shape.gather < 1) out.lerp(journeyPoint(u, sample), 1 - shape.gather)
  return out
}

export function prepareFlow(u: number, shape: StoryShape, exhibit?: ExhibitFrame) {
  const exhibition = exhibit ? shape.gallery * (1 - shape.modules) : 0
  flowingCenter(u, shape, center, exhibit)
  flowingCenter(Math.min(1, u + .001), shape, tangent, exhibit)
    .sub(flowingCenter(Math.max(0, u - .001), shape, normal, exhibit)).normalize()
  span.set(0, .18 + .50 * Math.sin((u - .12) * Math.PI * 1.65), 1)
  if (exhibit) span.lerp(cameraNormal.crossVectors(exhibit.horizontal, exhibit.vertical).normalize(), exhibition)
  span.addScaledVector(tangent, -span.dot(tangent)).normalize()
  normal.crossVectors(tangent, span).normalize()

  const main = Math.sin(Math.PI * u) ** .58
  const pooling = mix(1, .81 + .19 * Math.sin(Math.PI * u * 3) ** 2, shape.approach)
  const pixel = exhibit?.vertical.length() ?? 0
  return {
    width: mix((.035 + main * (1.03 + .22 * Math.sin(Math.PI * u * 1.55))) * pooling
      * mix(1, 1.06, shape.closing), pixel * 2, exhibition),
    thickness: mix((.014 + .118 * main) * mix(1, 1.25, shape.closing), pixel * 3.8, exhibition),
    inset: mix(1, 0, exhibition),
    trim: exhibition * pixel,
    fork: shape.modules * (1 - shape.closing) * ease(.47, .75, u) * (1 - ease(.75, 1, u)),
  }
}

export function shapePiece(
  target: Vector3, shape: StoryShape, bay: ReturnType<typeof lateBay> | undefined, lateral: number, height: number, inner: boolean,
  frame: ReturnType<typeof prepareFlow> | undefined,
) {
  const depth = inner ? -.22 : 0
  const gauge = height * (inner ? .056 : .075)
  const layer = inner ? .78 : 1
  if (bay) {
    const shoulder = Math.sin(lateral * 1.28)
    const lip = lateral ** 4
    target.x = mix(target.x, bay.x, shape.recent)
    target.y = mix(target.y, bay.y + shoulder * (.30 + .23 * Math.tanh(bay.x)) * layer + lip * (.36 - .39 * bay.recess) + gauge + depth, shape.recent)
    target.z = mix(target.z, bay.z + shoulder * (1.03 - .28 * bay.recess) * layer + depth - lip * .36, shape.recent)
  }
  if (!frame) return

  const width = frame.width * (lateral * (inner ? .68 : 1) + (inner ? .45 : 0))
  const curl = frame.thickness * (height * (inner ? .40 + .28 * frame.inset : 1) + lateral ** 2 * .61 * frame.inset)
    + (inner ? (.022 + frame.width * .25) * frame.inset - frame.trim * 2.4 : 0)
  sample.copy(center).addScaledVector(span, width + (inner ? frame.trim * 1.6 : 0)).addScaledVector(normal, curl)
  if (inner) {
    sample.y -= frame.fork * .93
    sample.z -= frame.fork * .54
  }
  if (shape.gather === 1) target.copy(sample)
  else target.lerp(sample, shape.gather)
}
