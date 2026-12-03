import * as THREE from 'three'
import { ease, mix } from '../path'
import { exhibitRatio, projects } from '../projects'
import { projectSpacing, projectStops } from '../story'
import { exhibitOpening, storyShape } from '../storyTiming'
import { createOptics } from './optics'

type Knot = [x: number, y: number, width: number, depth: number]
type Current = Knot[]
const arrival: Current = [
  [.54,.91,.036,-.8], [.67,.80,.11,.2], [.82,.66,.15,.75],
  [.86,.46,.133,1.1], [.81,.28,.086,.6], [.69,.20,.047,-.4], [.61,.27,.024,-1.3],
]
const journey: Current = [
  [.03,.76,.036,-.8], [.19,.63,.059,.4], [.36,.69,.081,.7],
  [.50,.61,.047,.1], [.65,.68,.093,1.0], [.82,.60,.057,.4], [.99,.53,.024,-.8],
]
const recent: Current = [
  [.01,.83,.038,-.4], [.20,.72,.091,.8], [.33,.63,.058,.3],
  [.50,.72,.069,-.5], [.66,.76,.088,.8], [.74,.62,.046,.5], [.98,.56,.027,-.6],
]
const approach: Current = [
  [.08,.73,.031,-.7], [.22,.65,.068,.2], [.35,.71,.054,.5],
  [.50,.61,.059,.7], [.66,.68,.079,.3], [.79,.55,.061,1.0], [.97,.49,.027,-.7],
]
const skills: Current = [
  [.03,.66,.025,-.6], [.22,.54,.066,.3], [.37,.60,.077,.65],
  [.51,.76,.061,.8], [.65,.67,.083,.1], [.79,.50,.066,.8], [.96,.43,.026,-.8],
]
const closing: Current = [
  [.16,.28,.031,-1.3], [.10,.53,.064,-.3], [.22,.72,.11,.4],
  [.49,.83,.09,.9], [.74,.75,.12,1.1], [.90,.54,.08,.3], [.85,.32,.044,-1.0],
]

const curveSteps = 112
const crossSteps = 20

function blend(a: Current, b: Current, t: number): Current {
  return a.map(([x,y,w,z], i) => [mix(x,b[i][0],t), mix(y,b[i][1],t), mix(w,b[i][2],t), mix(z,b[i][3],t)])
}

function projectCurrent(beat: number, width: number, height: number): Current {
  const halfWidth = Math.min(.396, .75 * height / width) / 2
  const progress = THREE.MathUtils.clamp((beat - projectStops[0]) / projectSpacing, 0, projects.length - 1)
  const index = Math.min(Math.floor(progress), projects.length - 2)
  const travel = ease(.38, .62, progress - index)
  const ratio = mix(exhibitRatio(projects[index]), exhibitRatio(projects[index + 1]), travel)
  const halfHeight = halfWidth * width / height / ratio
  const left = .7205 - halfWidth
  const right = .7205 + halfWidth
  const top = .51 - halfHeight
  const bottom = .51 + halfHeight
  const opening = exhibitOpening(beat)
  const edge = mix(left, right, opening)
  const sweep: Current = [
    [left-.06,top-.045,.021,-.6], [edge-.051,top-.041,.038,.4], [edge,top,.041,.8],
    [edge,.51,.046,1.1], [edge,bottom,.063,.8], [edge-.066,bottom+.033,.050,.3],
    [left-.11,bottom+.08,.019,-.5],
  ]
  const frame: Current = [
    [left+.025,top-.016,.008,-.5], [right-.019,top-.017,.013,.4], [right+.011,top+.021,.022,.8],
    [right+.012,bottom-.025,.025,1.1], [right-.026,bottom+.023,.043,.85],
    [left+.072,bottom+.027,.035,.4], [left-.030,bottom-.016,.012,-.5],
  ]
  return blend(sweep, frame, ease(.68, .99, opening))
}

