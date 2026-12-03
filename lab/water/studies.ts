import * as THREE from 'three'
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js'

const { lerp } = THREE.MathUtils
const smooth = (a: number, b: number, n: number) => THREE.MathUtils.smoothstep(n, a, b)
const tau = Math.PI * 2

export const studies = [
  ['Droplets', 'Suspended drops round out under surface tension.'],
  ['Convergence', 'Two drops form a shared neck and coalesce.'],
  ['Spreading', 'Water fans into a curved sheet and sheds drops along its edge.'],
  ['Flow', 'Ridges and droplets travel downstream along two curved paths.'],
  ['Collision and breakup', 'An oblique impact lifts a sheet and sends droplets along its rim.'],
  ['Controlled settlement', 'The streams meet and fine ripples continue across the surface.'],
] as const

export function combinedStage(t: number) {
  return t < .09 ? 0 : t < .24 ? 1 : t < .41 ? 2 : t < .59 ? 3 : t < .80 ? 4 : 5
}

type Surface = (u: number, v: number, point: THREE.Vector3) => void

function surfaceGrid(columns: number, rows: number, material: THREE.Material, closed = false) {
  const geometry = new THREE.BufferGeometry()
  const positions = new THREE.BufferAttribute(new Float32Array((columns + 1) * (rows + 1) * 3), 3)
  positions.setUsage(THREE.DynamicDrawUsage)
  const indices = []
  const stride = closed ? rows : rows + 1
  for (let u = 0; u < columns; u++) for (let v = 0; v < rows; v++) {
    const i = u * stride + v
    const next = u * stride + (closed ? (v + 1) % rows : v + 1)
    indices.push(i, i + stride, next, next, i + stride, next + stride)
  }
  geometry.setAttribute('position', positions)
  const depth = new THREE.BufferAttribute(new Float32Array((columns + 1) * stride), 1)
  depth.setUsage(THREE.DynamicDrawUsage)
  geometry.setAttribute('waterDepth', depth)
  geometry.setIndex(indices)
  const mesh = new THREE.Mesh(geometry, material)
  mesh.frustumCulled = false
  const point = new THREE.Vector3()
  return {
    mesh,
    draw(sample: Surface, thickness?: (u: number, v: number) => number) {
      for (let u = 0; u <= columns; u++) for (let v = 0; v < stride; v++) {
        sample(u / columns, v / rows, point)
        positions.setXYZ(u * stride + v, point.x, point.y, point.z)
        depth.setX(u * stride + v, thickness?.(u / columns, v / rows) ?? 1)
      }
      positions.needsUpdate = true
      depth.needsUpdate = true
      geometry.setDrawRange(0,indices.length)
      geometry.computeVertexNormals()
    },
  }
}

function twoDrops(material: THREE.Material, compact: boolean) {
  const resolution = compact ? 36 : 50
  const mesh = new MarchingCubes(resolution, material, false, false, 16000)
  mesh.isolation = 0
  mesh.scale.setScalar(3.18)
  mesh.frustumCulled = false
  const axis = Float32Array.from({length: resolution}, (_, i) => 2 * i / resolution - 1)
  function draw(time: number, collision: boolean) {
    const approach = smooth(.06, collision ? .40 : .59, time)
    const join = smooth(collision ? .34 : .46, collision ? .49 : .74, time)
    const release = collision ? smooth(.43, .63, time) : 0
    const gap = lerp(collision ? .65 : .58, .025, approach)
    const squeeze = .042 * Math.sin(approach * Math.PI)
    const oscillation = Math.sin((time - .56)*22) * smooth(.54,.64,time) * (1 - smooth(.67,1,time)) * .008
    const r0 = lerp(.187 + squeeze, .213, join) * (1 - release) + oscillation
    const r1 = lerp(.142 - squeeze * .4, .12, join) * (1 - release)
    const offsetY = (collision ? .11 : .065) * (1 - join)
    const neck = lerp(.023, .124, join)
    mesh.reset()
    for (let z = 1; z < resolution - 1; z++) {
      const pz = axis[z]
      for (let y = 1; y < resolution - 1; y++) {
        const py = axis[y]
        const a = (py + offsetY) ** 2 + (pz - .034) ** 2
        const b = (py - offsetY) ** 2 + (pz + .053 * (1 - join)) ** 2
        for (let x = 1; x < resolution - 1; x++) {
          const px = axis[x]
          const aDistance = Math.sqrt((px + gap * .94) ** 2 + a) - r0
          const bDistance = Math.sqrt((px - gap) ** 2 + b) - r1
          const h = Math.max(neck - Math.abs(aDistance - bDistance), 0) / neck
          mesh.setCell(x, y, z, -Math.min(aDistance, bDistance) + h * h * neck * .25)
        }
      }
    }
    mesh.update()
  }
  return {mesh, draw}
}

