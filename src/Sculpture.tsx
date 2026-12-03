// @refresh reset
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { createStructure, surfacePosition, stationPosition } from './ribbonGeometry'
import { createEntranceParticles } from './entranceParticles'
import { ease, getPose, journeyDepth, mix, stations } from './path'
import type { Pose } from './path'
import type { Motion } from './motion'
import { branchCenters, flowingCenter, lateBay, laterStations, skillAnchors } from './storyGeometry'
import { exhibitOpening, storyShape } from './storyTiming'
import { projectAt } from './story'
import { exhibitRatio, projects } from './projects'
import { createStudioLighting } from './studioLighting'

interface SculptureProps {
  motion: Motion
  ready: () => void
  unavailable: () => void
}

function Scene({ motion, ready, unavailable }: SculptureProps) {
  const model = useMemo(createStructure, [])
  const particles = useMemo(createEntranceParticles, [])
  const screenPoint = useMemo(() => new THREE.Vector3(), [])
  const frame = useMemo(() => ({
    center: new THREE.Vector3(), horizontal: new THREE.Vector3(), vertical: new THREE.Vector3(),
    halfWidth: 0, halfHeight: 0,
  }), [])
  const shellMaterial = useRef<THREE.MeshPhysicalMaterial>(null)
  const foldMaterial = useRef<THREE.MeshStandardMaterial>(null)
  const shadow = useRef<THREE.ShadowMaterial>(null)
  const key = useRef<THREE.DirectionalLight>(null)
  const state = useRef({
    fonts: false, compiling: false, compiled: false, frame: false, finished: false, particlesReady: false,
    start: null as number | null, skip: false, width: 0, height: 0,
    lastPose: -1, lastOpening: -1, lastWidth: 0, lastHeight: 0,
  })
  const canvas = useThree(({ gl }) => gl.domElement)
  const invalidate = useThree((state) => state.invalidate)
  const renderer = useThree(({ gl }) => gl)
  const scene = useThree((state) => state.scene)

  useEffect(() => {
    try {
      const lights = createStudioLighting(renderer)
      scene.environment = lights.texture
      invalidate()
      return () => {
        scene.environment = null
        lights.dispose()
      }
    } catch {
      unavailable()
    }
  }, [renderer, scene, invalidate, unavailable])

  useEffect(() => {
    let mounted = true
    motion.invalidate.current = invalidate
    motion.skipEntrance.current = () => {
      if (!state.current.compiled) return false
      state.current.skip = true
      invalidate()
      return true
    }
    canvas.addEventListener('webglcontextlost', unavailable)
    Promise.all([
      document.fonts.load('800 100px "Manrope Variable"'),
      document.fonts.load('550 12px "JetBrains Mono Variable"'),
      document.fonts.ready,
    ]).then(() => {
      if (!mounted) return
      state.current.fonts = true
      invalidate()
    }).catch(() => { if (mounted) unavailable() })
    invalidate()
    return () => {
      mounted = false
      motion.invalidate.current = null
      motion.skipEntrance.current = null
      canvas.removeEventListener('webglcontextlost', unavailable)
    }
  }, [canvas, invalidate, motion.invalidate, motion.skipEntrance, unavailable])

  useEffect(() => () => {
    model.shell.dispose()
    model.fold.dispose()
    particles.dispose()
  }, [model, particles])

  useFrame(({ camera, size, scene, gl }) => {
    const stage = motion.stage.current
    if (!stage || !shellMaterial.current || !foldMaterial.current || !shadow.current || !key.current) return
    const gate = state.current
    const canEnter = () => !location.hash && window.scrollY <= 2

    function project(pose: Pose, retreat = 0) {
      const aspect = size.width / size.height
      const fit = Math.max(1, mix(1.4, 1.64, pose.arrival) / aspect)
      const sidestep = Math.sin(Math.PI * pose.travel) * 0.87
      const fitWindow = 1 - ease(0.13, 0.37, pose.progress) + ease(0.51, 0.66, pose.progress)
      const approachZ = mix(mix(10.1, 11.55, pose.opening), journeyDepth + 11.55, pose.travel)
      const passageClearance = Math.sin(Math.PI * pose.travel) ** 2 * 0.65
      const { beat } = pose
      const shape = storyShape(beat)
      const { recent, gather, approach, gallery, focus, modules, closing } = shape
      const contraction = gather * (1 - approach)
      const workshop = gallery * (1 - modules)
      const studio = ease(5.9, 6.8, beat) * (1 - ease(11.78, 12.67, beat)) + ease(13.43, 14.4, beat)
      const journeyTrack = ease(1.53, 3.56, beat) * (1 - ease(3.91, 4.49, beat))
      const networkOrbit = Math.sin(Math.PI * ease(11.78, 13.79, beat)) * (1 - closing)
      const cameraZ = approachZ + (fit - 1) * 11.45 * fitWindow + pose.arrival * 1.75 + passageClearance + retreat
        + recent * 1.35 - contraction * .62 + workshop * (1.08 - 1.32 * focus) + modules * .65
        + closing * (1.72 + (fit - 1) * .52) - journeyTrack * .31
      camera.position.set(
        mix(0.56, -0.06, pose.opening) + sidestep + 0.16 * pose.arrival + 1.10 * journeyTrack
          - .51 * contraction + Math.sin(focus * .84) * workshop * .58 - networkOrbit * .67 + closing * .43,
        mix(0.55, 0.03, pose.opening) + 0.22 * pose.passage + 0.57 * pose.arrival
          + .41 * recent - .47 * workshop + .61 * modules + .46 * networkOrbit - .62 * closing,
        cameraZ,
      )
      const compactNetwork = Math.max(0, 1.42 - aspect) * 1.6 * modules * (1 - closing)
      camera.lookAt(sidestep * 0.27 + .2 * pose.arrival + .49 * journeyTrack + .25 * workshop + .58 * closing,
        .07 - .26 * pose.arrival + .18 * workshop - .30 * modules + .58 * closing + compactNetwork, cameraZ - 11.71)
      camera.updateMatrixWorld()
      if (gate.lastPose !== pose.master || gate.lastOpening !== pose.opening
        || gate.lastWidth !== size.width || gate.lastHeight !== size.height) {
        const halfWidth = Math.min(size.width * .396, size.height * .75) / 2
        const halfHeight = halfWidth / exhibitRatio(projects[projectAt(beat)])
        const opening = exhibitOpening(beat)
        const depth = screenPoint.set(0, 0, journeyDepth + 1.25 - focus * 1.32).project(camera).z
        frame.center.set(.441, -.02, depth).unproject(camera)
        frame.horizontal.set(.441 + 2 / size.width, -.02, depth).unproject(camera).sub(frame.center)
        frame.vertical.set(.441, -.02 + 2 / size.height, depth).unproject(camera).sub(frame.center)
        frame.halfWidth = halfWidth * opening + 3
        frame.halfHeight = halfHeight + 3
        model.update(pose, gallery > 0 && modules < 1 ? frame : undefined)
        gate.lastPose = pose.master
        gate.lastOpening = pose.opening
        gate.lastWidth = size.width
        gate.lastHeight = size.height
      }
      const identityOpacity = ease(5.7, 10.7, approachZ)
      if (identityOpacity > 0) {
        screenPoint.set(0, 0, 0).project(camera)
        stage!.style.setProperty('--identity-y', `${(0.5 - screenPoint.y / 2) * 100}%`)
      }
      stage!.style.setProperty('--identity-distance', String(identityOpacity))
      stage!.style.setProperty('--atmosphere', String(pose.atmosphere * (1 - studio)))
      shellMaterial.current!.roughness = mix(mix(mix(0.43, 0.52, pose.atmosphere), .39, gather), .33, workshop)
      shellMaterial.current!.metalness = mix(mix(mix(0.65, 0.25, pose.atmosphere), .45, gather), .63, workshop)
      shellMaterial.current!.clearcoat = mix(mix(0.13, 0.01, pose.atmosphere), .13, gather)
      foldMaterial.current!.roughness = mix(mix(0.44, 0.66, pose.atmosphere), .48, gather)
      foldMaterial.current!.metalness = mix(mix(0.56, 0.18, pose.atmosphere), .43, gather)
      key.current!.color.setRGB(1, mix(0.95, 0.99, pose.atmosphere), mix(0.88, 0.95, pose.atmosphere))
      key.current!.target.position.z = journeyDepth * pose.arrival - workshop * 1.32 * focus
      key.current!.position.z = 4 + key.current!.target.position.z
      key.current!.target.updateMatrixWorld()
      stationPosition(0.117, pose, screenPoint)
      screenPoint.x -= 1.23
      screenPoint.y += 2.66
      screenPoint.project(camera)
      stage!.style.setProperty('--journey-x', `${(0.5 + screenPoint.x / 2) * 100}%`)
      stage!.style.setProperty('--journey-y', `${(0.5 - screenPoint.y / 2) * 100}%`)
      if (recent < 1) stations.forEach((u, index) => {
        // Keep the reading area clear of both shoulders around its ribbon recess.
        let crownX = 0
        let crownY = -Infinity
        let bayY = -Infinity
        for (const offset of [-0.047, -0.023, 0, 0.023, 0.047]) {
          for (const side of [-0.98, -0.66, -0.32, 0, 0.32, 0.66, 0.98]) {
            surfacePosition(u + offset, side, pose, screenPoint).project(camera)
            bayY = Math.max(bayY, screenPoint.y)
            if (offset === 0 && screenPoint.y > crownY) {
              crownX = screenPoint.x
              crownY = screenPoint.y
            }
          }
        }
        stage!.style.setProperty(`--station-${index}-x`, `${(0.5 + crownX / 2) * 100}%`)
        stage!.style.setProperty(`--station-${index}-y`, `${(0.5 - bayY / 2) * 100}%`)
        stage!.style.setProperty(`--station-${index}-leader`, `${Math.max(0, (bayY - crownY) * size.height / 2)}px`)
      })
      function anchor(label: string, x: number, y: number, z: number) {
        screenPoint.set(x, y, z).project(camera)
        stage!.style.setProperty(`--${label}-x`, `${(0.5 + screenPoint.x / 2) * 100}%`)
        stage!.style.setProperty(`--${label}-y`, `${(0.5 - screenPoint.y / 2) * 100}%`)
      }
      if (recent > 0 && beat < 4.48) {
        laterStations.forEach((x, index) => {
          const bay = lateBay(x)
          anchor(`station-${index + 3}`, x, bay.y + 1.14, bay.z)
        })
      }
      if (beat >= 4.48 && beat < 6.36) {
        branchCenters.forEach((x, index) => anchor(`part-${index}`, x, -.48, journeyDepth + .54))
      }
      if (beat >= 11.95 && beat < 13.76) {
        skillAnchors.forEach(([x, y], index) => anchor(`module-${index}`, x, y, journeyDepth + .65))
        const icons = Array.from(stage!.querySelectorAll<HTMLElement>('[data-skill-token]'),
          token => ({ token, box: token.parentElement!.getBoundingClientRect() }))
        icons.forEach(({ token, box }, index) => {
          const delay = index / icons.length * .30
          const travel = ease(.20 + delay, .80 + delay * .42, modules)
          const settled = ease(.51 + delay, .86 + delay * .45, modules)
          const stop = token.dataset.skillToken === '0' ? .22 : token.dataset.skillToken === '1' ? .87 : .48
          flowingCenter(mix(.016, stop, travel), shape, screenPoint).project(camera)
          const x = (screenPoint.x + 1) / 2 * size.width - box.left - 9
          const y = (1 - screenPoint.y) / 2 * size.height - box.top - box.height / 2
          token.style.setProperty('--token-x', `${mix(x, 0, settled)}px`)
          token.style.setProperty('--token-y', `${mix(y, 0, settled)}px`)
          token.style.setProperty('--token-label', String(settled))
          token.style.setProperty('--token-visibility', String(ease(.20 + delay, .28 + delay, modules) * (1 - ease(.04, .32, closing))))
        })
      }
    }

    function solid(opacity: number) {
      shellMaterial.current!.opacity = opacity
      foldMaterial.current!.opacity = opacity
      shadow.current!.opacity = opacity * 0.066
    }

    function finish() {
      gate.finished = true
      motion.synchronize.current?.()
      project(motion.pose.current)
      solid(1)
      particles.object.visible = false
      stage!.setAttribute('data-gpu-visible', '')
      stage!.removeAttribute('data-entrance')
      // Keep the resolved lettering visible until React applies the settled pose.
      stage!.style.setProperty('--intro-alpha', gate.start !== null && canEnter() ? '1' : '0')
      ready()
    }

    if (gate.finished) {
      project(motion.pose.current)
      return
    }
    if (!gate.compiling) {
      project(motion.pose.current)
      solid(0)
      if (!gate.fonts || !scene.environment) {
        if (gate.fonts) invalidate()
        return
      }
      gate.compiling = true
      gate.width = size.width
      gate.height = size.height
      try {
        if (canEnter()) {
          project(getPose(0))
          particles.initialize(stage, camera, [model.shell, model.fold])
          gate.particlesReady = true
          project(getPose(0, 0), 1.3)
          particles.update(0, gl.getPixelRatio())
        }
        const compilation = gl.compileAsync ? gl.compileAsync(scene, camera) : Promise.resolve(gl.compile(scene, camera))
        void compilation.then(() => {
          if (!canvas.isConnected) return
          gate.compiled = true
          invalidate()
        }).catch(() => { if (canvas.isConnected) unavailable() })
      } catch {
        unavailable()
      }
      return
    }
    if (!gate.compiled || !gate.frame) return
    if (!canEnter() || !gate.particlesReady) {
      finish()
      return
    }
    if (gate.skip || size.width !== gate.width || size.height !== gate.height) {
      finish()
      return
    }
    const now = performance.now()
    if (gate.start === null) {
      gate.start = now
      stage.setAttribute('data-gpu-visible', '')
      stage.setAttribute('data-entrance', 'converging')
    }
    const time = Math.min(1, (now - gate.start) / 1800)
    const advance = ease(0.29, 0.9, time)
    project(getPose(0, advance), (1 - ease(0, 0.66, time)) * 1.3)
    solid(ease(0.45, 0.9, time))
    particles.update(time, gl.getPixelRatio())
    stage.style.setProperty('--intro-alpha', String(ease(0.78, 0.985, time)))
    if (time === 1) finish()
    else invalidate()
  })

  return (
    <>
      <ambientLight intensity={0.95} color="#d9e1ea" />
      <directionalLight ref={key} castShadow position={[-4, 7, 4]} color="#fff6ee" intensity={1.55}
        shadow-mapSize={[1024, 1024]} shadow-camera-left={-10} shadow-camera-right={10}
        shadow-camera-top={8} shadow-camera-bottom={-8} shadow-bias={-0.0003} shadow-normalBias={0.035} shadow-radius={6}
      />
      <directionalLight position={[4, 3, -6]} color="#c4d4e3" intensity={1.23} />
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, -3.46, -8]}>
        <planeGeometry args={[38, 64]} />
        <shadowMaterial ref={shadow} transparent opacity={0} depthWrite={false} />
      </mesh>
      <mesh castShadow receiveShadow geometry={model.shell} frustumCulled={false} onAfterRender={() => {
        if (!state.current.compiled || state.current.frame) return
        state.current.frame = true
        invalidate()
      }}>
        <meshPhysicalMaterial ref={shellMaterial} transparent opacity={0} vertexColors metalness={0.78} roughness={0.34} clearcoat={0.13} envMapIntensity={1.12} side={THREE.DoubleSide} />
      </mesh>
      <mesh castShadow geometry={model.fold} frustumCulled={false}>
        <meshStandardMaterial ref={foldMaterial} transparent opacity={0} vertexColors metalness={0.56} roughness={0.44} side={THREE.DoubleSide} />
      </mesh>
      <primitive object={particles.object} />
    </>
  )
}

export default function Sculpture(props: SculptureProps) {
  return (
    <Canvas
      shadows="percentage"
      frameloop="demand"
      dpr={[1, 1.65]}
      camera={{ fov: 35, position: [0, 0.38, 10.1], far: 66 }}
      gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
    >
      <Scene {...props} />
    </Canvas>
  )
}
