import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, RoundedBox } from '@react-three/drei'
import { useEffect, useMemo, useRef } from 'react'
import type { RefObject } from 'react'
import * as THREE from 'three'
import type { Motion } from './motion'
import { terminalFrames } from './terminal'

export interface Telemetry {
  fps: number
  depth: number
  dpr: number
}

interface WorkstationProps {
  motion: Motion
  metrics: RefObject<Telemetry>
  unavailable: () => void
  ready?: () => void
}

function makeTexture(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('The terminal display could not be initialized')
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return { context, texture }
}

function drawScreen(context: CanvasRenderingContext2D, frame: number) {
  const { label, heading, lines } = terminalFrames[frame]
  const { width, height } = context.canvas
  context.fillStyle = '#071e25'
  context.fillRect(0, 0, width, height)
  for (let y = 0; y < height; y += 5) {
    context.fillStyle = '#64ccb008'
    context.fillRect(0, y, width, 1)
  }
  context.font = '600 28px monospace'
  context.fillStyle = '#7ce5be'
  context.fillText(label, 44, 61)
  context.strokeStyle = '#3f816e'
  context.strokeRect(44, 79, width - 88, 1)
  context.fillStyle = '#e4fff4'
  context.font = 'bold 47px monospace'
  context.fillText(heading, 44, 159)
  context.font = '32px monospace'
  lines.forEach((line, index) => {
    context.fillText(line, 44, 231 + index * 49)
  })
  context.fillStyle = '#7ce5be'
  context.fillRect(44, 228 + lines.length * 49, 17, 7)
}

function makeKeyboard() {
  const { context, texture } = makeTexture(768, 256)
  context.fillStyle = '#777e83'
  context.fillRect(0, 0, 768, 256)
  const rows = ['ESC 1 2 3 4 5 6 7 8 9 0', 'TAB Q W E R T Y U I O P', 'CAP A S D F G H J K L', 'SHIFT Z X C V B N M RET', 'CTRL ALT SPACE ALT CTRL']
  rows.forEach((row, rowIndex) => {
    let x = 16
    row.split(' ').forEach((label, index) => {
      const width = label === 'SPACE' ? 333 : label.length > 1 ? 81 : 53
      const y = 14 + rowIndex * 48
      context.fillStyle = index === 0 ? '#abb5b8' : '#e8e9df'
      context.beginPath()
      context.roundRect(x, y, width, 39, 5)
      context.fill()
      context.fillStyle = '#2b383b'
      context.font = 'bold 17px monospace'
      context.fillText(label === 'SPACE' ? '' : label, x + 9, y + 24)
      x += width + 8
    })
  })
  return texture
}

function makeBoard() {
  const { context, texture } = makeTexture(512, 224)
  context.fillStyle = '#244438'
  context.fillRect(0, 0, 512, 224)
  context.strokeStyle = '#b99759'
  context.lineWidth = 2
  for (let index = 0; index < 12; index++) {
    const y = 21 + index * 15
    context.beginPath()
    context.moveTo(16, y)
    context.lineTo(70 + index * 9, y)
    context.lineTo(102 + index * 9, y + (index < 6 ? 29 : -29))
    context.lineTo(492, y + (index < 6 ? 29 : -29))
    context.stroke()
  }
  return texture
}