function currentAt(beat: number, width: number, height: number) {
  const shape = storyShape(beat)
  let flow = blend(arrival, journey, ease(.66, 2.43, beat))
  flow = blend(flow, recent, shape.recent)
  flow = blend(flow, approach, shape.approach)
  flow = blend(flow, projectCurrent(beat, width, height), shape.gallery)
  flow = blend(flow, skills, shape.modules)
  return blend(flow, closing, shape.closing)
}

function makeSurface(material: THREE.Material) {
  const geometry = new THREE.BufferGeometry()
  const points = new THREE.BufferAttribute(new Float32Array((curveSteps + 1) * (crossSteps + 1) * 3), 3)
    .setUsage(THREE.DynamicDrawUsage)
  const depth = new THREE.BufferAttribute(new Float32Array(points.count), 1).setUsage(THREE.DynamicDrawUsage)
  const indices: number[] = []
  for (let row = 0; row < curveSteps; row++) {
    for (let col = 0; col < crossSteps; col++) {
      const a = row * (crossSteps + 1) + col
      const b = a + crossSteps + 1
      indices.push(a,b,a+1,a+1,b,b+1)
    }
  }
  geometry.setIndex(indices)
  geometry.setAttribute('position', points)
  geometry.setAttribute('waterDepth', depth)
  const mesh = new THREE.Mesh(geometry, material)
  mesh.frustumCulled = false
  return { geometry, points, depth, mesh }
}

