// @refresh reset
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { createStructure, surfacePosition, stationPosition } from './ribbonGeometry'
import { createEntranceParticles } from './entranceParticles'
import { ease, getPose, journeyDepth, mix, stations } from './path'
import type { Pose } from './path'
import type { Motion } from './motion'
import { branchCenters, laterStations, storyShape } from './storyGeometry'

interface SculptureProps {
  motion: Motion
  ready: () => void
  unavailable: () => void
}

function Scene({ motion, ready, unavailable }: SculptureProps) {
  const model = useMemo(createStructure, [])
  const particles = useMemo(createEntranceParticles, [])
  const screenPoint = useMemo(() => new THREE.Vector3(), [])
  const shellMaterial = useRef<THREE.MeshPhysicalMaterial>(null)
  const foldMaterial = useRef<THREE.MeshStandardMaterial>(null)
  const shadow = useRef<THREE.ShadowMaterial>(null)
  const key = useRef<THREE.DirectionalLight>(null)
  const state = useRef({
    fonts: false, compiling: false, compiled: false, frame: false, finished: false, particlesReady: false,
    start: null as number | null, skip: false, width: 0, height: 0, lastPose: -1, lastOpening: -1,
  })
  const canvas = useThree(({ gl }) => gl.domElement)
  const invalidate = useThree((state) => state.invalidate)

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
      if (gate.lastPose !== pose.master || gate.lastOpening !== pose.opening) {
        model.update(pose)
        gate.lastPose = pose.master
        gate.lastOpening = pose.opening
      }
      const aspect = size.width / size.height
      const fit = Math.max(1, mix(1.4, 1.64, pose.arrival) / aspect)
      const sidestep = Math.sin(Math.PI * pose.travel) * 0.87
      const fitWindow = 1 - ease(0.13, 0.37, pose.progress) + ease(0.51, 0.66, pose.progress)
      const approachZ = mix(mix(10.1, 11.55, pose.opening), journeyDepth + 11.55, pose.travel)
      const passageClearance = Math.sin(Math.PI * pose.travel) ** 2 * 0.65
      const { beat } = pose
      const { recent, knot, separate, gallery, focus, modules, closing } = storyShape(beat)
      const workshop = gallery * (1 - modules)
      const studio = ease(5.9, 6.8, beat) * (1 - ease(11.78, 12.67, beat)) + ease(13.43, 14.4, beat)
      const cameraZ = approachZ + (fit - 1) * 11.45 * fitWindow + pose.arrival * 1.75 + passageClearance + retreat
        + recent * 1.26 - knot * (1 - separate) * 2.3 + workshop * 1.00 + modules * 1.22
      camera.position.set(
        mix(0.56, -0.06, pose.opening) + sidestep + 0.16 * pose.arrival + .72 * recent * (1 - gallery)
          - 1.15 * knot * (1 - separate) + Math.sin(focus * .78) * workshop * .32,
        mix(0.55, 0.03, pose.opening) + 0.22 * pose.passage + 0.57 * pose.arrival
          + .36 * recent - .51 * workshop + .56 * modules - .78 * closing,
        cameraZ,
      )
      const compactNetwork = Math.max(0, 1.42 - aspect) * 6.1 * modules * (1 - closing)
      camera.lookAt(sidestep * 0.27 + 0.2 * pose.arrival + .25 * workshop - .2 * closing,
        0.07 - 0.26 * pose.arrival + .18 * workshop - .30 * modules + .4 * closing + compactNetwork, cameraZ - 11.71)
      camera.updateMatrixWorld()
      const identityOpacity = ease(5.7, 10.7, approachZ)
      if (identityOpacity > 0) {
        screenPoint.set(0, 0, 0).project(camera)
        stage!.style.setProperty('--identity-y', `${(0.5 - screenPoint.y / 2) * 100}%`)
      }
      stage!.style.setProperty('--identity-distance', String(identityOpacity))
      stage!.style.setProperty('--atmosphere', String(pose.atmosphere * (1 - studio)))
      shellMaterial.current!.roughness = mix(mix(0.41, 0.73, pose.atmosphere), .44, studio)
      shellMaterial.current!.metalness = mix(mix(0.63, 0.09, pose.atmosphere), .52, studio)
      shellMaterial.current!.clearcoat = mix(0.13, 0.01, pose.atmosphere)
      foldMaterial.current!.roughness = mix(0.44, 0.66, pose.atmosphere)
      foldMaterial.current!.metalness = mix(0.56, 0.18, pose.atmosphere)
      key.current!.color.setRGB(1, mix(0.95, 0.99, pose.atmosphere), mix(0.88, 0.95, pose.atmosphere))
      key.current!.target.position.z = journeyDepth * pose.arrival
      key.current!.position.z = 4 + journeyDepth * pose.arrival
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
        laterStations.forEach((x, index) => anchor(`station-${index + 3}`, x, -.07, journeyDepth + .35))
      }
      if (beat >= 4.48 && beat < 6.36) {
        branchCenters.forEach((x, index) => anchor(`part-${index}`, x, .15, journeyDepth + .62))
      }
      if (beat >= 6.36 && beat < 11.95) {
        anchor('display', 3.46, -.11, journeyDepth + 1.61)
      }
      if (beat >= 11.95 && beat < 13.76) {
        branchCenters.forEach((x, index) => anchor(`module-${index}`, x, .62, journeyDepth + .65))
      }
    }

    function solid(opacity: number) {
      shellMaterial.current!.opacity = opacity
      foldMaterial.current!.opacity = opacity
      shadow.current!.opacity = opacity * 0.085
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
      <Environment frames={1} resolution={128}>
        <color attach="background" args={['#374148']} />
        <Lightformer color="#fff7ef" intensity={4.6} position={[-4, 4, 4]} rotation={[0.6, -0.45, 0.2]} scale={[8, 3.5, 1]} />
        <Lightformer color="#cadbe7" intensity={3.1} position={[4.9, 1, 0]} rotation={[0, Math.PI / 2, 0.28]} scale={[5, 2.8, 1]} />
        <Lightformer color="#e5e9ee" intensity={2.7} position={[0, 1.6, -5]} scale={[5.6, 2.6, 1]} />
        <Lightformer color="#dedfd6" intensity={1.2} position={[0, -5, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[8, 5, 1]} />
      </Environment>
      <ambientLight intensity={0.95} color="#d9e1ea" />
      <directionalLight ref={key} castShadow position={[-4, 7, 4]} color="#fff6ee" intensity={1.55}
        shadow-mapSize={[1024, 1024]} shadow-camera-left={-10} shadow-camera-right={10}
        shadow-camera-top={8} shadow-camera-bottom={-8} shadow-bias={-0.0003} shadow-normalBias={0.035} shadow-radius={6}
      />
      <directionalLight position={[4, 3, -6]} color="#c4d4e3" intensity={1.23} />
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, -3.16, 0]}>
        <planeGeometry args={[38, 40]} />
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
