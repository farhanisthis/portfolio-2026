import * as THREE from 'three'
import { flowCoordinate, livingSurfaces, surfacePoint } from './livingSurfaces'
import { deposition, livingTime, localReveal } from './livingTimeline'
import { mix, smooth, surfaceMaterial, tau } from './studies'
import type { Study, Theme } from './studies'

const rows = 72
const sides = 24
const layers = 6
const cloudPerLayer = 1350
const glyphCount = 2200
type Surface = ReturnType<typeof livingSurfaces>[number][number]
const releaseStart = Array.from({ length: layers }, (_, layer) => .08 + layer * .009)
const releaseEnd = Array.from({ length: layers }, (_, layer) => .45 + layer * .012)
const depositStart = Array.from({ length: layers }, (_, layer) => deposition(layer))
const depositEnd = .982
const frontRange = 1.025
const guideSteps = 24

const coordinates: number[] = []
const sweepOrder: number[] = []
const indices: number[] = []
for (let row = 0; row <= rows; row++) {
  for (let side = 0; side <= sides; side++) {
    coordinates.push(row / rows, side / sides * tau)
    sweepOrder.push(row / rows)
    if (row === rows || side === sides) continue
    const current = row * (sides + 1) + side
    const next = current + sides + 1
    indices.push(current, current + 1, next, next, current + 1, next + 1)
  }
}

function makeMesh(surface: Surface, layer: number, point: THREE.Vector3) {
  const geometry = new THREE.BufferGeometry()
  const positions = new THREE.Float32BufferAttribute(new Float32Array(sweepOrder.length * 3), 3)
  for (let i = 0; i < sweepOrder.length; i++) {
    surfacePoint(surface, coordinates[2 * i], coordinates[2 * i + 1], point).toArray(positions.array, i * 3)
  }
  geometry.setAttribute('position', positions)
  geometry.setAttribute('sweepOrder', new THREE.Float32BufferAttribute(sweepOrder, 1))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const normals = geometry.getAttribute('normal')
  for (let row = 1; row < rows; row++) {
    const first = row * (sides + 1)
    point.fromBufferAttribute(normals, first)
    point.set(point.x + normals.getX(first + sides), point.y + normals.getY(first + sides), point.z + normals.getZ(first + sides)).normalize()
    normals.setXYZ(first, point.x, point.y, point.z)
    normals.setXYZ(first + sides, point.x, point.y, point.z)
  }
  const material = surfaceMaterial('#a3b1b1', .29 + (layer % 3) * .035, .63)
  material.clearcoat = .22
  material.clearcoatRoughness = .39
  const front = { value: -1 }
  const direction = { value: 1 }
  material.onBeforeCompile = shader => {
    shader.uniforms.front = front
    shader.uniforms.direction = direction
    shader.vertexShader = 'attribute float sweepOrder; varying float materialOrder; varying vec3 shell;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nmaterialOrder = sweepOrder; shell = position;')
    shader.fragmentShader = 'uniform float front, direction; varying float materialOrder; varying vec3 shell;\n' + shader.fragmentShader
      .replace('#include <clipping_planes_fragment>', `
        #include <clipping_planes_fragment>
        float edge = front;
        if (front > 0. && front < 1.) {
          vec3 cell = floor(shell * 57.);
          float grain = fract(sin(dot(cell, vec3(12.9898, 78.233, 39.425))) * 43758.5453);
          edge += (grain - .5) * .067 * smoothstep(0., .07, front) * (1. - smoothstep(.93, 1., front));
        }
        if ((materialOrder - edge) * direction < 0.) discard;
      `)
  }
  const mesh = new THREE.Mesh(geometry, material)
  mesh.frustumCulled = false
  return { mesh, front, direction, positions }
}

function generator() {
  let seed = 582157
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
}

function cloudMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      time: { value: 0 }, phase: { value: 0 }, ratio: { value: Math.min(devicePixelRatio, 1.6) }, word: { value: 1 },
      release: { value: Array(layers).fill(0) }, deposit: { value: Array(layers).fill(0) },
      releaseStart: { value: releaseStart }, releaseEnd: { value: releaseEnd }, depositStart: { value: depositStart },
      backbone: { value: Array.from({ length: guideSteps + 1 }, () => new THREE.Vector3()) },
      depositEnd: { value: depositEnd }, frontRange: { value: frontRange },
      silver: { value: new THREE.Color() }, warm: { value: new THREE.Color() }, letters: { value: new THREE.Color() },
    },
    vertexShader: `
      attribute vec3 destination, traits;
      attribute float streamIndex;
      uniform vec3 backbone[${guideSteps + 1}];
      uniform float time, phase, ratio, word;
      uniform float release[6], deposit[6];
      uniform float releaseStart[6], releaseEnd[6], depositStart[6], depositEnd, frontRange;
      uniform vec3 silver, warm, letters;
      varying vec3 ink;
      varying float opacity;
      void main() {
        float order = traits.x;
        float seed = traits.y;
        float strand = traits.z;
        int layer = min(5, int(strand));
        bool writing = strand > 5.5;
        float leave = mix(releaseStart[layer], releaseEnd[layer], order / frontRange);
        float arrive = mix(depositStart[layer], depositEnd, order / frontRange);
        float travel = smoothstep(leave, arrive, time);
        if (phase < .5) travel = smoothstep(.07 + seed * .17, arrive, time);
        if (writing) travel = smoothstep(.09 + seed * .12, .76 + order * .12, time);
        float arc = sin(travel * 3.14159265);
        vec3 path = mix(position, destination, travel);
        float current = sin(travel * 4.6 + order * 4.3 + strand * .69);
        if (phase < 1.5) {
          path += arc * vec3(current * .49, (.67 + .44 * current) * cos(strand * .77 + phase * .71),
            1.18 + .47 * sin(strand + order * 5.3));
        } else {
          float swell = sin(3.14159265 * order);
          float lift = phase < 2.5 ? .42 : -.24;
          path += arc * vec3(0., lift * swell, -.48 * swell);
          int i = min(${guideSteps - 1}, int(streamIndex));
          vec3 stream = mix(backbone[i], backbone[i+1], streamIndex - float(i));
          path = mix(path, stream, .74 * arc * arc);
        }
        float lifted = smoothstep(order - .019, order + .024, release[layer]);
        float remaining = 1. - smoothstep(order - .024, order + .031, deposit[layer]);
        float depthLight = .78 + .22 * smoothstep(-2.7, 1.35, path.z);
        opacity = (.54 + seed * .4) * depthLight * lifted * remaining;
        if (phase < .5) opacity = (.47 + seed * .52) * depthLight * remaining * mix(.55, 1., travel);
        if (writing) opacity = word * mix(.27, .87, travel) * (.61 + seed * .39);
        ink = mix(silver, warm, smoothstep(.63, .94, seed) * .8);
        if (writing) ink = mix(ink, letters, smoothstep(.54, .94, travel));
        vec4 eye = modelViewMatrix * vec4(path, 1.);
        gl_Position = projectionMatrix * eye;
        gl_PointSize = ratio * clamp(12. / -eye.z, .7, 1.45) * (1.65 + seed * 1.25 + arc * .46);
        if (writing) gl_PointSize *= .84;
      }`,
    fragmentShader: `
      varying vec3 ink;
      varying float opacity;
      void main() {
        float coverage = opacity * (1. - smoothstep(.16, .50, length(gl_PointCoord - .5)));
        if (coverage < .012) discard;
        gl_FragColor = vec4(ink, coverage);
        #include <colorspace_fragment>
      }`,
  })
}

function rasterize(lockup: HTMLElement, host: HTMLElement) {
  const hidden = lockup.hidden
  lockup.hidden = false
  const canvas = document.createElement('canvas')
  canvas.width = host.clientWidth
  canvas.height = host.clientHeight
  const context = canvas.getContext('2d', { willReadFrequently: true })!
  const origin = host.getBoundingClientRect()
  const groups = Array.from(lockup.querySelectorAll<HTMLElement>('[data-glyph]'), element => {
    const css = getComputedStyle(element)
    const text = element.firstChild as Text
    const range = document.createRange()
    const lines = new Map<number, { text: string; box: DOMRect }>()
    for (let i = 0; i < text.length; i++) {
      range.setStart(text, i)
      range.setEnd(text, i + 1)
      const box = range.getBoundingClientRect()
      const line = lines.get(box.top)
      if (line) {
        line.text += text.data[i]
        line.box.width = box.right - line.box.left
      } else {
        lines.set(box.top, { text: text.data[i], box })
      }
    }
    context.clearRect(0, 0, canvas.width, canvas.height)
    context.font = `${css.fontWeight} ${css.fontSize} "Manrope Variable"`
    context.letterSpacing = css.letterSpacing === 'normal' ? '0px' : css.letterSpacing
    context.textAlign = 'center'
    const metrics = context.measureText('A')
    const baselineOffset = (metrics.fontBoundingBoxAscent - metrics.fontBoundingBoxDescent) / 2
    lines.forEach(({ text: line, box }) => {
      context.fillText(line.trim(), box.left + box.width / 2 - origin.left, box.top + box.height / 2 - origin.top + baselineOffset)
    })
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data
    const samples: number[] = []
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i + 3] > 130) samples.push(i / 4)
    }
    return samples
  })
  lockup.hidden = hidden
  return { groups, width: canvas.width, height: canvas.height }
}