function random(seed: number) {
  const n = Math.sin(seed * 142.37 + .725) * 43758.5453
  return n - Math.floor(n)
}

export function createStudies(compact: boolean, film: THREE.Material, droplet: THREE.Material, volume: THREE.Material) {
  const root = new THREE.Group()
  const grids = [surfaceGrid(compact ? 55 : 126, compact ? 15 : 28, film), surfaceGrid(compact ? 55 : 98, compact ? 15 : 22, film)]
  const core = surfaceGrid(compact ? 54 : 84, compact ? 12 : 20, film, true)
  const merger = twoDrops(volume, compact)
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, compact ? 20 : 28, compact ? 14 : 20), droplet, 54)
  drops.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  drops.frustumCulled = false
  root.add(grids[0].mesh, grids[1].mesh, merger.mesh, drops, core.mesh)
  const instance = new THREE.Object3D()
  const point = new THREE.Vector3()
  let count = 0

  function drop(x: number, y: number, z: number, radius: number, stretch = 1, angle = 0) {
    if (radius < .006) return
    instance.position.set(x,y,z)
    instance.scale.set(radius / Math.sqrt(stretch), radius * stretch, radius * (1 + .13 * Math.sin(angle)))
    instance.rotation.set(.28 * Math.sin(angle * 1.2), 0, angle)
    instance.updateMatrix()
    drops.setMatrixAt(count++, instance.matrix)
  }

  function fan(time: number, collision: boolean): Surface {
    const onset = smooth(collision ? .37 : .02, collision ? .64 : .78, time)
    const gathering = collision ? smooth(.70, 1, time) : 0
    return (u,v,out) => {
      const angle = lerp(collision ? -.86 : -.17, collision ? 2.83 : 3.41, u)
      const petal = Math.sin(Math.PI * u) ** .64
      const curl = Math.sin(angle * 1.34 + .8)
      const rim = 1 + .088 * Math.sin(7 * angle + u * u * 12 - 3.3 * time)
        + .047 * Math.sin(16 * angle - u * u * 9 + time * 8) + .015 * Math.sin(28 * angle + u * u * 6)
      const spread = (.34 + onset * 2.92 * rim) * (1 - gathering * .69)
      const r = .09 + .17 * u + spread * v * (.29 + .71 * petal)
      const skew = Math.sin(angle * 2.1 + .65) * .24 * v * v
      const crest = onset * (v ** 1.7) * (.25 * Math.sin(u * 10 + u*u*4 - time * 5 + v * 2.4)
        + .055 * Math.sin(u * 26 - v * 13) + .031 * Math.sin(u * 12 + v * 28 - time * 8))
      out.set(r * Math.cos(angle) + skew + .15 * (1 - v) * (u - .5) + (collision ? .38 * v * petal : 0),
        -.49 + r * Math.sin(angle) * (collision ? .76 : .55 + .15 * petal) + .22 * v * curl,
        -.15 + onset * (.64 * Math.sin(v * 2.3) + (v ** 2) * (curl * .88 - .27)) + crest
          + (collision ? .34 * r * Math.cos(angle) : 0))
    }
  }

  function stream(time: number, settled: boolean, branch: number): Surface {
    const joining = settled ? smooth(.08,.83,time) : 0
    return (u,v,out) => {
      const t = u * tau
      const cross = v * 2 - 1
      const tip = .035 + .965 * Math.sin(Math.PI * u) ** .65
      const passage = t - 2.8 * time
      const roll = .85 * Math.sin(t - .4) + .48
      const width = tip * (.19 + .11 * Math.sin(t * 1.2 - time * 7) + .09 * Math.cos(t * 2 - time * 5))
        * (branch ? .83 : 2.06)
      const spacing = branch * lerp(.61, .20, joining)
      const openArc = .77 * Math.sin(Math.PI * u) + .62 * Math.sin(t + .17) - .34 * u
      const lowReturn = branch * joining * Math.sin(Math.PI * u) ** 1.25 * (.14 - .92 * u)
      out.set((u - .5) * (branch ? 6.4 : 7.5) + cross * tip * .10,
        lerp(Math.sin(1.15 * t - .64) * .65, openArc, joining) + spacing * Math.sin(u * Math.PI) + lowReturn
          - .13 + width * Math.cos(roll) * cross,
        Math.cos(t - .61) * .67 + branch * .22 + width * Math.sin(roll) * cross
          + .068 * tip * Math.sin(passage * 4.2 + cross * 1.8) + .037 * tip * Math.cos(passage * 9 - cross * 3))
    }
  }

  function filmDepth(time: number) {
    return (u: number,v: number) => .38 + .36 * (1 - v) + .56 * v ** 9
      + .18 * (1 + Math.sin(u * 25 + v * 13 - time * 9))
  }

  function drawCore(sample: Surface, gain: number, time: number) {
    core.mesh.visible = gain > .015
    if (!core.mesh.visible) return
    const center = new THREE.Vector3(), tangent = new THREE.Vector3()
    const side = new THREE.Vector3(), normal = new THREE.Vector3()
    let lastRing = -1
    let radius = 0
    core.draw((u,v,out) => {
      if (u !== lastRing) {
        sample(u,.45,center)
        sample(Math.min(1,u+.002),.45,tangent)
        sample(Math.max(0,u-.002),.45,side)
        tangent.sub(side).normalize()
        side.set(0,0,1).cross(tangent).normalize()
        normal.crossVectors(tangent,side).normalize()
        const taper = .007 + .993 * Math.sin(u*Math.PI) ** .68
        radius = gain * taper * (.22 + .047 * Math.sin(u*24-time*10) + .028 * Math.sin(u*51-time*15))
        lastRing = u
      }
      out.copy(center).addScaledVector(side, radius * Math.cos(v*tau)).addScaledVector(normal,radius*.75*Math.sin(v*tau))
    }, (u,v) => gain * (.42 + 1.47 * Math.sin(u*Math.PI) + .27 * Math.sin(u*27 + v*tau - time*10)))
  }

  function drawCombined(time: number) {
    count = 0
    const sheetStart = smooth(.22,.29,time)
    const firstMergeSize = smooth(.07,.13,time) * (1 - smooth(.235,.32,time))
    const secondMergeSize = smooth(.577,.631,time) * (1 - smooth(.665,.735,time))
    const secondImpact = time >= .54
    const mergeSize = secondImpact ? secondMergeSize : firstMergeSize
    merger.mesh.visible = mergeSize > .015
    if (merger.mesh.visible) {
      merger.mesh.scale.setScalar(3.18 * mergeSize)
      merger.mesh.position.set(0, -.43 * smooth(.18,.31,time) * (secondImpact ? 0 : 1), 0)
      merger.draw(secondImpact ? (time - .54) / .27 : time / .235, secondImpact)
    }
    const opening = fan(smooth(.23,.39,time),false)
    const wake = stream(smooth(.34,.64,time),false,0)
    const branch = stream(smooth(.34,.64,time),false,1)
    const splash = fan(.37 + .29 * smooth(.645,.765,time),true)
    const settled = stream(smooth(.80,1,time),true,0)
    const settledBranch = stream(smooth(.80,1,time),true,1)
    const fromFan = smooth(.34,.46,time)
    const feeding = smooth(.53,.64,time)
    const splashStart = smooth(.65,.73,time)
    const settle = smooth(.77,.97,time)
    const vector = new THREE.Vector3()
    const water = (secondary: boolean): Surface => (u,v,out) => {
      if (time < .65) {
        opening(u,v,out)
        out.multiplyScalar(sheetStart)
        if (secondary) out.multiplyScalar(.95).addScaledVector(THREE.Object3D.DEFAULT_UP,.04 * sheetStart)
        const current = secondary ? branch : wake
        current(u,v,vector)
        out.lerp(vector,fromFan)
        vector.set((secondary ? .45 : -.45) + (u-.5)*.51, (secondary ? .16 : -.14) + (v-.5)*.21, 0)
        out.lerp(vector,feeding)
      } else {
        splash(u,v,out)
        out.multiplyScalar(splashStart)
        if (secondary) out.multiplyScalar(.96)
        const current = secondary ? settledBranch : settled
        current(u,v,vector)
        out.lerp(vector,settle)
      }
    }
    const film = water(false)
    const edge = water(true)
    grids[0].mesh.visible = ((sheetStart > 0 && time < .64) || splashStart > .007)
    grids[1].mesh.visible = grids[0].mesh.visible
    if (grids[0].mesh.visible) {
      grids[0].draw(film,filmDepth(time))
      grids[1].draw((u,v,out) => {
        const band = Math.max(fromFan * (1 - feeding), settle)
        edge(u,lerp(.975 + .025 * Math.cos(v * tau),v,band),out)
        out.z += Math.sin(v * tau) * .017 * (1 - band) * Math.sin(Math.PI * u)
      })
    }
    drawCore(film, fromFan * (1 - feeding) + settle, time)
    for (let i = 0; i < 38; i++) {
      const a = i * 2.39996
      const initial = 1 - smooth(.045 + i * .0019,.16 + i * .0017,time)
      const orbit = .58 + 2.85 * Math.sqrt((i+.4)/38)
      if (initial > .002) {
        const cx = i % 2 ? -.33 : .33
        drop(lerp(cx,Math.sin(a)*orbit*1.08,initial), Math.cos(a)*orbit*.49*initial,
          (random(i+101)-.5)*1.8*initial, (.031 + random(i+11)**3*.27) * initial,1+.12*initial,a)
      } else if (time > .25) {
        const life = smooth(.25,.36,time) * (1 - smooth(.54,.65,time)) + smooth(.67,.78,time) * (1 - .72*settle)
        const along = (random(i+71) + fromFan*.39 + settle*.19) % 1
        const release = random(i+21) * life
        film(along,1,point)
        drop(point.x + Math.sin(a)*.32*release,point.y + Math.cos(a)*.37*release,point.z + .61*release,
          (.023 + random(i+81)**3*.083)*life,1+.19*release,a)
      }
    }
    drops.count = count
    drops.instanceMatrix.needsUpdate = true
  }

  function draw(index: number, time: number) {
    if (index === studies.length) { drawCombined(time); return }
    count = 0
    core.mesh.visible = false
    const impact = index === 4
    merger.mesh.visible = index === 1 || impact && time < .61
    if (merger.mesh.visible) {
      merger.mesh.scale.setScalar(3.18)
      merger.mesh.position.set(0,0,0)
      merger.draw(time, impact)
    }
    grids[0].mesh.visible = index === 2 || index === 3 || index === 5 || impact && time > .37
    grids[1].mesh.visible = grids[0].mesh.visible

    if (index === 0) {
      for (let i = 0; i < 28; i++) {
        const r = random(i + 11)
        const a = i * 2.39996
        const distance = .67 + 2.66 * Math.sqrt((i + .4) / 28)
        drop(Math.sin(a) * distance * 1.08 + .08 * Math.sin(time * tau + a),
          Math.cos(a) * distance * .53 + .16 * Math.sin(time * tau + a), (random(i + 101) - .5) * 2.1,
          .036 + r ** 3.05 * .38, 1 + (.12 + r * .08) * Math.sin(tau * time + a), a)
      }
    } else if (index === 1) {
      for (let i = 0; i < 15; i++) {
        const a = (i / 15) * tau
        const inward = smooth(.04 + i * .014, .50 + i * .026, time)
        const distance = lerp(2.62 + random(i) * .79, .44, inward)
        drop(Math.cos(a) * distance, Math.sin(a) * distance * .52 + .16 * Math.sin(inward * Math.PI),
          Math.sin(a * 2) * (1 - inward) * .72, (.037 + random(i + 90) * .08) * (1 - smooth(.80,1,inward)), 1 + .28 * inward, a)
      }
    } else if (index === 2 || impact) {
      const sample = fan(time, impact)
      if (grids[0].mesh.visible) {
        grids[0].draw(sample,filmDepth(time))
        grids[1].draw((u,v,out) => {
          sample(u, .975 + .025 * Math.cos(v * tau), out)
          out.z += Math.sin(v * tau) * (.020 + .012 * Math.sin(u * 12 + time * 6)) * Math.sin(Math.PI * u)
        })
      }
      if (!impact) {
        const spread = smooth(.03, .57, time)
        drop(0,-.47,.05,.38 * (1 - spread),1 - spread * .37,.9)
      }
      const emitted = smooth(impact ? .44 : .26, impact ? .76 : .84,time)
      for (let i = 0; i < 34; i++) {
        const u = .02 + random(i + 36) * .96
        const age = Math.max(0,(emitted - random(i + 17) * .77))
        if (age <= 0) continue
        sample(u,1,point)
        drop(point.x * (1 + age * .43), point.y + .38 * age - .63 * age ** 2,
          point.z + age * (random(i + 47) - .38), (.025 + .073 * random(i + 21) ** 2) * Math.min(1, age * 17),
          1.18 - age * .15, -point.x * .31)
      }
    } else {
      const settlement = index === 5
      const primary = stream(time, settlement, 0)
      const secondary = stream(time, settlement, 1)
      grids[0].draw(primary,filmDepth(time))
      grids[1].draw(secondary)
      drawCore(primary,1,time)
      for (let i = 0; i < 28; i++) {
        const progress = (random(i + 8) + time * (settlement ? .18 : .65)) % 1
        const select = i % 3 ? primary : secondary
        select(progress, i % 2, point)
        const distance = random(i + 15) * .32
        const edge = smooth(0,.12,progress) * (1 - smooth(.86,1,progress))
        drop(point.x, point.y + distance * (i % 2 ? 1 : -1), point.z + distance,
          (.022 + random(i + 9) ** 3 * .067) * edge, 1.2, -1.2)
      }
    }
    drops.count = count
    drops.instanceMatrix.needsUpdate = true
  }
  return { root, draw, entranceSurface: core.mesh }
}