function Model({ motion, metrics, unavailable }: WorkstationProps) {
  const workstation = useRef<THREE.Group>(null)
  const monitor = useRef<THREE.Group>(null)
  const board = useRef<THREE.Group>(null)
  const keyboard = useRef<THREE.Group>(null)
  const screen = useMemo(() => makeTexture(768, 432), [])
  const keys = useMemo(makeKeyboard, [])
  const traces = useMemo(makeBoard, [])
  const displayed = useRef(-1)
  const target = useMemo(() => new THREE.Vector3(), [])
  const sample = useRef({ time: 0, frames: 0 })

  useEffect(() => () => {
    screen.texture.dispose()
    keys.dispose()
    traces.dispose()
  }, [screen, keys, traces])

  useFrame(({ camera, gl, size }, delta) => {
    if (!workstation.current || !monitor.current || !board.current || !keyboard.current) return
    const value = motion.scene.current
    workstation.current.rotation.set(value.pitch, value.yaw, 0)
    workstation.current.position.y = value.lift
    monitor.current.position.y = 0.53 + value.open * 0.84 + value.assembly * 0.26
    board.current.position.set(0, -0.81 + value.open * 0.4, value.open * 0.89)
    board.current.rotation.x = value.open * 0.34
    keyboard.current.position.set(0, -1.04 - value.assembly * 0.19 - value.open * 0.22, 1.2 + value.assembly * 0.26)
    const aspect = size.width / Math.max(size.height, 1)
    camera.position.set(0, 0.12, value.depth * Math.max(1, 0.83 / aspect))
    camera.lookAt(target)

    if (displayed.current !== value.display) {
      drawScreen(screen.context, value.display)
      screen.texture.needsUpdate = true
      displayed.current = value.display
    }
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
        <color attach="background" args={['#424858']} />
        <Lightformer intensity={4} color="#edf5ff" position={[-4, 5, 3]} rotation={[0.7, -0.4, 0.15]} scale={[7, 3, 1]} />
        <Lightformer intensity={2.6} color="#e7edff" position={[4, 1, 0]} rotation={[0, Math.PI / 2, 0]} scale={[4, 2, 1]} />
        <Lightformer intensity={2} color="#a0b6de" position={[0, 1, -5]} scale={[6, 2, 1]} />
      </Environment>
      <ambientLight intensity={0.8} />
      <directionalLight position={[-3, 5, 4]} intensity={2} color="#f9f7e8" />
      <ContextEvents unavailable={unavailable} />
      <group ref={workstation}>
        <group ref={monitor}>
          <RoundedBox args={[3.3, 2.37, 1.64]} radius={0.19} smoothness={4} position={[0, 0, -0.23]}>
            <meshStandardMaterial color="#9c9e92" roughness={0.47} metalness={0.16} />
          </RoundedBox>
          <RoundedBox args={[3.37, 2.39, 0.3]} radius={0.14} smoothness={4} position={[0, 0, 0.68]}>
            <meshStandardMaterial color="#d2d0be" roughness={0.43} metalness={0.12} />
          </RoundedBox>
          <RoundedBox args={[2.94, 1.77, 0.1]} radius={0.09} smoothness={4} position={[0, 0.12, 0.825]}>
            <meshStandardMaterial color="#222c2d" roughness={0.52} />
          </RoundedBox>
          <mesh position={[0, 0.12, 0.878]}>
            <planeGeometry args={[2.73, 1.535]} />
            <meshBasicMaterial map={screen.texture} toneMapped={false} />
          </mesh>
          <mesh position={[1.32, -0.94, 0.834]}>
            <circleGeometry args={[0.033, 16]} />
            <meshBasicMaterial color="#9de0a4" toneMapped={false} />
          </mesh>
          <RoundedBox args={[0.32, 0.07, 0.025]} radius={0.012} position={[-1.25, -0.94, 0.836]}>
            <meshStandardMaterial color="#454c4c" roughness={0.5} />
          </RoundedBox>
          {Array.from({ length: 8 }, (_, index) => (
            <mesh key={index} position={[1.651, 0.69 - index * 0.147, -0.18]}>
              <boxGeometry args={[0.012, 0.027, 0.68]} />
              <meshStandardMaterial color="#5f6259" roughness={0.7} />
            </mesh>
          ))}
        </group>
        <group ref={board}>
          <RoundedBox args={[3.46, 0.31, 1.65]} radius={0.11} smoothness={4}>
            <meshStandardMaterial color="#646b68" metalness={0.32} roughness={0.47} />
          </RoundedBox>
          <mesh position={[0, 0.163, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[3.18, 1.39]} />
            <meshBasicMaterial map={traces} toneMapped={false} />
          </mesh>
          {[[-0.67, 0.12, 0.55], [0.18, -0.22, 0.34], [0.89, 0.08, 0.46]].map(([x, z, width]) => (
            <mesh key={x} position={[x, 0.19, z]}>
              <boxGeometry args={[width, 0.08, 0.33]} />
              <meshStandardMaterial color="#202925" roughness={0.65} />
            </mesh>
          ))}
          <mesh position={[0.8, 0, 0.828]}>
            <boxGeometry args={[0.56, 0.039, 0.016]} />
            <meshStandardMaterial color="#232f2d" />
          </mesh>
        </group>
        <group ref={keyboard} rotation={[0.065, 0, 0]}>
          <RoundedBox args={[3.18, 0.18, 1.03]} radius={0.068} smoothness={4}>
            <meshStandardMaterial color="#bdbfb1" metalness={0.12} roughness={0.56} />
          </RoundedBox>
          <mesh position={[0, 0.092, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[2.99, 0.81]} />
            <meshStandardMaterial map={keys} roughness={0.85} />
          </mesh>
        </group>
      </group>
    </>
  )
}

function ContextEvents({ unavailable }: Pick<WorkstationProps, 'unavailable'>) {
  const canvas = useThree((state) => state.gl.domElement)
  useEffect(() => {
    canvas.addEventListener('webglcontextlost', unavailable)
    return () => canvas.removeEventListener('webglcontextlost', unavailable)
  }, [canvas, unavailable])
  return null
}

export default function Workstation({ motion, metrics, unavailable, ready }: WorkstationProps) {
  return (
    <Canvas
      camera={{ fov: 36, position: [0, 0.12, 8.25], near: 0.1, far: 45 }}
      dpr={[1, 1.65]}
      gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
      onCreated={ready}
    >
      <Model motion={motion} metrics={metrics} unavailable={unavailable} />
    </Canvas>
  )
}