export function createWater() {
  const optics = createOptics()
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), optics.background)
  backdrop.frustumCulled = false
  backdrop.renderOrder = -1
  const film = optics.surface(1.18, true)
  const dropMaterial = optics.surface(1)
  const primary = makeSurface(film)
  const satellite = makeSurface(film)
  const tributary = makeSurface(film)
  const drops = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 3), dropMaterial, 34)
  drops.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  drops.frustumCulled = false
  const matrix = new THREE.Matrix4()
  const rotation = new THREE.Quaternion()
  const scale = new THREE.Vector3()
  const point = new THREE.Vector3()
  const tangent = new THREE.Vector3()
  const seamNormal = new THREE.Vector3()
  let path = new THREE.CatmullRomCurve3()
  const fov = Math.tan(THREE.MathUtils.degToRad(35 / 2))

  function update(beat: number, width: number, height: number, cameraZ: number, entrance = 1) {
    const knots = currentAt(beat, width, height)
    const aspect = width / height
    path = new THREE.CatmullRomCurve3(knots.map(([x,y,,z]) => new THREE.Vector3(x,y,z)))
    const branch = ease(4.25, 5.02, beat) * (1 - ease(5.77, 6.67, beat))
    tributary.mesh.visible = branch > .01
    const gallery = ease(6.01, 6.85, beat) * (1 - ease(11.5, 12.45, beat))
    const orbit = beat * 1.7 + (1 - entrance) * 1.8
    const approachWidth = 1 - gallery * .26
    for (let row = 0; row <= curveSteps; row++) {
      const u = row / curveSteps
      path.getPoint(u, point)
      path.getTangent(u, tangent)
      const step = Math.min(Math.floor(u * (knots.length - 1)), knots.length - 2)
      const thickness = mix(knots[step][2], knots[step + 1][2], u * (knots.length - 1) - step)
      const length = Math.hypot(tangent.x * aspect, tangent.y) || 1
      const nx = -tangent.y / length
      const ny = tangent.x * aspect / length
      const taper = Math.pow(Math.max(.000005, Math.sin(Math.PI * u)), .52)
      const ripple = 1 + .12 * Math.sin(u * 34 - orbit) + .041 * Math.sin(u * 86 - orbit * 1.7)
      const radius = thickness * taper * ripple * approachWidth * (1 - .35 * branch)
      const spread = Math.sin(u * Math.PI * 3) ** 2
      for (let col = 0; col <= crossSteps; col++) {
        const theta = col / crossSteps * Math.PI * 2
        const index = row * (crossSteps + 1) + col
        const rim = Math.cos(theta) * (1 + .09 * Math.sin(theta * 3 + u * 25 - orbit))
        const offset = rim * radius
        const fold = 1 + .20 * Math.sin(u * 24 - orbit + theta)
        const z = point.z + Math.sin(theta) * radius * 6.2 * fold
        const unit = 2 * (cameraZ - z) * fov
        primary.points.setXYZ(index, ((point.x - .5) * aspect + nx * offset) * unit, (.5 - point.y - ny * offset) * unit, z)
        primary.depth.setX(index, .36 + radius * 9.8 * fold)
        const drift = (radius * 1.14 + .018 + .098 * branch * taper) * (1 - .86 * gallery)
        const seam = offset * (.21 + branch * spread * .32)
        const sz = z - .48 - .18 * Math.cos(u * 18)
        const subUnit = 2 * (cameraZ - sz) * fov
        satellite.points.setXYZ(index, ((point.x - .5) * aspect + nx * (drift + seam)) * subUnit,
          (.5 - point.y - ny * (drift + seam)) * subUnit, sz)
        satellite.depth.setX(index, .20 + radius * 4.7)
        if (tributary.mesh.visible) {
          const tz = point.z + .26 + offset
          const unit = 2 * (cameraZ - tz) * fov
          const branchOffset = branch * (rim * radius * .38 - (.06 + .13 * spread) * taper)
          tributary.points.setXYZ(index, ((point.x - .5) * aspect + nx * branchOffset) * unit,
            (.5 - point.y - ny * branchOffset) * unit, tz)
          tributary.depth.setX(index, .12 + radius * 4.1 * branch)
        }
      }
    }
    for (const surface of [primary, satellite, tributary]) {
      if (!surface.mesh.visible) continue
      surface.points.needsUpdate = true
      surface.depth.needsUpdate = true
      surface.geometry.computeVertexNormals()
      const normals = surface.geometry.getAttribute('normal') as THREE.BufferAttribute
      for (let row = 0; row <= curveSteps; row++) {
        const start = row * (crossSteps + 1)
        const end = start + crossSteps
        seamNormal.set(normals.getX(start) + normals.getX(end),
          normals.getY(start) + normals.getY(end), normals.getZ(start) + normals.getZ(end)).normalize()
        normals.setXYZ(start, seamNormal.x, seamNormal.y, seamNormal.z)
        normals.setXYZ(end, seamNormal.x, seamNormal.y, seamNormal.z)
      }
    }
    for (let index = 0; index < drops.count; index++) {
      const seed = (index * .6180339) % 1
      const phase = index * .327 + .026 * beat
      const cycle = phase - Math.floor(phase)
      const u = .06 + .90 * cycle
      path.getPoint(u, point)
      path.getTangent(u, tangent)
      const distance = (.032 + .119 * seed ** 2) * (1 - .87 * gallery) * (index % 3 === 0 ? -1 : 1)
      const length = Math.hypot(tangent.y, tangent.x * aspect) || 1
      const z = point.z + .49 * Math.sin(index * 4.2)
      const unit = 2 * (cameraZ - z) * fov
      point.set(((point.x - .5) * aspect - distance * tangent.y / length) * unit,
        (.5 - point.y - distance * tangent.x * aspect / length) * unit, z)
      const passage = Math.max(.001, ease(0, .08, cycle) * (1 - ease(.92, 1, cycle)))
      const size = (.023 + .108 * seed ** 3) * (1 - .64 * gallery) * Math.min(1, aspect) * passage
      scale.set(size * (1.1 + .29 * seed), size * (.91 + .21 * Math.cos(index)), size)
      matrix.compose(point, rotation, scale)
      drops.setMatrixAt(index, matrix)
    }
    drops.instanceMatrix.needsUpdate = true
  }

  function screenAt(u: number, out: THREE.Vector3) {
    return path.getPoint(u, out)
  }

  return {
    optics, backdrop, primary, satellite, tributary, drops, update, screenAt,
    dispose() {
      for (const mesh of [backdrop, primary.mesh, satellite.mesh, tributary.mesh, drops]) mesh.geometry.dispose()
      optics.background.dispose()
      film.dispose()
      dropMaterial.dispose()
    },
  }
}