export function livingGeometry(): Study {
  const root = new THREE.Group()
  const point = new THREE.Vector3()
  const random = generator()
  const geometry = new THREE.BufferGeometry()
  const samples = layers * cloudPerLayer + glyphCount
  const origin = new THREE.BufferAttribute(new Float32Array(samples * 3), 3).setUsage(THREE.DynamicDrawUsage)
  const destination = origin.clone()
  const traits = new Float32Array(samples * 3)
  const streamIndex = new Float32Array(samples)
  const scatter = new Float32Array(samples * 3)
  const targets = Array.from({ length: 5 }, () => new Float32Array(samples * 3))
  const azimuth = new Float32Array(samples)
  for (let index = 0; index < samples; index++) {
    const layer = Math.floor(index / cloudPerLayer)
    const isGlyph = layer >= layers
    const along = isGlyph ? random() : ((index % cloudPerLayer) + .17 + random() * .65) / cloudPerLayer
    traits.set([along, random(), isGlyph ? 6 : layer], index * 3)
    streamIndex[index] = Math.acos(1 - 2 * flowCoordinate(layer, along)) / Math.PI * guideSteps
    azimuth[index] = random() * tau
    const x = (random() - .5) * 12.7
    const y = (random() + random() - 1) * 3.0 + .48 * Math.sin(x * .44)
    scatter.set([x, y, -2.44 + random() * 3.12], index * 3)
  }
  geometry.setAttribute('position', origin)
  geometry.setAttribute('destination', destination)
  geometry.setAttribute('traits', new THREE.BufferAttribute(traits, 3))
  geometry.setAttribute('streamIndex', new THREE.BufferAttribute(streamIndex, 1))
  const material = cloudMaterial()
  const cloud = new THREE.Points(geometry, material)
  cloud.frustumCulled = false
  root.add(cloud)
  const colors = ['#a4b4b4', '#c1ad93', '#8ca9ac', '#aebabe', '#bdab96', '#7d9699']
  const ivory = ['#7d9498', '#a49380', '#728e92', '#95a5aa', '#a29488', '#697c80']
  let banks: ReturnType<typeof makeMesh>[][] = []
  let theme: Theme = 'dark'
  let lastPair = -1
  let lastFrame = -1
  let narrow: boolean | undefined
  let liveKeel: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial> | undefined

  function clearSurfaces() {
    banks.flat().forEach(({ mesh }) => {
      root.remove(mesh)
      mesh.geometry.dispose()
      mesh.material.dispose()
    })
    if (liveKeel) {
      root.remove(liveKeel)
      liveKeel.geometry.dispose()
      liveKeel = undefined
    }
  }

  function palette() {
    banks.forEach(bank => bank.forEach(({ mesh }, layer) => mesh.material.color.set((theme === 'ivory' ? ivory : colors)[layer])))
    material.uniforms.silver.value.set(theme === 'ivory' ? '#405d67' : '#badce1')
    material.uniforms.warm.value.set(theme === 'ivory' ? '#91643c' : '#f2c496')
    material.uniforms.letters.value.set(theme === 'ivory' ? '#293535' : '#f2eee5')
  }

  function layout(host: HTMLElement, lockup: HTMLElement, camera: THREE.Camera) {
    const mobile = host.clientWidth < 660
    if (narrow !== mobile) {
      clearSurfaces()
      narrow = mobile
      const surfaces = livingSurfaces(mobile)
      banks = surfaces.map((bank, pose) => {
        const meshes = bank.map((surface, layer) => makeMesh(surface, layer, point))
        root.add(...meshes.map(({ mesh }) => mesh))
        for (let i = 0; i < layers * cloudPerLayer; i++) {
          const layer = Math.floor(i / cloudPerLayer)
          surfacePoint(bank[layer], traits[i * 3], azimuth[i], point).toArray(targets[pose], i * 3)
        }
        return meshes
      })
      const keel = banks[0][layers - 1].mesh
      liveKeel = new THREE.Mesh(keel.geometry.clone(), keel.material)
      liveKeel.frustumCulled = false
      root.add(liveKeel)
      palette()
    }
    const { width, height, groups } = rasterize(lockup, host)
    const near = new THREE.Vector3()
    const far = new THREE.Vector3()
    let allocation = 0
    groups.forEach((group, line) => {
      if (!group.length) return
      const count = line === 0 ? Math.floor(glyphCount * .7) : Math.floor(glyphCount * .15)
      for (let i = 0; i < count && allocation < glyphCount; i++, allocation++) {
        const pixel = group[Math.floor(i * group.length / count)]
        const x = (pixel % width + .5) / width * 2 - 1
        const y = 1 - (Math.floor(pixel / width) + .5) / height * 2
        near.set(x, y, 0).unproject(camera)
        far.set(x, y, .8).unproject(camera)
        near.lerp(far, -near.z / (far.z - near.z)).divide(root.scale)
        near.toArray(targets[0], (layers * cloudPerLayer + allocation) * 3)
      }
    })
    lastPair = -1
    lastFrame = -1
  }

  function update(progress: number) {
    if (progress === lastFrame || !liveKeel) return
    lastFrame = progress
    const { from, t } = livingTime(progress)
    if (lastPair !== from) {
      origin.array.set(from === 0 ? scatter : targets[from - 1])
      destination.array.set(targets[from])
      origin.needsUpdate = destination.needsUpdate = true
      lastPair = from
    }
    material.uniforms.phase.value = from
    material.uniforms.time.value = t
    material.uniforms.word.value = from === 0 ? 1 - localReveal(progress, 1) : 0
    cloud.visible = t < .996 && (from === 0 || t > .075)
    for (let layer = 0; layer < layers; layer++) {
      material.uniforms.release.value[layer] = THREE.MathUtils.clamp((t - releaseStart[layer]) / (releaseEnd[layer] - releaseStart[layer]), 0, 1) * frontRange
      material.uniforms.deposit.value[layer] = THREE.MathUtils.clamp((t - depositStart[layer]) / (depositEnd - depositStart[layer]), 0, 1) * frontRange
    }
    banks.forEach((bank, pose) => bank.forEach(({ mesh, front, direction }, layer) => {
      const release = material.uniforms.release.value[layer]
      const deposit = material.uniforms.deposit.value[layer]
      const retained = from > 0 && layer === layers - 1
      mesh.visible = !retained && (pose === from && deposit > 0 || pose === from - 1 && release < 1.02)
      front.value = pose === from ? deposit : release
      direction.value = pose === from ? -1 : 1
    }))
    liveKeel.visible = from > 0
    if (from > 0) {
      const keep = layers - 1
      const source = banks[from - 1][keep].positions.array
      const target = banks[from][keep].positions.array
      const live = liveKeel.geometry.getAttribute('position')
      const arc = smooth(.12, .93, t)
      const lift = Math.sin(Math.PI * arc)
      const height = from >= 3 ? -.24 : from === 2 ? .42 : .8
      for (let i = 0; i < sweepOrder.length; i++) {
        const j = i * 3
        const swell = from < 2 ? 1 : Math.sin(Math.PI * sweepOrder[i])
        live.setXYZ(i, mix(source[j], target[j], arc), mix(source[j + 1], target[j + 1], arc) + height * lift * swell,
          mix(source[j + 2], target[j + 2], arc) - (from < 2 ? 1.3 : .48) * lift * swell)
      }
      live.needsUpdate = true
      if (from >= 2) {
        // Opposite cross-section vertices give the center of the solid strand during the morph.
        for (let index = 0; index <= guideSteps; index++) {
          const vertex = Math.round(index * rows / guideSteps) * (sides + 1)
          material.uniforms.backbone.value[index].fromBufferAttribute(live, vertex)
            .lerp(point.fromBufferAttribute(live, vertex + sides / 2), .5)
        }
      }
      liveKeel.geometry.computeVertexNormals()
      // The retained surface is continuous once it finishes forming.
      banks[0][keep].front.value = -1
      banks[0][keep].direction.value = 1
      material.uniforms.release.value[keep] = -1
    }
  }

  return {
    root,
    update,
    layout,
    theme(next) { theme = next; palette() },
    dispose() {
      clearSurfaces()
      material.dispose()
      geometry.dispose()
    },
  }
}
