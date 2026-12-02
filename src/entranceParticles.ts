import * as THREE from 'three'

const screenPoint = new THREE.Vector3()
const origin = new THREE.Vector3()
const color = new THREE.Color()
const motionColor = new THREE.Color('#9cbdc9')
const sample = new THREE.Vector3()

function randomSequence() {
  let state = 70321
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
}

function glyphPoints(stage: HTMLElement, camera: THREE.Camera) {
  const bounds = stage.getBoundingClientRect()
  const raster = document.createElement('canvas')
  raster.width = Math.ceil(bounds.width)
  raster.height = Math.ceil(bounds.height)
  const ctx = raster.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('The entrance text could not be sampled')

  for (const node of stage.querySelectorAll('.identity .eyebrow, .identity h1, .identity__lead, .identity__detail')) {
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT)
    for (let text = walker.nextNode(); text; text = walker.nextNode()) {
      const parent = text.parentElement!
      const style = getComputedStyle(parent)
      ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
      ctx.fillStyle = style.color
      ctx.textBaseline = 'alphabetic'
      ctx.letterSpacing = style.letterSpacing === 'normal' ? '0px' : style.letterSpacing
      const metrics = ctx.measureText('Hg')
      const range = document.createRange()
      const value = text.textContent ?? ''
      for (let i = 0; i < value.length; i++) {
        if (/\s/.test(value[i])) continue
        range.setStart(text, i)
        range.setEnd(text, i + 1)
        const rect = range.getBoundingClientRect()
        const baseline = rect.top + (rect.height + metrics.fontBoundingBoxAscent - metrics.fontBoundingBoxDescent) / 2
        ctx.fillText(style.textTransform === 'uppercase' ? value[i].toUpperCase() : value[i], rect.left - bounds.left, baseline - bounds.top)
      }
    }
  }

  const pixels = ctx.getImageData(0, 0, raster.width, raster.height).data
  const points: number[] = []
  const colors: number[] = []
  const step = Math.max(3, Math.round(bounds.width / 410))
  origin.setFromMatrixPosition(camera.matrixWorld)
  for (let y = 0; y < raster.height; y += step) {
    for (let x = 0; x < raster.width; x += step) {
      const address = (y * raster.width + x) * 4
      if (pixels[address + 3] < 125) continue
      screenPoint.set((x / bounds.width) * 2 - 1, 1 - (y / bounds.height) * 2, 0.5).unproject(camera)
      screenPoint.sub(origin).multiplyScalar(-origin.z / screenPoint.z).add(origin)
      points.push(screenPoint.x, screenPoint.y, screenPoint.z)
      color.setRGB(pixels[address] / 255, pixels[address + 1] / 255, pixels[address + 2] / 255, THREE.SRGBColorSpace)
      colors.push(color.r, color.g, color.b)
    }
  }
  if (!points.length) throw new Error('The entrance glyph layout was empty')
  return { points, colors }
}

const vertexShader = `
  attribute vec3 aTarget;
  attribute vec3 aTint;
  attribute float aSeed;
  attribute float aGlyph;
  uniform float uTime;
  uniform float uRatio;
  varying vec3 vTint;
  varying float vAlpha;
  void main() {
    float gather = aGlyph > 0.5
      ? smoothstep(0.31 + aSeed * 0.11, 0.83, uTime)
      : smoothstep(aSeed * 0.19, 0.48 + aSeed * 0.13, uTime);
    vec3 bend = vec3(sin(aSeed * 28.0), cos(aSeed * 17.0), sin(aSeed * 33.0));
    vec3 drift = bend * (0.3 + aSeed * 0.68) * sin(gather * 3.14159);
    vec3 point = mix(position, aTarget, gather) + drift;
    vec4 mv = modelViewMatrix * vec4(point, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = (aGlyph > 0.5 ? 1.75 : 1.6 + aSeed * 0.9) * uRatio * clamp(10.8 / -mv.z, 0.65, 1.65);
    float resolve = aGlyph > 0.5 ? smoothstep(0.78, 0.98, uTime) : smoothstep(0.52, 0.91, uTime);
    float scatter = mix(0.19 + aSeed * 0.19, aGlyph > 0.5 ? 0.97 : 0.81, gather);
    float density = mix(step(0.87, aSeed), 1.0, smoothstep(0.07, 0.43, uTime));
    vTint = mix(vec3(0.31, 0.41, 0.45), aTint, gather);
    vAlpha = scatter * density * (1.0 - resolve);
  }
`
const fragmentShader = `
  varying vec3 vTint;
  varying float vAlpha;
  void main() {
    float soft = 1.0 - smoothstep(0.18, 0.5, length(gl_PointCoord - 0.5));
    gl_FragColor = vec4(vTint, soft * vAlpha);
    #include <colorspace_fragment>
  }
`

