import * as THREE from 'three'
import { createStudioLighting } from '../src/studioLighting'
import { folding, infoCenters, minimal, mix, origami, sequence } from './studies'
import type { Study, StudyId, Theme } from './studies'
import { particles } from './particles'

const factories = { A: folding, B: particles, C: minimal, D: origami }
const cameras = {
  A: [[1.1, 1.12, 12.8], [0, .04, 11.7], [-.40, .43, 12.15], [.36, .21, 11.4], [.45, .52, 12.9]],
  B: [[.58, .38, 11.75], [0, 0, 11.7], [0, .25, 12.22], [.15, .16, 11.52], [.30, .22, 12.35]],
  C: [[.98, .83, 11.4], [0, .07, 9.38], [-.48, .51, 12.10], [1.1, .31, 11.25], [.60, .58, 13.2]],
  D: [[.83, .45, 11.28], [0, .06, 11.35], [-.41, .31, 11.89], [.48, .34, 11.22], [.60, .37, 12.48]],
} as const

export function createViewport(host: HTMLElement, stage: HTMLElement, lost: () => void) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.12
  const scene = new THREE.Scene()
  const lighting = createStudioLighting(renderer)
  scene.environment = lighting.texture
  scene.environmentIntensity = 1.45
  const camera = new THREE.PerspectiveCamera(34, 1, .13, 110)
  const key = new THREE.DirectionalLight('#fff3df', 2.65)
  key.position.set(-3.5, 5.8, 4.1)
  const fill = new THREE.DirectionalLight('#82b6c1', 2.35)
  fill.position.set(4, .9, -4.6)
  scene.add(key, fill, new THREE.HemisphereLight('#c4dedb', '#4a433c', .94))
  const canvas = renderer.domElement
  host.append(canvas)
  canvas.addEventListener('webglcontextlost', lost)
  const cached = new Map<StudyId, Study>()
  let study: Study | undefined
  let active: StudyId = 'A'
  let theme: Theme = 'dark'
  const projected = new THREE.Vector3()
  const number = new Intl.NumberFormat()

  function draw(progress: number, orbit: number) {
    if (!study) return ''
    const width = host.clientWidth
    const height = host.clientHeight
    const ratio = renderer.getPixelRatio()
    if (canvas.width !== Math.floor(width * ratio) || canvas.height !== Math.floor(height * ratio)) {
      renderer.setSize(width, height, false)
    }
    camera.aspect = width / Math.max(1, height)
    camera.updateProjectionMatrix()
    const [index, k] = sequence(progress)
    const points = cameras[active]
    const a = points[index], b = points[index + 1]
    const viewAngle = orbit * Math.PI / 180
    const passage = active === 'C' && index === 0 ? Math.sin(k * Math.PI) * 2.15 : 0
    const distance = mix(a[2], b[2], k) * Math.max(1, 1.43 / camera.aspect) - passage
    camera.position.set(mix(a[0], b[0], k) + Math.sin(viewAngle) * distance, mix(a[1], b[1], k), distance * Math.cos(viewAngle))
    camera.lookAt(0, .06, -.12)
    camera.updateMatrixWorld()
    study.update(progress)
    if (progress > .34 && progress < .66) {
      infoCenters.forEach((x, i) => {
        projected.set(x, .02, 0).project(camera)
        stage.style.setProperty(`--station-${i}`, `${(projected.x + 1) * 50}%`)
      })
    }
    renderer.render(scene, camera)
    const triangles = number.format(renderer.info.render.triangles)
    const pointCount = number.format(renderer.info.render.points)
    return `X ${camera.position.x.toFixed(2)} · Y ${camera.position.y.toFixed(2)} · Z ${camera.position.z.toFixed(2)} | ${pointCount === '0' ? `${triangles} triangles` : `${pointCount} points`}`
  }

  return {
    draw,
    select(id: StudyId) {
      if (study) scene.remove(study.root)
      active = id
      study = cached.get(id) ?? factories[id]()
      cached.set(id, study)
      study.theme(theme)
      scene.add(study.root)
    },
    theme(next: Theme) {
      theme = next
      study?.theme(next)
      renderer.toneMappingExposure = next === 'ivory' ? 1.04 : 1.12
    },
    dispose() {
      canvas.removeEventListener('webglcontextlost', lost)
      cached.forEach(model => model.dispose())
      lighting.dispose()
      renderer.dispose()
      canvas.remove()
    },
  }
}
