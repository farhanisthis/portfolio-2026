import '@fontsource-variable/manrope'
import './styles.css'
import * as THREE from 'three'
import { createStudioLighting } from '../../src/studioLighting'
import { createField, ease } from './field'
import { createParticles } from './particles'

const track = document.querySelector<HTMLElement>('#track')!
const host = document.querySelector<HTMLElement>('#viewport')!
const identity = document.querySelector<HTMLElement>('#identity')!
const heading = document.querySelector<HTMLElement>('h1')!
const closeup = document.querySelector<HTMLButtonElement>('#closeup')!
const theme = document.querySelector<HTMLButtonElement>('#theme')!
const replay = document.querySelector<HTMLButtonElement>('#replay')!
const skip = document.querySelector<HTMLButtonElement>('#skip')!
const fallback = document.querySelector<HTMLElement>('#fallback')!
const root = document.documentElement
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let ivory = new URLSearchParams(location.search).get('theme') === 'ivory'
let detail = false
let start = 0
let entering = !reduced.matches
let frame = 0
let method: ReturnType<typeof initialize> | undefined
let manual = 0

history.scrollRestoration = 'manual'
history.replaceState(history.state, '', location.pathname + location.search)
scrollTo(0, 0)

function initialize() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(34, 1, .1, 65)
  const environment = createStudioLighting(renderer)
  scene.environment = environment.texture
  scene.environmentIntensity = .96
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1
  const floorGeometry = new THREE.PlaneGeometry(2, 2)
  const backdrop = new THREE.ShaderMaterial({
    depthWrite: false,
    uniforms: { center: {value: new THREE.Color()}, edge: {value: new THREE.Color()} },
    vertexShader: `varying vec2 panel; void main() { panel = uv; gl_Position = vec4(position.xy,.999,1.); }`,
    fragmentShader: `
      uniform vec3 center, edge;
      varying vec2 panel;
      void main() {
        float halo = 1. - smoothstep(.04,.83,length((panel - vec2(.64,.48)) * vec2(.91,1.25)));
        gl_FragColor = vec4(mix(edge, center, halo), 1.);
        #include <colorspace_fragment>
      }`,
  })
  const floor = new THREE.Mesh(floorGeometry, backdrop)
  floor.frustumCulled = false
  floor.renderOrder = -10
  scene.add(floor)
  const handoff = { value: 0 }
  const glass = new THREE.MeshPhysicalMaterial({
    color: '#e4edf0', transmission: .92, roughness: .097, ior: 1.42, thickness: .42,
    attenuationColor: '#85b9bd', attenuationDistance: 3.8, clearcoat: .44, clearcoatRoughness: .115,
    specularIntensity: .96, iridescence: .075, iridescenceIOR: 1.21, iridescenceThicknessRange: [115, 280],
  })
  glass.onBeforeCompile = shader => {
    shader.uniforms.formation = handoff
    shader.vertexShader = 'varying vec3 liquidSample;\n' + shader.vertexShader
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n liquidSample = position;')
    shader.fragmentShader = 'uniform float formation; varying vec3 liquidSample;\n' + shader.fragmentShader
    shader.fragmentShader = shader.fragmentShader.replace('#include <clipping_planes_fragment>', `
      #include <clipping_planes_fragment>
      if (formation < 1.) {
        vec3 cell = floor(liquidSample * 140.);
        float grain = fract(sin(dot(cell, vec3(12.9898, 78.233, 39.425))) * 43758.5453);
        if (grain * .72 + (.5 + .5 * liquidSample.x) * .28 > formation) discard;
      }
    `)
  }
  const narrow = host.clientWidth < 640
  const field = createField(narrow ? 52 : 78, glass)
  const mesh = field.mesh
  scene.add(mesh)
  host.append(renderer.domElement)
  renderer.domElement.addEventListener('webglcontextlost', unavailable)
  renderer.setPixelRatio(Math.min(devicePixelRatio, narrow ? 1.2 : 1.45))
  let particles: ReturnType<typeof createParticles> | undefined
  let width = 0, height = 0

  function view(progress: number, inspect: boolean) {
    const compact = width < 640
    const stretch = Math.sin(Math.PI * progress)
    const scale = Math.min(1, camera.aspect * .83)
    mesh.scale.setScalar(compact ? 4.15 * scale : 5.1)
    mesh.position.set(compact ? .17 : (inspect ? .40 : 1.52 - progress * .40), compact ? -1.06 : -.20, .03)
    camera.position.set(-.38 + stretch * 1.12, .20 + progress * .09, inspect ? 9.4 : 12.25 + progress * .54)
    camera.lookAt(.06 + progress * .17, .12 - .10 * stretch, 0)
    camera.updateMatrixWorld()
  }

  function disposeParticles() {
    if (!particles) return
    scene.remove(particles.points)
    particles.geometry.dispose()
    particles.material.dispose()
  }

  function rebuildParticles() {
    disposeParticles()
    field.update(0)
    view(0, false)
    particles = createParticles(mesh, camera, heading, host, narrow)
    scene.add(particles.points)
  }

  function draw(progress: number, seconds: number) {
    if (width !== host.clientWidth || height !== host.clientHeight) {
      width = host.clientWidth
      height = host.clientHeight
      renderer.setSize(width, height, false)
      camera.aspect = width / Math.max(1, height)
      camera.updateProjectionMatrix()
      if (seconds < 4.5) rebuildParticles()
    }
    field.update(progress)
    view(progress, detail)
    const lighting = ivory ? 1 : 0
    backdrop.uniforms.center.value.set(ivory ? '#f4f1ea' : '#294553')
    backdrop.uniforms.edge.value.set(ivory ? '#cbc9c2' : '#10181e')
    scene.environmentIntensity = .91 + .13 * lighting
    glass.color.set(ivory ? '#dce9ec' : '#e4edf0')
    handoff.value = ease(2.75, 4.18, seconds)
    mesh.visible = seconds > 2.75
    if (particles) {
      particles.points.visible = seconds < 4.5
      particles.material.uniforms.time.value = seconds
      particles.material.uniforms.color.value.set(ivory ? '#315e70' : '#a8d7e3')
    }
    renderer.render(scene, camera)
    host.dataset.triangles = String(renderer.info.render.triangles)
    host.dataset.points = String(renderer.info.render.points)
  }

  return {
    draw, restart: rebuildParticles,
    compile() {
      mesh.visible = true
      renderer.compile(scene, camera)
      mesh.visible = false
    },
    dispose() {
      renderer.domElement.removeEventListener('webglcontextlost', unavailable)
      disposeParticles()
      floorGeometry.dispose()
      backdrop.dispose()
      environment.dispose()
      mesh.geometry.dispose()
      glass.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    },
  }
}

