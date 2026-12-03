import '@fontsource-variable/manrope'
import './style.css'
import * as THREE from 'three'
import { createOptics } from './optics'
import { combinedStage, createStudies, studies } from './studies'
import { createParticles } from '../liquid/particles'

const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const track = el('track')
const host = el('canvas')
const title = el('study-title')
const copy = el('study-copy')
const scrub = el<HTMLInputElement>('scrub')
const theme = el<HTMLButtonElement>('theme')
const view = el<HTMLButtonElement>('view')
const close = el<HTMLButtonElement>('close')
const play = el<HTMLButtonElement>('play')
const reverse = el<HTMLButtonElement>('reverse')
const speed = el<HTMLButtonElement>('speed')
const entrance = el<HTMLButtonElement>('entrance')
const name = el('arrival-name')
const description = el('description')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const controls = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-study]'))
const query = new URLSearchParams(location.search)
const requested = Number(query.get('study'))
const combined = studies.length
let selected = Number.isInteger(requested) && requested >= 1 && requested <= studies.length ? requested - 1 : combined
let ivory = query.get('theme') === 'ivory'
let oblique = query.get('view') === 'oblique'
let closeup = query.get('angle') === 'close'
let backwards = false
let slow = false
let playing = false
let frame = 0
let progress = 0
let display: ReturnType<typeof createScene> | undefined
let entranceTime: number | undefined
let entranceRequest = 0
const ease = (a: number,b: number,n: number) => THREE.MathUtils.smoothstep(n,a,b)

history.scrollRestoration = 'manual'
scrollTo(0, 0)

function createScene() {
  const renderer = new THREE.WebGLRenderer({ antialias:true, powerPreference:'high-performance' })
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(35, 1, .1, 60)
  const optics = createOptics()
  const compact = host.clientWidth < 640
  const materials = [optics.surface(.27,true), optics.surface(1), optics.surface(.79)]
  const model = createStudies(compact, materials[0], materials[1], materials[2])
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(2,2),optics.background)
  backdrop.frustumCulled = false
  backdrop.renderOrder = -5
  scene.add(backdrop, model.root)
  renderer.setPixelRatio(Math.min(devicePixelRatio, compact ? 1.25 : 1.5))
  host.append(renderer.domElement)
  renderer.domElement.addEventListener('webglcontextlost', unavailable)
  const bounds = new THREE.Vector2()
  let width = 0, height = 0, lastIndex = -1, lastTime = -1
  let cloud: ReturnType<typeof createParticles> | undefined
  let lastView = ''

  function releaseCloud() {
    if (!cloud) return
    scene.remove(cloud.points)
    cloud.geometry.dispose()
    cloud.material.dispose()
    cloud = undefined
  }

  function draw() {
    const start = performance.now()
    if (width !== host.clientWidth || height !== host.clientHeight) {
      width = host.clientWidth
      height = host.clientHeight
      renderer.setSize(width, height, false)
      optics.resize(renderer.getDrawingBufferSize(bounds))
      camera.aspect = width / Math.max(1,height)
      camera.updateProjectionMatrix()
    }
    const arrival = entranceTime !== undefined
    const index = arrival ? combined : selected
    const time = arrival ? 1 : progress
    if (index !== lastIndex || time !== lastTime) {
      model.draw(index, time)
      lastIndex = index
      lastTime = time
    }
    const choreography = index === combined && !arrival
    const sweep = choreography ? Math.sin(time * Math.PI * 1.92 - .72) : 0
    const approaching = choreography ? Math.sin(Math.PI * ease(.03,.32,time)) : 0
    const carry = choreography ? Math.sin(Math.PI * ease(.22,.67,time)) : 0
    const fit = Math.max(1,1.38/camera.aspect)
    const distance = fit * (closeup ? 9.9 : 11.15) - approaching * 2.23
    const room = Math.min(1,camera.aspect / 1.6)
    model.root.position.set(arrival ? (compact ? .05 : 1.63) : sweep * 1.1 * room,
      arrival ? (compact ? -.63 : -.57) : .23 * carry,
      choreography ? .64*carry - .42*Math.sin(time*6.2) : 0)
    model.root.scale.setScalar(arrival && !compact ? .91 : 1)
    camera.position.set((oblique ? distance*.48 : 0) + sweep*.64, distance * (oblique ? .19 : .047) + carry*.55,
      distance * (oblique ? .87 : 1))
    camera.lookAt(sweep*.39, Math.max(0,1.25-camera.aspect)*.14 + carry*.14 + (closeup ? .29 : 0),0)
    camera.updateMatrixWorld()
    optics.theme(ivory)
    optics.formation.value = arrival ? ease(2.74,4.18,entranceTime!) : 1
    const viewKey = `${width},${height},${closeup},${oblique}`
    if (arrival && entranceTime! < 4.5) {
      if (!cloud || viewKey !== lastView) {
        releaseCloud()
        model.root.updateMatrixWorld(true)
        cloud = createParticles(model.entranceSurface,camera,name,host,compact)
        scene.add(cloud.points)
      }
      cloud.material.uniforms.time.value = entranceTime!
      cloud.material.uniforms.color.value.set(ivory ? '#2f5b68' : '#b7dce9')
    } else releaseCloud()
    lastView = viewKey
    renderer.render(scene,camera)
    host.dataset.triangles = String(renderer.info.render.triangles)
    host.dataset.submitMs = (performance.now() - start).toFixed(2)
  }

  return {
    draw,
    dispose() {
      releaseCloud()
      renderer.domElement.removeEventListener('webglcontextlost', unavailable)
      model.root.children.forEach(object => { if (object instanceof THREE.Mesh) object.geometry.dispose() })
      backdrop.geometry.dispose()
      optics.background.dispose()
      materials.forEach(material => material.dispose())
      renderer.dispose()
      renderer.domElement.remove()
    },
  }
}

