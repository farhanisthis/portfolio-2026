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

function organization(narrow: boolean) {
  const banks = [-4.05, 0, 4.03].flatMap((x, index) => {
    const y = [.0, .33, -.21][index]
    const z = [-.15, -.52, .12][index]
    return [
      sweep([x - 1.78, y + .34, z - .44], [x - 1.75, y - 1.91, z + .8],
        [x + 1.25, y - 1.71, z + .46], [x + 1.75, y + .15, z - .39], .52, .21, .77),
      sweep([x - 1.53, y - 1.04, z - .33], [x - 1.21, y + .14, z - 1.25],
        [x + 1.67, y + .06, z - 1.1], [x + 1.6, y - 1.31, z + .42], .45, .20, -1.07),
    ]
  })
  if (narrow) {
    for (const { guide } of banks) {
      if (guide instanceof THREE.CubicBezierCurve3) {
        for (const point of [guide.v0, guide.v1, guide.v2, guide.v3]) point.y = point.y * .56 - .94
      }
    }
  }
  // The lower right bank carries the retained solid connection into the exhibit.
  return [banks[0], banks[2], banks[4], banks[1], banks[3], banks[5]]
}

function exhibition(narrow: boolean) {
  const x = narrow ? 0 : 2.0
  const y = narrow ? .35 : -2.06
  const left = narrow ? -5.30 : -1.70
  const right = narrow ? 5.42 : 5.88
  return [
    sweep([left - .68, y - .23, -.46], [left + .74, y - .48, .16], [right - 1.5, y - .11, -.48], [right, y + .05, -.84], .32, .14, -.54),
    sweep([left - .23, y - .43, -.61], [left + .68, y - .63, -.37], [x + 1.09, y - .50, -.32], [right - .38, y -.04, -.90], .15, .09),
    sweep([left + .23, y - .20, -.51], [left + .42, y - .43, -.04], [x + .55, y - .32, -.38], [right + .2, y + .09, -1.32], .20, .10, -.67),
    sweep([x - 1.54, y + .15, -1.52], [x - .65, y + .26, -1.87], [x + 1.39, y + .30, -1.65], [x + 2.7, y + .45, -1.93], .12, .08),
    sweep([left -.86, y - .09, -1.08], [left + .25, y -.16, -1.44], [x + 1.45, y + .23, -1.63], [right + .12, y + .29, -1.52], .17, .07),
    sweep([left - 1.12, y - .19, -.31], [x - 1.10, y - .71, .23], [x + 2.25, y - .31, .37], [right + .27, y + .03, -.48], .19, .12),
  ]
}

function resolution(narrow: boolean) {
  const lower = narrow ? .35 : -2.10
  const left = narrow ? -5.73 : -2.35
  return [
    sweep([left, lower -.22, -.73], [left + 1.58, lower - .61, .77], [4.54, lower -.52, .45], [6.42, lower + .77, -.12], .30, .14, 1.03),
    sweep([left - .70, lower -.24, -.97], [left + .93, lower -.65, .15], [4.31, lower -.66, .22], [6.13, lower + .47, -.78], .18, .11, -.95),
    sweep([2.06, lower -.62, -.49], [4.45, lower -.59, .17], [5.94, lower + .14, .17], [6.51, lower + .92, -1.04], .21, .12, .6),
    sweep([3.78, lower -.39, -1.39], [4.76, lower -.75, -.97], [6.03, lower + .23, -.29], [6.27, lower + 1.03, -1.84], .18, .09),
    sweep([left -.70, lower + .12, -1.64], [left -.04, lower + .35, -1.22], [1.78, lower + .73, -2.51], [3.16, lower + .97, -2.43], .23, .09),
    sweep([left -.35, lower -.18, -.52], [left + 2.02, lower -.74, .15], [4.97, lower -.74, .26], [6.33, lower + .68, .24], .17, .10),
  ]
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
