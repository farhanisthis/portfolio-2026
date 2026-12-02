import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { Suspense, useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { createStudy } from './studyGeometry'
import { lerp } from './studies'
import type { Study } from './studies'
import type { Motion } from './motion'

const finishes = {
  ribbon: { colors: ['#a7bbc8'], metal: 0.86, roughness: 0.245, rim: '#a9ceec' },
  strata: { colors: ['#d1a679', '#8c6246', '#c08e63', '#805b44', '#ae805a', '#75523c'], metal: 0.83, roughness: 0.31, rim: '#ffdac0' },
  origami: { colors: ['#ccd3ca', '#79a4a3'], metal: 0.45, roughness: 0.37, rim: '#c5e7e4' },
}

interface SculptureProps {
  study: Study
  motion: Motion
  ready: () => void
  unavailable: () => void
}

function Scene({ study, motion, ready, unavailable }: SculptureProps) {
  const model = useMemo(() => createStudy(study), [study])
  const finish = finishes[study]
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

  useEffect(() => () => model.geometries.forEach((geometry) => geometry.dispose()), [model])

  useFrame(({ camera, size }) => {
    const pose = motion.pose.current
    model.update(pose)
    const aspect = size.width / size.height
    const fit = Math.max(1, 1.34 / aspect)
    const drift = study === 'origami' ? -0.43 : study === 'strata' ? 0.58 : 0.38
    const approach = study === 'ribbon' ? 9.65 : 9.45
    camera.position.set(drift * (1 - pose.open) - 0.43 * pose.travel, lerp(0.46, 0.08, pose.open) + 0.34 * pose.travel, lerp(approach, 10.85, pose.open) * fit - pose.travel * 0.39)
    camera.lookAt(0, -0.09 - 0.26 * pose.travel, 0)
  })

  return (
    <>
      <Suspense fallback={null}>
        <Environment frames={1} resolution={128}>
          <color attach="background" args={['#383f47']} />
          <Lightformer color="#fff3e3" intensity={4.8} position={[-4, 4, 4]} rotation={[0.62, -0.45, 0.2]} scale={[8, 2.2, 1]} />
          <Lightformer color="#c5daee" intensity={3.4} position={[4.9, 1, 0]} rotation={[0, Math.PI / 2, 0.28]} scale={[4.6, 1.5, 1]} />
          <Lightformer color="#d9edea" intensity={2.5} position={[0, 1.6, -5]} scale={[6, 1, 1]} />
          <Lightformer color="#e3e4dd" intensity={1.2} position={[0, -5, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[9, 6, 1]} />
        </Environment>
      </Suspense>
      <ambientLight intensity={1.05} color="#bfcdda" />
      <directionalLight castShadow position={[-4, 7, 4]} color="#fff2e2" intensity={2.1}
        shadow-mapSize={[1024, 1024]} shadow-camera-left={-8} shadow-camera-right={8}
        shadow-camera-top={7} shadow-camera-bottom={-7} shadow-bias={-0.0003} shadow-radius={4}
      />
      <directionalLight position={[4, 3, -6]} color={finish.rim} intensity={2.4} />
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.95, 0]}>
        <planeGeometry args={[35, 40]} />
        <shadowMaterial transparent opacity={0.12} depthWrite={false} />
      </mesh>
      {model.geometries.map((geometry, index) => (
        <mesh castShadow receiveShadow key={geometry.uuid} geometry={geometry} frustumCulled={false}>
          <meshPhysicalMaterial
            color={finish.colors[index]}
            metalness={finish.metal}
            roughness={finish.roughness}
            clearcoat={0.32}
            clearcoatRoughness={0.33}
            envMapIntensity={1.1}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
    </>
  )
}

export default function Sculpture(props: SculptureProps) {
  return (
    <Canvas
      shadows="percentage"
      frameloop="demand"
      dpr={[1, 1.7]}
      camera={{ fov: 36, position: [0, 0.38, 9], far: 65 }}
      gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
    >
      <Scene {...props} />
    </Canvas>
  )
}
