import * as THREE from 'three'

export function createParticles(mesh: THREE.Mesh, camera: THREE.PerspectiveCamera, heading: HTMLElement, host: HTMLElement, narrow: boolean) {
  const count = narrow ? 5600 : 9600
  const letters = Math.floor(count * .37)
  let state = 62712
  const random = () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296)
  const geometry = new THREE.BufferGeometry()
  const scatter = new Float32Array(count * 3)
  const targets = new Float32Array(count * 3)
  const traits = new Float32Array(count * 2)
  const positions = mesh.geometry.getAttribute('position')
  const indices = mesh.geometry.getIndex()
  const triangles = mesh.geometry.drawRange.count / 3
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3()
  const point = new THREE.Vector3()
  const bounds = heading.getBoundingClientRect()
  const stage = host.getBoundingClientRect()
  const font = getComputedStyle(heading)
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(bounds.width)
  canvas.height = Math.ceil(bounds.height)
  const context = canvas.getContext('2d', {willReadFrequently: true})!
  context.font = `${font.fontWeight} ${font.fontSize} "Manrope Variable"`
  context.letterSpacing = font.letterSpacing
  const metrics = context.measureText(heading.textContent!)
  context.fillText(heading.textContent!, 0, (canvas.height + metrics.fontBoundingBoxAscent - metrics.fontBoundingBoxDescent) / 2)
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data
  const glyphs = []
  for (let i = 0; i < pixels.length; i += 4) if (pixels[i + 3] > 165) glyphs.push(i / 4)
  camera.updateMatrixWorld()
  mesh.updateMatrixWorld()
  const depth = new THREE.Vector3().project(camera).z
  const spread = camera.aspect * 4.2
  for (let i = 0; i < count; i++) {
    const band = random() * 2 - 1
    const x = band * spread
    const y = (random() + random() - 1) * 2.9 + Math.sin(band * 3.2) * .51
    scatter.set([x, y, -2.2 + random() * 3], i * 3)
    const isLetter = i < letters && glyphs.length > 0
    traits.set([random(), Number(isLetter)], i * 2)
    if (isLetter) {
      const pixel = glyphs[Math.floor(random() * glyphs.length)]
      point.set((bounds.left - stage.left + pixel % canvas.width) / stage.width * 2 - 1,
        1 - (bounds.top - stage.top + Math.floor(pixel / canvas.width)) / stage.height * 2, depth).unproject(camera)
    } else {
      const triangle = Math.floor(random() * triangles) * 3
      a.fromBufferAttribute(positions, indices?.getX(triangle) ?? triangle)
      b.fromBufferAttribute(positions, indices?.getX(triangle + 1) ?? triangle + 1)
      c.fromBufferAttribute(positions, indices?.getX(triangle + 2) ?? triangle + 2)
      const r = Math.sqrt(random())
      const s = random()
      point.copy(a).multiplyScalar(1 - r).addScaledVector(b, r * (1 - s)).addScaledVector(c, r * s)
      mesh.localToWorld(point)
    }
    point.toArray(targets, i * 3)
  }
  geometry.setAttribute('position', new THREE.BufferAttribute(scatter, 3))
  geometry.setAttribute('destination', new THREE.BufferAttribute(targets, 3))
  geometry.setAttribute('traits', new THREE.BufferAttribute(traits, 2))
  const material = new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false,
    uniforms: { time: {value: 0}, dpr: {value: Math.min(devicePixelRatio, narrow ? 1.2 : 1.45)}, color: {value: new THREE.Color()} },
    vertexShader: `
      attribute vec3 destination;
      attribute vec2 traits;
      uniform float time, dpr;
      varying float alpha;
      varying float glyph;
      void main() {
        float seed = traits.x;
        glyph = traits.y;
        float route = smoothstep(.58 + seed * .43, 3.08 + seed * .72 - .44 * glyph, time);
        vec3 p = mix(position, destination, route);
        p += sin(route * 3.14159) * vec3(sin(seed * 6.28) * .4, .66 * (seed - .23), 1.1 * sin(seed * 3.14));
        p.y += (1. - route) * .12 * sin(seed * 6.28 + time * 1.4);
        vec4 eye = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * eye;
        gl_PointSize = dpr * clamp(13.5 / -eye.z, .7, 1.35) * (1.4 + seed * 1.35);
        float handoff = glyph > .5 ? smoothstep(3.18, 3.96, time) : smoothstep(2.88 + seed * .34, 3.75 + seed * .33, time);
        alpha = (1. - handoff) * mix(.19 + seed * .35, .78, route);
      }`,
    fragmentShader: `
      uniform vec3 color;
      varying float alpha;
      varying float glyph;
      void main() {
        gl_FragColor = vec4(mix(color, color * 1.28, glyph), alpha * (1. - smoothstep(.13,.5,length(gl_PointCoord-.5))));
        #include <colorspace_fragment>
      }`,
  })
  const points = new THREE.Points(geometry, material)
  points.frustumCulled = false
  points.renderOrder = 2
  return { points, material, geometry }
}
