import * as THREE from 'three'

type Point = [number, number, number]
type Sweep = { guide: THREE.Curve<THREE.Vector3>; span: number; depth: number; roll: number }

function curve(a: Point, b: Point, c: Point, d: Point) {
  return new THREE.CubicBezierCurve3(new THREE.Vector3(...a), new THREE.Vector3(...b),
    new THREE.Vector3(...c), new THREE.Vector3(...d))
}

function sweep(a: Point, b: Point, c: Point, d: Point, span: number, depth: number, roll = .25): Sweep {
  return { guide: curve(a, b, c, d), span, depth, roll }
}

function identity() {
  return [
    sweep([-4.60, -2.34, .54], [-7.35, .33, .5], [-3.15, 3.62, -.34], [4.25, 2.45, -.98], .87, .29, .74),
    sweep([-4.91, -1.89, .22], [-7.08, .89, .15], [-2.97, 4.04, -.66], [4.55, 2.78, -1.36], .41, .16, .48),
    sweep([-3.13, -2.37, .12], [-5.56, -1.93, -.12], [-5.56, .53, -.75], [-3.15, 1.72, -.96], .35, .18, -1.08),
    sweep([-5.52, -.82, -.19], [-5.29, 1.72, -.70], [-1.52, 3.48, -1.01], [1.75, 2.43, -1.46], .27, .11, -.53),
    sweep([-3.16, -2.58, -.62], [-4.88, -2.35, -.91], [-5.15, -.87, -.84], [-4.22, .52, -.66], .23, .10),
    sweep([-4.65, -2.03, .63], [-5.83, .51, .77], [-2.36, 2.88, .05], [3.17, 2.52, -.48], .18, .12, .4),
  ]
}

function journey(narrow: boolean) {
  const guide = new THREE.CurvePath<THREE.Vector3>()
  if (narrow) {
    guide.add(curve([-6.10, 2.63, -.60], [-4.90, 2.19, -.21], [-5.56, .52, .46], [-5.25, -.04, .20]))
    guide.add(curve([-5.25, -.04, .20], [-4.95, -.58, -.05], [-4.92, -2.10, -.22], [-6.03, -2.86, -.32]))
    const banks = [2.12, 1.06, .03, -.98, -2.01].map((y, index) => sweep(
      [-5.62, y + .38, -.33], [-5.29, y + .10, .25], [-5.13, y - .17, -.08],
      [-4.05 + (index % 2) * .16, y - .32, -.43], .16 + index * .014, .11, -.22))
    return [...banks, { guide, span: .25, depth: .16, roll: .48 }]
  }

  guide.add(curve([-6.1, .68, -.74], [-3.75, .37, .54], [3.05, .46, .18], [4.70, .46, -.21]))
  guide.add(curve([4.70, .46, -.21], [6.54, .46, -.65], [6.52, -1.37, -.81], [4.97, -1.96, -.39]))
  guide.add(curve([4.97, -1.96, -.39], [3.46, -2.54, .02], [-.57, -2.44, .53], [-4.96, -2.45, -.62]))
  return [
    sweep([-5.85, .64, -.55], [-5.22, .43, .34], [-4.31, .04, .43], [-3.26, .40, .31], .33, .13, .79),
    sweep([-2.43, .36, .54], [-1.36, .39, .57], [-.66, .08, .79], [1.00, .40, .38], .25, .15, -.55),
    sweep([1.55, .37, .50], [2.69, .66, .08], [4.15, .11, .18], [5.1, .43, -.22], .32, .15, .68),
    sweep([5.35, -1.70, -.57], [4.60, -2.10, -.24], [2.31, -2.47, .51], [.80, -2.27, .51], .28, .14, -.42),
    sweep([.37, -2.34, .49], [-1.85, -2.65, .54], [-4.35, -2.99, -.10], [-5.43, -2.26, -.81], .42, .18, .55),
    { guide, span: .33, depth: .14, roll: .35 },
  ]
}