function render(now: number) {
  if (entering && scrollY !== 0) scrollTo(0, 0)
  const maximum = Math.max(1, track.clientHeight - innerHeight)
  const progress = reduced.matches ? manual : Math.min(1, scrollY / maximum)
  const seconds = entering ? Math.min(4.5, (now - start) / 1000) : 4.5
  const reveal = 1 - ease(.04, .25, progress)
  identity.style.setProperty('--name', String(ease(3.18, 3.96, seconds) * reveal))
  identity.style.setProperty('--support', String(ease(3.75, 4.42, seconds) * reveal))
  host.dataset.progress = progress.toFixed(5)
  host.dataset.entrance = seconds.toFixed(2)
  method?.draw(progress, seconds)
  if (entering && seconds < 4.5) frame = requestAnimationFrame(render)
  else {
    entering = false
    root.classList.remove('entrance')
    skip.hidden = true
  }
}

function invalidate() {
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(render)
}

function finish() {
  entering = false
  root.classList.remove('entrance')
  invalidate()
}

function restart() {
  manual = 0
  scrollTo(0, 0)
  detail = false
  closeup.setAttribute('aria-pressed', 'false')
  entering = !reduced.matches
  start = performance.now()
  if (entering) {
    root.classList.add('entrance')
    skip.hidden = false
    method?.restart()
  }
  invalidate()
}

function unavailable() {
  cancelAnimationFrame(frame)
  method?.dispose()
  method = undefined
  root.classList.remove('entrance')
  root.dataset.fallback = ''
  identity.removeAttribute('style')
  fallback.hidden = false
  for (const control of document.querySelectorAll('button')) control.hidden = true
}

function setTheme() {
  root.toggleAttribute('data-ivory', ivory)
  theme.setAttribute('aria-pressed', String(ivory))
  theme.textContent = ivory ? 'Dark' : 'Ivory'
}
setTheme()
root.toggleAttribute('data-reduced', reduced.matches)
if (entering) root.classList.add('entrance')
addEventListener('pageshow', event => {
  if (!event.persisted) scrollTo(0, 0)
})
theme.addEventListener('click', () => { ivory = !ivory; setTheme(); invalidate() })
closeup.addEventListener('click', () => {
  detail = !detail
  closeup.setAttribute('aria-pressed', String(detail))
  finish()
})
replay.addEventListener('click', restart)
skip.addEventListener('click', () => { finish(); replay.focus() })
document.querySelectorAll<HTMLButtonElement>('[data-stop]').forEach(button => button.addEventListener('click', () => {
  finish()
  manual = Number(button.dataset.stop)
  scrollTo(0, Math.round((track.clientHeight - innerHeight) * manual))
  invalidate()
}))

try {
  await document.fonts.load('750 100px "Manrope Variable"')
  method = initialize()
  scrollTo(0, 0)
  start = performance.now()
  method.draw(0, entering ? 0 : 4.5)
  method.compile()
  start = performance.now()
  invalidate()
  host.dataset.ready = 'true'
  addEventListener('scroll', invalidate, {passive: true})
  addEventListener('resize', invalidate, {passive: true})
  reduced.addEventListener('change', () => { root.toggleAttribute('data-reduced', reduced.matches); finish() })
} catch {
  unavailable()
}
