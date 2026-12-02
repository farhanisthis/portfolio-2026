import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { useEffect, useMemo, useRef } from 'react'
import type { RefObject } from 'react'
import * as THREE from 'three'
import type { Motion } from './motion'

const layers = [-3, -2, -1, 0, 1, 2, 3]

function rectangle(path: THREE.Path, width: number, height: number, radius: number) {
  const x = width / 2
  const y = height / 2
  path.moveTo(-x + radius, -y)
  path.lineTo(x - radius, -y)
  path.quadraticCurveTo(x, -y, x, -y + radius)
  path.lineTo(x, y - radius)
  path.quadraticCurveTo(x, y, x - radius, y)
  path.lineTo(-x + radius, y)
  path.quadraticCurveTo(-x, y, -x, y - radius)
  path.lineTo(-x, -y + radius)
  path.quadraticCurveTo(-x, -y, -x + radius, -y)
  return path
}

function useSculpture() {
  return useMemo(() => {
    const outline = new THREE.Shape()
    rectangle(outline, 3.04, 2.36, 0.48)
    outline.holes.push(rectangle(new THREE.Path(), 2.18, 1.49, 0.31))
    const ring = new THREE.ExtrudeGeometry(outline, {
      depth: 0.105,
      steps: 1,
      bevelEnabled: true,
      bevelThickness: 0.057,
      bevelSize: 0.054,
      bevelSegments: 3,
      curveSegments: 14,
    })
    ring.rotateX(-Math.PI / 2)
    const face = new THREE.MeshStandardMaterial({ color: '#a9bbcd', metalness: 0.84, roughness: 0.27, envMapIntensity: 1.08 })
    const edge = new THREE.MeshStandardMaterial({ color: '#6b819a', metalness: 0.83, roughness: 0.23, envMapIntensity: 1.26 })
    return { ring, face, edge }
  }, [])
}

export interface Telemetry {
  fps: number
  depth: number
  dpr: number
}

function Model({ motion, metrics, unavailable }: SculptureProps) {
  const frame = useRef<THREE.Group>(null)
  const rings = useRef<(THREE.Mesh | null)[]>([])
  const core = useRef<THREE.Mesh>(null)
  const { ring, face, edge } = useSculpture()
  const target = useMemo(() => new THREE.Vector3(), [])
  const sample = useRef({ time: 0, frames: 0 })

  useEffect(() => () => {
    ring.dispose()
    face.dispose()
    edge.dispose()
  }, [ring, face, edge])

  useFrame(({ camera, gl, size }, delta) => {
    const sculpture = frame.current
    if (!sculpture) return
    const value = motion.scene.current
    sculpture.rotation.set(value.pitch, value.yaw, value.roll)
    sculpture.position.y = value.lift + 0.13
    const aspect = size.width / Math.max(size.height, 1)
    camera.position.set(0, 0.22, value.depth * Math.max(1, 0.79 / aspect))
    camera.lookAt(target)
    rings.current.forEach((mesh, index) => {
      if (!mesh) return
      const layer = layers[index]
      mesh.position.set(
        Math.sin(layer * 0.67) * (0.22 + Math.max(0, -value.spread) * 0.9),
        layer * (0.302 + Math.max(0, value.spread) * 0.42 + Math.max(0, -value.spread) * 0.12),
        Math.cos(layer * 0.61) * Math.max(0, -value.spread) * 0.92,
      )
      mesh.rotation.set(0, layer * (0.123 + value.turn), 0)
      mesh.scale.setScalar(1 - Math.abs(layer) * 0.037)
    })
    core.current?.rotation.set(0.32, value.yaw + value.turn, 0.27)

    if (import.meta.env.DEV) {
      sample.current.time += delta
      sample.current.frames++
      if (sample.current.time >= 0.45) {
        metrics.current = {
          fps: Math.round(sample.current.frames / sample.current.time),
          depth: camera.position.z,
          dpr: gl.getPixelRatio(),
        }
        sample.current = { time: 0, frames: 0 }
      }
    }
  })

  return (
    <>
      <Environment resolution={128} frames={1}>
        <color attach="background" args={['#333f55']} />
        <Lightformer color="#f9fbff" intensity={5} position={[-4, 5, 3]} rotation={[Math.PI / 4, -0.4, 0.15]} scale={[7, 3, 1]} />
        <Lightformer color="#d7e8ff" intensity={3.2} position={[4, 1, 0]} rotation={[0, Math.PI / 2, 0]} scale={[4, 1.5, 1]} />
        <Lightformer color="#6b8bb8" intensity={2.5} position={[0, 1, -5]} scale={[6, 2, 1]} />
        <Lightformer color="#fcf5e9" intensity={1.5} position={[0, -5, 2]} rotation={[-Math.PI / 2, 0, 0]} scale={5} />
      </Environment>
      <ambientLight intensity={0.55} />
      <directionalLight position={[-3, 5, 4]} intensity={2.15} color="#f3f8ff" />
      <ContextEvents unavailable={unavailable} />
      <group ref={frame}>
        {layers.map((layer, index) => (
          <mesh key={layer} ref={(mesh) => { rings.current[index] = mesh }} geometry={ring} material={[face, edge]} />
        ))}
        <mesh ref={core}>
          <icosahedronGeometry args={[0.66, 1]} />
          <meshPhysicalMaterial color="#7f9bc3" metalness={0.87} roughness={0.17} clearcoat={0.8} flatShading />
        </mesh>
      </group>
    </>
  )
}

function ContextEvents({ unavailable }: Pick<SculptureProps, 'unavailable'>) {
  const canvas = useThree((state) => state.gl.domElement)
  useEffect(() => {
    canvas.addEventListener('webglcontextlost', unavailable)
    return () => canvas.removeEventListener('webglcontextlost', unavailable)
  }, [canvas, unavailable])
  return null
}

interface SculptureProps {
  motion: Motion
  metrics: RefObject<Telemetry>
  unavailable: () => void
  ready?: () => void
}

export default function Sculpture({ motion, metrics, unavailable, ready }: SculptureProps) {
  return (
    <Canvas
      camera={{ fov: 36, position: [0, 0.22, 8.9], near: 0.1, far: 45 }}
      dpr={[1, 1.65]}
      gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
      onCreated={ready}
    >
      <Model motion={motion} metrics={metrics} unavailable={unavailable} />
    </Canvas>
  )
}
