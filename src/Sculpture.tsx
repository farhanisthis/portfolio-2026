import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { createStructure, stationPosition } from './finGeometry'
import { mix, stations } from './path'
import type { Motion } from './motion'

interface SculptureProps {
  motion: Motion
  ready: () => void
  unavailable: () => void
}

function Scene({ motion, ready, unavailable }: SculptureProps) {
  const model = useMemo(createStructure, [])
  const screenPoint = useMemo(() => new THREE.Vector3(), [])
  const canvas = useThree(({ gl }) => gl.domElement)
  const invalidate = useThree((state) => state.invalidate)

  useEffect(() => {
    motion.invalidate.current = invalidate
    canvas.addEventListener('webglcontextlost', unavailable)
    ready()
    invalidate()
    return () => {
      motion.invalidate.current = null
      canvas.removeEventListener('webglcontextlost', unavailable)
    }
  }, [canvas, invalidate, motion.invalidate, ready, unavailable])

  useEffect(() => () => {
    model.fins.dispose()
    model.rails.dispose()
  }, [model])

  useFrame(({ camera, size }) => {
    const pose = motion.pose.current
    model.update(pose)
    const fit = Math.max(1, 1.4 / (size.width / size.height))
    const inspection = Math.sin(Math.PI * pose.advance) * 0.56
    camera.position.set(
      mix(0.56, -0.06, pose.opening) + inspection,
      mix(0.55, 0.03, pose.opening) + 0.47 * pose.path,
      (mix(mix(10.1, 11.55, pose.opening), 13.55, pose.path) - inspection * 0.49) * fit,
    )
    camera.lookAt(mix(0, 0.23, pose.path), 0.07 - 0.18 * pose.path, -0.16)
    camera.updateMatrixWorld()

    const stage = motion.stage.current
    if (!stage) return
    screenPoint.set(0, pose.identityDeparture * 6.85, 0).project(camera)
    stage.style.setProperty('--identity-y', `${(0.5 - screenPoint.y / 2) * 100}%`)
    stations.forEach((u, index) => {
      stationPosition(u, pose, screenPoint).project(camera)
      stage.style.setProperty(`--station-${index}-x`, `${(0.5 + screenPoint.x / 2) * 100}%`)
      stage.style.setProperty(`--station-${index}-y`, `${(0.5 - screenPoint.y / 2) * 100}%`)
    })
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
      <directionalLight castShadow position={[-4, 7, 4]} color="#fff0dc" intensity={1.9}
        shadow-mapSize={[1024, 1024]} shadow-camera-left={-10} shadow-camera-right={10}
        shadow-camera-top={8} shadow-camera-bottom={-8} shadow-bias={-0.0003} shadow-radius={4}
      />
      <directionalLight position={[4, 3, -6]} color="#9ac7d7" intensity={2.05} />
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, -3.16, 0]}>
        <planeGeometry args={[38, 40]} />
        <shadowMaterial transparent opacity={0.21} depthWrite={false} />
      </mesh>
      <mesh castShadow receiveShadow geometry={model.fins} frustumCulled={false}>
        <meshPhysicalMaterial vertexColors metalness={0.78} roughness={0.32} clearcoat={0.28} envMapIntensity={1.12} side={THREE.DoubleSide} />
      </mesh>
      <mesh castShadow geometry={model.rails} frustumCulled={false}>
        <meshStandardMaterial color="#8caab4" metalness={0.82} roughness={0.27} side={THREE.DoubleSide} />
      </mesh>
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
