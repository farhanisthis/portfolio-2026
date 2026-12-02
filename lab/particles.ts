import * as THREE from 'three'
import { infoCenters, sequence, tau } from './studies'
import type { Study } from './studies'

function glyphs() {
  const canvas = document.createElement('canvas')
  canvas.width = 920
  canvas.height = 216
  const context = canvas.getContext('2d')!
  context.font = '800 165px "Manrope Variable", sans-serif'
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.fillText('Farhan Ali.', 460, 113)
  const data = context.getImageData(0, 0, 920, 216).data
  const targets: [number, number][] = []
  for (let y = 0; y < 216; y += 2) for (let x = 0; x < 920; x += 2) {
    if (data[(y * 920 + x) * 4 + 3] > 128) targets.push([(x - 460) / 99, (108 - y) / 99])
  }
  return targets
}

export function particles(): Study {
  const root = new THREE.Group()
  const geometry = new THREE.BufferGeometry()
  const count = 10500
  const targets = Array.from({ length: 5 }, () => new Float32Array(count * 3))
  const seeds = new Float32Array(count)
  const letters = new Float32Array(count)
  const text = glyphs()
  let state = 92715
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
  for (let i = 0; i < count; i++) {
    const j = i * 3
    const u = random(), v = random(), w = random()
    const a = u * tau * 1.47 + (i % 2) * Math.PI
    const radius = 1.36 + 1.31 * v
    const rise = (u - .5) * 2.8
    targets[0].set([radius * Math.cos(a) * 1.15, rise + .64 * radius * Math.sin(a), 1.16 * radius * Math.sin(a)], j)

    const writing = i < 7800
    letters[i] = Number(writing)
    if (writing) {
      const [x, y] = text[Math.floor(v * text.length)]
      targets[1].set([x + (w - .5) * .027, y + .31, (u - .5) * .016], j)
    } else {
      const angle = u * tau
      targets[1].set([Math.cos(angle) * (4.6 + w * .54), Math.sin(angle) * (1.64 + v * .47), -1.25 + w], j)
    }

    const station = i % 3
    const angle = u * tau * 1.05
    const spread = 1.05 * v ** .6
    targets[2].set([infoCenters[station] + Math.cos(angle) * spread, -.84 + Math.sin(angle) * spread * .51,
      (w - .5) * .56 + Math.sin(u * tau * 2) * .32], j)

    const edge = i % 2 ? 1 : -1
    const slope = (u - .5) * 6.03
    const curl = Math.abs(2 * u - 1) ** 3
    targets[3].set([1.8 + slope, edge * (1.40 + curl * .52 + (v - .5) * .15), -.58 + edge * .2 + w * .55], j)
    targets[4].set([1.84 + slope * 1.08, edge * (1.48 + curl * .42 + (v - .5) * .25), -.88 + edge * .17 + w * .66], j)
    seeds[i] = random()
  }
  geometry.setAttribute('position', new THREE.BufferAttribute(targets[0], 3))
  targets.slice(1).forEach((target, i) => geometry.setAttribute(`target${i + 1}`, new THREE.BufferAttribute(target, 3)))
  geometry.setAttribute('seed', new THREE.BufferAttribute(seeds, 1))
  geometry.setAttribute('letter', new THREE.BufferAttribute(letters, 1))
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      phase: { value: 0 }, blend: { value: 0 }, pixelSize: { value: Math.min(devicePixelRatio, 1.6) },
      warm: { value: new THREE.Color('#ecbe83') }, cool: { value: new THREE.Color('#8ecdd2') },
    },
    vertexShader: `
      attribute vec3 target1, target2, target3, target4;
      attribute float seed, letter;
      uniform float phase, blend, pixelSize;
      varying vec3 tint;
      varying float alpha;
      uniform vec3 warm, cool;
      void main() {
        vec3 from = phase < .5 ? position : (phase < 1.5 ? target1 : (phase < 2.5 ? target2 : target3));
        vec3 to = phase < .5 ? target1 : (phase < 1.5 ? target2 : (phase < 2.5 ? target3 : target4));
        float p = smoothstep(seed * .18, .81 + seed * .17, blend);
        vec3 bend = vec3(cos(seed * 120.), sin(seed * 81.), sin(seed * 43.));
        vec3 world = mix(from, to, p) + bend * sin(p * 3.14159) * (.2 + seed * .58);
        vec4 camera = modelViewMatrix * vec4(world, 1.);
        gl_Position = projectionMatrix * camera;
        gl_PointSize = pixelSize * clamp(13. / -camera.z, .66, 1.67) * (1.07 + seed * 1.07);
        tint = mix(cool, warm, smoothstep(.25, .82, seed));
        float word = phase < .5 ? smoothstep(.72, 1., blend) : (phase < 1.5 ? 1. - smoothstep(0., .28, blend) : 0.);
        float rest = phase > 2.5 ? mix(1., .59 + seed * .35, blend) : 1.;
        alpha = rest * (.35 + seed * .61) * (1. - word * letter * .79);
      }`,
    fragmentShader: `
      varying vec3 tint;
      varying float alpha;
      void main() {
        gl_FragColor = vec4(tint, alpha * (1. - smoothstep(.13, .50, length(gl_PointCoord - .5))));
        #include <colorspace_fragment>
      }`,
  })
  const cloud = new THREE.Points(geometry, material)
  cloud.frustumCulled = false
  root.add(cloud)
  return {
    root,
    update(progress) {
      const [index, blend] = sequence(progress)
      material.uniforms.phase.value = index
      material.uniforms.blend.value = blend
    },
    theme(theme) {
      material.uniforms.warm.value.set(theme === 'ivory' ? '#91603e' : '#ecbe83')
      material.uniforms.cool.value.set(theme === 'ivory' ? '#376970' : '#8ecdd2')
    },
    dispose() {
      geometry.dispose()
      material.dispose()
    },
  }
}