export function createEntranceParticles() {
  const geometry = new THREE.BufferGeometry()
  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: { uTime: { value: 0 }, uRatio: { value: 1 } },
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  })
  const object = new THREE.Points(geometry, material)
  object.visible = false
  object.frustumCulled = false
  object.renderOrder = 2
  const samples: { buffer: THREE.BufferAttribute; a: number; b: number; c: number; u: number; v: number }[] = []

  function initialize(stage: HTMLElement, camera: THREE.Camera, sources: THREE.BufferGeometry[]) {
    const rand = randomSequence()
    const { points, colors } = glyphPoints(stage, camera)
    const glyphCount = points.length / 3
    const count = glyphCount + 4300
    const target = new Float32Array(count * 3)
    target.set(points)
    const tint = new Float32Array(count * 3)
    tint.set(colors)
    const scatter = new Float32Array(count * 3)
    const seeds = new Float32Array(count)
    const glyph = new Float32Array(count)
    glyph.fill(1, 0, glyphCount)
    samples.length = 0
    for (let index = 0; index < count; index++) {
      const end = index * 3
      const angle = rand() * Math.PI * 2
      const radius = Math.pow(rand(), 1.22)
      const z = (rand() - 0.5) * 7.8
      const x = Math.cos(angle) * radius
      scatter.set([x * 7.1 + z * 0.16, Math.sin(angle) * radius * 3.35 + x * 0.52, z], end)
      seeds[index] = rand()
      if (index < glyphCount) continue
      const source = sources[rand() > 0.1 ? 0 : 1]
      const triangles = source.getIndex()!
      const triangle = Math.floor(rand() * triangles.count / 3) * 3
      let u = rand()
      let v = rand()
      if (u + v > 1) { u = 1 - u; v = 1 - v }
      samples.push({ buffer: source.getAttribute('position') as THREE.BufferAttribute,
        a: triangles.getX(triangle), b: triangles.getX(triangle + 1), c: triangles.getX(triangle + 2), u, v })
      tint.set(motionColor.toArray(), end)
    }
    geometry.setAttribute('position', new THREE.BufferAttribute(scatter, 3))
    geometry.setAttribute('aTarget', new THREE.BufferAttribute(target, 3).setUsage(THREE.DynamicDrawUsage))
    geometry.setAttribute('aTint', new THREE.BufferAttribute(tint, 3))
    geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1))
    geometry.setAttribute('aGlyph', new THREE.BufferAttribute(glyph, 1))
    object.visible = true
  }

  function update(time: number, dpr: number) {
    const target = geometry.getAttribute('aTarget')
    if (!target) return
    const start = target.count - samples.length
    for (let index = 0; index < samples.length; index++) {
      const { buffer, a, b, c, u, v } = samples[index]
      sample.fromBufferAttribute(buffer, a).multiplyScalar(1 - u - v)
      sample.x += buffer.getX(b) * u + buffer.getX(c) * v
      sample.y += buffer.getY(b) * u + buffer.getY(c) * v
      sample.z += buffer.getZ(b) * u + buffer.getZ(c) * v
      target.setXYZ(start + index, sample.x, sample.y, sample.z)
    }
    target.needsUpdate = true
    material.uniforms.uTime.value = time
    material.uniforms.uRatio.value = dpr
  }

  return { object, initialize, update, dispose: () => { geometry.dispose(); material.dispose() } }
}
