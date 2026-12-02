import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { createStructure, stationPosition } from './finGeometry'
import { createEntranceParticles } from './entranceParticles'
import { ease, getPose, introductionStop, mix, stations } from './path'
import type { Pose } from './path'
import type { Motion } from './motion'

interface SculptureProps {
  motion: Motion
  ready: () => void
  unavailable: () => void
}

function Scene({ motion, ready, unavailable }: SculptureProps) {
  const model = useMemo(createStructure, [])
  const particles = useMemo(createEntranceParticles, [])
  const screenPoint = useMemo(() => new THREE.Vector3(), [])
  const fins = useRef<THREE.MeshPhysicalMaterial>(null)
  const rails = useRef<THREE.MeshStandardMaterial>(null)
  const shadow = useRef<THREE.ShadowMaterial>(null)
  const key = useRef<THREE.DirectionalLight>(null)
  const state = useRef({
    fonts: false, compiling: false, compiled: false, frame: false, finished: false, particlesReady: false,
    start: null as number | null, skip: false, width: 0, height: 0, lastPose: -1,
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
    model.fins.dispose()
    model.rails.dispose()
    particles.dispose()
  }, [model, particles])

  useFrame(({ camera, size, scene, gl }) => {
    const stage = motion.stage.current
    const track = motion.track.current
    if (!stage || !track || !fins.current || !rails.current || !shadow.current || !key.current) return
    const gate = state.current
    const canEnter = () => !location.hash && window.scrollY <= 2

    function project(pose: Pose, retreat = 0) {
      if (gate.lastPose !== pose.progress) {
        model.update(pose)
        gate.lastPose = pose.progress
      }
      const fit = Math.max(1, 1.4 / (size.width / size.height))
      const inspection = Math.sin(Math.PI * pose.advance) * 0.84
      camera.position.set(
        mix(0.56, -0.06, pose.opening) + inspection,
        mix(0.55, 0.03, pose.opening) + 0.58 * pose.path,
        (mix(mix(10.1, 11.55, pose.opening), 13.55, pose.path) - inspection * 0.82) * fit + retreat,
      )
      camera.lookAt(mix(0, 0.23, pose.path), 0.07 - 0.18 * pose.path, -0.16)
      camera.updateMatrixWorld()
      screenPoint.set(0, pose.identityDeparture * 6.85, 0).project(camera)
      stage!.style.setProperty('--identity-y', `${(0.5 - screenPoint.y / 2) * 100}%`)
      stage!.style.setProperty('--atmosphere', String(pose.path))
      fins.current!.roughness = mix(0.34, 0.47, pose.path)
      key.current!.color.setRGB(1, mix(0.88, 0.95, pose.path), mix(0.74, 0.88, pose.path))
      stations.forEach((u, index) => {
        stationPosition(u, pose, screenPoint).project(camera)
        stage!.style.setProperty(`--station-${index}-x`, `${(0.5 + screenPoint.x / 2) * 100}%`)
        stage!.style.setProperty(`--station-${index}-y`, `${(0.5 - screenPoint.y / 2) * 100}%`)
      })
    }

    function solid(opacity: number) {
      fins.current!.opacity = opacity
      rails.current!.opacity = opacity
      shadow.current!.opacity = opacity * 0.21
    }

    function finish(jump: boolean) {
      gate.finished = true
      if (jump) window.scrollTo(0, introductionStop * (track!.clientHeight - stage!.clientHeight))
      motion.synchronize.current?.()
      project(motion.pose.current)
      solid(1)
      particles.object.visible = false
      stage!.setAttribute('data-gpu-visible', '')
      stage!.removeAttribute('data-entrance')
      stage!.style.removeProperty('--intro-alpha')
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
          project(getPose(introductionStop))
          particles.initialize(stage, camera, [model.fins, model.rails])
          gate.particlesReady = true
          project(getPose(0), 1.3)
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
      finish(false)
      return
    }
    if (gate.skip || size.width !== gate.width || size.height !== gate.height) {
      finish(true)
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
    project(getPose(introductionStop * advance), (1 - ease(0, 0.66, time)) * 1.3)
    solid(ease(0.45, 0.9, time))
    particles.update(time, gl.getPixelRatio())
    stage.style.setProperty('--intro-alpha', String(ease(0.78, 0.985, time)))
    if (time === 1) finish(true)
    else invalidate()
  })

  return (
    <>
      <Environment frames={1} resolution={128}>
        <color attach="background" args={['#374148']} />
        <Lightformer color="#fff1d9" intensity={4.6} position={[-4, 4, 4]} rotation={[0.6, -0.45, 0.2]} scale={[8, 2, 1]} />
        <Lightformer color="#9ac7dc" intensity={3.1} position={[4.9, 1, 0]} rotation={[0, Math.PI / 2, 0.28]} scale={[4.5, 1.4, 1]} />
        <Lightformer color="#e0f3ec" intensity={2.7} position={[0, 1.6, -5]} scale={[5.6, 1.2, 1]} />
        <Lightformer color="#dedfd6" intensity={1.2} position={[0, -5, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[8, 5, 1]} />
      </Environment>
      <ambientLight intensity={0.95} color="#b9cad2" />
      <directionalLight ref={key} castShadow position={[-4, 7, 4]} color="#fff0dc" intensity={1.9}
        shadow-mapSize={[1024, 1024]} shadow-camera-left={-10} shadow-camera-right={10}
        shadow-camera-top={8} shadow-camera-bottom={-8} shadow-bias={-0.0003} shadow-radius={4}
      />
      <directionalLight position={[4, 3, -6]} color="#9ac7d7" intensity={2.05} />
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, -3.16, 0]}>
        <planeGeometry args={[38, 40]} />
        <shadowMaterial ref={shadow} transparent opacity={0} depthWrite={false} />
      </mesh>
      <mesh castShadow receiveShadow geometry={model.fins} frustumCulled={false} onAfterRender={() => {
        if (!state.current.compiled || state.current.frame) return
        state.current.frame = true
        invalidate()
      }}>
        <meshPhysicalMaterial ref={fins} transparent opacity={0} vertexColors metalness={0.78} roughness={0.34} clearcoat={0.28} envMapIntensity={1.12} side={THREE.DoubleSide} />
      </mesh>
      <mesh castShadow geometry={model.rails} frustumCulled={false}>
        <meshStandardMaterial ref={rails} transparent opacity={0} color="#8caab4" metalness={0.82} roughness={0.27} side={THREE.DoubleSide} />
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