// Each local layer follows a portion of the same current. The last layer is the
// backbone that stays solid through scroll. The two returning folds keep the
// direction that their material had in the chronological path.
const flowLayers = [
  [0, .44, .17, .33],
  [.25, .75, .22, .38],
  [.56, 1, .16, .34],
  [.91, .49, -.17, .22],
  [.54, .08, -.14, .24],
] as const

export function flowCoordinate(layer: number, order: number) {
  const local = .5 - .5 * Math.cos(Math.PI * order)
  const bounds = flowLayers[layer]
  return bounds ? THREE.MathUtils.lerp(bounds[0], bounds[1], local) : local
}

function flowingLayers(points: Point[], spread: number): Sweep[] {
  const guide = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)))
  const folds = flowLayers.map(([start, end, offset, span]) => {
    const samples = Array.from({ length: 15 }, (_, index) => {
      const t = index / 14
      const point = guide.getPoint(start + t * (end - start))
      const lift = Math.sin(Math.PI * t) * offset * spread
      point.y += lift
      point.z += lift * 1.15
      return point
    })
    return { guide: new THREE.CatmullRomCurve3(samples), span: span * spread, depth: .115 * spread, roll: .56 }
  })
  return [...folds, { guide, span: .39 * spread, depth: .16 * spread, roll: .46 }]
}

// One current rises between the three step labels, leaving a reading recess at each trough.
// The same bands flatten beneath the selected exhibit, then lift together at its open end.
function organization(narrow: boolean) {
  const points: Point[] = [
    [-6.23, -.63, -.61], [-4.1, -1.16, .35], [-2.22, -.49, .65],
    [-.17, -.84, .09], [1.89, -.42, -.51], [4.12, -1.24, .17], [6.16, -.76, .51],
  ]
  if (narrow) points.forEach(point => { point[1] = point[1] * .66 - .75 })
  return flowingLayers(points, narrow ? .82 : 1)
}

function exhibition(narrow: boolean) {
  const floor = narrow ? .06 : -2.34
  const left = narrow ? -5.45 : -2.65
  return flowingLayers([
    [left, floor + .08, -1.04], [left + 1.84, floor - .15, -.19],
    [1.38, floor -.19, .22], [4.28, floor -.11, .02], [5.81, floor + .25, -.76],
  ], .64)
}

function resolution(narrow: boolean) {
  const floor = narrow ? -.02 : -2.42
  const left = narrow ? -5.68 : -2.84
  return flowingLayers([
    [left, floor -.09, -.98], [left + 1.95, floor -.29, -.15], [1.84, floor -.26, .36],
    [4.38, floor -.04, .45], [5.79, floor + .45, .21], [6.25, floor + 1.11, -.58],
  ], .79)
}

export function livingSurfaces(narrow: boolean) {
  return [identity(), journey(narrow), organization(narrow), exhibition(narrow), resolution(narrow)]
}

const a = new THREE.Vector3()
const b = new THREE.Vector3()
const tangent = new THREE.Vector3()

export function surfacePoint(surface: Sweep, along: number, angle: number, out: THREE.Vector3) {
  const u = .5 - .5 * Math.cos(Math.PI * along)
  const taper = Math.sin(Math.PI * along) * (.68 + .32 * Math.sin(Math.PI * u * .86))
  const rotation = surface.roll * (.22 + Math.sin(u * 2.4 - .62))
  const center = surface.guide.getPoint(u, out)
  if (center !== out) out.copy(center)
  surface.guide.getTangent(u, tangent)
  a.set(-tangent.y, tangent.x, 0).normalize()
  b.crossVectors(tangent, a).normalize()
  const width = Math.cos(angle) * surface.span * taper * (1 + .18 * Math.sin(5 * u))
  const depth = Math.sin(angle) * surface.depth * taper * (.76 + .32 * Math.cos(3.4 * u))
  out.addScaledVector(a, width * Math.cos(rotation) - depth * Math.sin(rotation))
  return out.addScaledVector(b, width * Math.sin(rotation) + depth * Math.cos(rotation))
}
