import { CatmullRomCurve3, Vector3 } from 'three'
import { ease, journeyDepth, mix } from './path'
import type { StoryShape } from './storyTiming'

export const pieceCount = 6
export const branchCenters = [-4.35, 0, 4.35]
export const laterStations = [-3.4, 3.05] as const
export const skillAnchors = [[-4.35, .70], [3.65, 1.03], [-1.85, -1.53]] as const
const exhibits = [
  [3.35, .02, 1.38],
  [3.15, .21, 1.30],
  [3.28, -.13, 1.34],
  [3.20, .10, 1.38],
  [2.82, .42, 1.29],
  [3.21, .15, 1.28],
] as const

export function exhibitPosition(index: number) {
  const [x, y, depth] = exhibits[index]
  return { x, y, z: journeyDepth + depth - index * 1.32 }
}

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
const contour = spine([
  [-6.16, -.44, -.64], [-4.29, -1.22, .19], [-2.67, -1.10, .27], [-.58, -.48, -.75],
  [1.28, -1.21, .38], [3.26, -1.51, .24], [5.64, -1.08, -.63],
])
const canopy = spine([
  [-5.10, -2.64, .15], [-6.01, -1.81, .85], [-6.22, -.48, 1.39], [-5.40, 1.52, 1.56],
  [-3.67, 2.74, 1.35], [-1.14, 3.53, .54], [1.59, 3.53, -.09], [4.54, 3.05, -1.07],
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

function flowingCenter(u: number, shape: StoryShape, out: Vector3) {
  gathering.getPoint(u, out)
  if (shape.approach > 0) out.lerp(pockets.getPoint(u, sample), shape.approach)
  if (shape.gallery > 0) {
    sill.getPoint(u, sample)
    sample.z -= shape.focus * 1.32
    sample.x += .18 * Math.sin(shape.focus * .9)
    sample.y += .25 * Math.sin(shape.focus * 1.35) * Math.sin(Math.PI * u)
    out.lerp(sample, shape.gallery)
  }
  if (shape.modules > 0) out.lerp(contour.getPoint(u, sample), shape.modules)
  if (shape.closing > 0) out.lerp(canopy.getPoint(u, sample), shape.closing)
  out.z += journeyDepth
  if (shape.gather < 1) out.lerp(journeyPoint(u, sample), 1 - shape.gather)
  return out
}

export function prepareFlow(u: number, shape: StoryShape) {
  flowingCenter(u, shape, center)
  flowingCenter(Math.min(1, u + .001), shape, tangent)
    .sub(flowingCenter(Math.max(0, u - .001), shape, normal)).normalize()
  span.set(0, .18 + .50 * Math.sin((u - .12) * Math.PI * 1.65), 1)
    .addScaledVector(tangent, -span.dot(tangent)).normalize()
  normal.crossVectors(tangent, span).normalize()

  const main = Math.sin(Math.PI * u) ** .58
  const pooling = mix(1, .81 + .19 * Math.sin(Math.PI * u * 3) ** 2, shape.approach)
  const exhibition = shape.gallery * (1 - shape.modules)
  return {
    width: (.035 + main * (1.03 + .22 * Math.sin(Math.PI * u * 1.55))) * pooling
      * mix(1, .65 + .34 * ease(.32, .72, u), exhibition) * mix(1, 1.06, shape.closing),
    thickness: (.014 + .118 * main) * mix(1, .64, exhibition),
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
  const curl = frame.thickness * (height * (inner ? .68 : 1) + lateral ** 2 * .61)
    + (inner ? .022 + frame.width * .25 : 0)
  sample.copy(center).addScaledVector(span, width).addScaledVector(normal, curl)
  if (inner) {
    sample.y -= frame.fork * .93
    sample.z -= frame.fork * .54
  }
  if (shape.gather === 1) target.copy(sample)
  else target.lerp(sample, shape.gather)
}