function render() {
  name.hidden = entranceTime === undefined
  description.hidden = entranceTime !== undefined
  name.style.setProperty('--arrival-opacity', String(entranceTime === undefined ? 0 : ease(3.18,4.05,entranceTime)))
  scrub.value = String(Math.round(progress * 1000))
  host.dataset.progress = progress.toFixed(4)
  if (selected === combined) copy.textContent = studies[combinedStage(progress)][1]
  display?.draw()
}

function distance() {
  return Math.max(1,track.clientHeight - innerHeight)
}

function seek(time: number) {
  entranceTime = undefined
  const top = Math.round(time * distance())
  progress = top / distance()
  scrollTo({top,behavior:'instant'})
  render()
}

function pause() {
  entranceRequest++
  playing = false
  play.textContent = 'Play'
  cancelAnimationFrame(frame)
}

function run() {
  if (playing) { pause(); return }
  pause()
  entranceTime = undefined
  if (reduced.matches) { seek(backwards ? 0 : 1); return }
  const direction = backwards ? -1 : 1
  if (backwards ? progress <= 0 : progress >= 1) seek(backwards ? 1 : 0)
  playing = true
  play.textContent = 'Pause'
  const origin = progress
  const start = performance.now()
  const duration = selected === combined ? (slow ? 32200 : 15500) : (slow ? 12500 : 4800)
  function step(now: number) {
    const next = THREE.MathUtils.clamp(origin + (now-start) / duration * direction,0,1)
    seek(next)
    if (next > 0 && next < 1) frame = requestAnimationFrame(step)
    else pause()
  }
  frame = requestAnimationFrame(step)
}

async function startEntrance() {
  pause()
  const version = ++entranceRequest
  await document.fonts.load('800 80px "Manrope Variable"')
  if (version !== entranceRequest || !display) return
  if (reduced.matches) { entranceTime = 4.8; render(); return }
  const started = performance.now()
  function step(now: number) {
    entranceTime = Math.min(4.8,(now-started)/1000)
    render()
    if (entranceTime < 4.8) frame = requestAnimationFrame(step)
  }
  frame = requestAnimationFrame(step)
}

function updateControls() {
  title.textContent = selected === combined ? 'Combined flow' : studies[selected][0]
  copy.textContent = studies[selected === combined ? combinedStage(progress) : selected][1]
  controls.forEach((button,index) => button.setAttribute('aria-pressed',String(index === selected)))
  theme.setAttribute('aria-pressed',String(ivory))
  theme.textContent = ivory ? 'Dark' : 'Ivory'
  view.setAttribute('aria-pressed',String(oblique))
  view.textContent = oblique ? 'Front' : 'Oblique'
  close.setAttribute('aria-pressed',String(closeup))
  document.documentElement.toggleAttribute('data-ivory',ivory)
  const parameters = new URLSearchParams({study:selected === combined ? 'all' : String(selected+1)})
  if (ivory) parameters.set('theme','ivory')
  if (oblique) parameters.set('view','oblique')
  if (closeup) parameters.set('angle','close')
  history.replaceState(null,'',`/water-lab?${parameters}`)
}

function unavailable() {
  pause()
  entranceTime = undefined
  name.hidden = true
  description.hidden = false
  display?.dispose()
  display = undefined
  el('fallback').hidden = false
  ;[theme,view,close,play,reverse,speed,scrub,entrance].forEach(control => { control.disabled = true })
  delete host.dataset.ready
}

function refresh() { updateControls(); render() }
controls.forEach((button,index) => button.addEventListener('click',() => {
  pause()
  selected = index
  updateControls()
  seek(0)
}))
theme.addEventListener('click',() => { ivory = !ivory; refresh() })
view.addEventListener('click',() => { oblique = !oblique; refresh() })
close.addEventListener('click',() => { closeup = !closeup; refresh() })
play.addEventListener('click',run)
entrance.addEventListener('click',startEntrance)
reverse.addEventListener('click',() => {
  pause()
  backwards = !backwards
  reverse.setAttribute('aria-pressed',String(backwards))
})
speed.addEventListener('click',() => {
  pause()
  slow = !slow
  speed.setAttribute('aria-pressed',String(slow))
})
scrub.addEventListener('input',() => { pause(); seek(Number(scrub.value) / 1000) })
addEventListener('scroll',() => {
  const next = scrollY / distance()
  if (next === progress) return
  if (playing || entranceTime !== undefined) pause()
  entranceTime = undefined
  progress = next
  render()
},{passive:true})
addEventListener('resize',render,{passive:true})
reduced.addEventListener('change',() => {
  pause()
  if (entranceTime !== undefined) { entranceTime = 4.8; render() }
})

updateControls()
try {
  display = createScene()
  render()
  host.dataset.ready = 'true'
  if (query.get('entrance') === '1') void startEntrance()
} catch {
  unavailable()
}
