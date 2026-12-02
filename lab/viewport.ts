import * as THREE from 'three'
import { createStudioLighting } from '../src/studioLighting'
import { folding, infoCenters, minimal, mix, origami, sequence } from './studies'
import type { Study, StudyId, Theme } from './studies'
import { particles } from './particles'
import { livingGeometry } from './livingGeometry'
import { livingTime } from './livingTimeline'

const factories = { A: folding, B: particles, C: minimal, D: origami, E: livingGeometry }
const cameras = {
  A: [[1.1, 1.12, 12.8], [0, .04, 11.7], [-.40, .43, 12.15], [.36, .21, 11.4], [.45, .52, 12.9]],
  B: [[.58, .38, 11.75], [0, 0, 11.7], [0, .25, 12.22], [.15, .16, 11.52], [.30, .22, 12.35]],
  C: [[.98, .83, 11.4], [0, .07, 9.38], [-.48, .51, 12.10], [1.1, .31, 11.25], [.60, .58, 13.2]],
  D: [[.83, .45, 11.28], [0, .06, 11.35], [-.41, .31, 11.89], [.48, .34, 11.22], [.60, .37, 12.48]],
  E: [[.64, .53, 12.65], [.05, .05, 12.15], [-.28, .37, 12.4], [.37, .17, 12.3], [.11, .09, 12.07], [-.40, .16, 12.53]],
} as const
const aim = [[-.26, .08], [0, .08], [.12, -.13], [-.08, -.06], [.08, .03], [.36, .04]]
const temperatures = [0, .14, .88, .66, .27, .48]
const cold = new THREE.Color('#86b8ca')
const warm = new THREE.Color('#e9bf95')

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
  const glyphCamera = camera.clone()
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
  const lockup = stage.querySelector<HTMLElement>('[data-living="1"]')!
  let layoutWidth = 0
  let layoutHeight = 0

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
    const living = active === 'E'
    const [index, k] = living ? livingPose(progress) : sequence(progress)
    const points = cameras[active]
    const a = points[index], b = points[index + 1]
    const viewAngle = orbit * Math.PI / 180
    const passage = active === 'C' && index === 0 ? Math.sin(k * Math.PI) * 2.15 : 0
    const track = living && index === 1 ? Math.sin(Math.PI * k) : 0
    const travelX = track * (k - .35) * 1.75
    const distance = mix(a[2], b[2], k) * (living ? 1 : Math.max(1, 1.43 / camera.aspect)) - passage - .41 * track
    camera.position.set(mix(a[0], b[0], k) + travelX + Math.sin(viewAngle) * distance,
      mix(a[1], b[1], k) + .26 * track, distance * Math.cos(viewAngle))
    camera.lookAt(living ? mix(aim[index][0], aim[index + 1][0], k) + travelX * .42 : 0,
      living ? mix(aim[index][1], aim[index + 1][1], k) : .06, -.12)
    camera.updateMatrixWorld()
    if (living && (layoutWidth !== width || layoutHeight !== height)) {
      layoutWidth = width
      layoutHeight = height
      study.root.scale.x = camera.aspect / 1.87
      glyphCamera.aspect = camera.aspect
      glyphCamera.position.fromArray(cameras.E[1])
      glyphCamera.lookAt(aim[1][0], aim[1][1], -.12)
      glyphCamera.updateProjectionMatrix()
      glyphCamera.updateMatrixWorld()
      study.layout?.(host, lockup, glyphCamera)
    }
    if (living) {
      const temperature = mix(temperatures[index], temperatures[index + 1], k)
      stage.style.setProperty('--warmth', `${temperature * 100}%`)
      fill.color.copy(cold).lerp(warm, temperature)
      scene.environmentIntensity = mix(1.38, 1.62, temperature)
    }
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
    return `X ${camera.position.x.toFixed(2)} · Y ${camera.position.y.toFixed(2)} · Z ${camera.position.z.toFixed(2)} | ${living ? `${triangles} triangles · ${pointCount} points` : pointCount === '0' ? `${triangles} triangles` : `${pointCount} points`}`
  }

  return {
    draw,
    select(id: StudyId) {
      if (study) scene.remove(study.root)
      active = id
      layoutWidth = layoutHeight = 0
      fill.color.set('#82b6c1')
      scene.environmentIntensity = 1.45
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

function livingPose(progress: number) {
  const { from, t } = livingTime(progress)
  return [from, THREE.MathUtils.smoothstep(t, .08, .94)] as const
}
