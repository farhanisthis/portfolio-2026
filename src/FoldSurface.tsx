import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { foldPanel } from './folds'
import type { Motion } from './motion'

const columns = [0, 0.28, 0.62, 1]
const rows = [0, 0.39, 0.72, 1]
const facets = ['#182836', '#394d60', '#6d879b', '#263b4e', '#456078', '#829aad']
const triangle = [[0, 0], [1, 0], [0, 1], [1, 0], [1, 1], [0, 1]]

function makePanel(index: number) {
  const face = new THREE.BufferGeometry()
  const positions = new Float32Array(3 * 3 * 6 * 3)
  const colors = new Float32Array(positions.length)
  let offset = 0
  for (let row = 0; row < 3; row++) {
    for (let column = 0; column < 3; column++) {
      triangle.forEach((_, vertex) => {
        const tint = new THREE.Color(facets[(row * 2 + column + (vertex >= 3 ? 1 : 0) + index) % facets.length])
        colors.set(tint.toArray(), offset)
        offset += 3
      })
    }
  }
  face.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  face.setAttribute('color', new THREE.BufferAttribute(colors, 3))

  const edge = new THREE.BufferGeometry()
  edge.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12 * 2 * 3), 3))
  return { face, edge }
}

interface FoldSurfaceProps {
  motion: Motion
  ready: () => void
  unavailable: () => void
}

function Panels({ motion, ready, unavailable }: FoldSurfaceProps) {
  const panels = useMemo(() => Array.from({ length: 6 }, (_, index) => makePanel(index)), [])
  const canvas = useThree((state) => state.gl.domElement)
  const invalidate = useThree((state) => state.invalidate)

  useEffect(() => {
    motion.invalidate.current = invalidate
    canvas.addEventListener('webglcontextlost', unavailable)
    ready()
    invalidate()
    return () => {
      motion.invalidate.current = null
      canvas.removeEventListener('webglcontextlost', unavailable)
      panels.forEach(({ face, edge }) => {
        face.dispose()
        edge.dispose()
      })
    }
  }, [canvas, invalidate, motion.invalidate, panels, ready, unavailable])

  useFrame(({ size }) => {
    const state = motion.pose.current
    panels.forEach(({ face, edge }, index) => {
      const { corners, depth } = foldPanel(state, index)
      const positions = face.getAttribute('position')
      const edges = edge.getAttribute('position')
      const zScale = Math.min(size.width, size.height)

      function writePoint(attribute: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, offset: number, column: number, row: number, raise = 0) {
        const u = columns[column]
        const v = rows[row]
        const ridge = column === 1 || column === 2 ? Math.sin((column + row + index) * 2.1) * Math.sin(v * Math.PI) : 0
        const x = (1 - v) * ((1 - u) * corners[0] + u * corners[2]) + v * ((1 - u) * corners[4] + u * corners[6])
        const y = (1 - v) * ((1 - u) * corners[1] + u * corners[3]) + v * ((1 - u) * corners[5] + u * corners[7])
        attribute.setXYZ(offset, (x - 0.5) * size.width, (0.5 - y) * size.height, zScale * depth * ridge + raise)
      }

      let vertex = 0
      for (let row = 0; row < 3; row++) {
        for (let column = 0; column < 3; column++) {
          triangle.forEach(([x, y]) => writePoint(positions, vertex++, column + x, row + y))
        }
      }

      let line = 0
      for (let column = 0; column < 3; column++) {
        writePoint(edges, line++, column, 3, 0.8)
        writePoint(edges, line++, column + 1, 3, 0.8)
        writePoint(edges, line++, column, 0, 0.8)
        writePoint(edges, line++, column + 1, 0, 0.8)
      }
      for (let row = 0; row < 3; row++) {
        writePoint(edges, line++, 1, row, 0.8)
        writePoint(edges, line++, 1, row + 1, 0.8)
        writePoint(edges, line++, 2, row, 0.8)
        writePoint(edges, line++, 2, row + 1, 0.8)
      }
      positions.needsUpdate = true
      edges.needsUpdate = true
      face.computeVertexNormals()
    })
  })

  return (
    <>
      <ambientLight intensity={1.3} color="#d7ebff" />
      <directionalLight position={[-120, 230, 280]} intensity={2.3} color="#eef5ff" />
      {panels.map(({ face, edge }) => (
        <group key={face.uuid}>
          <mesh geometry={face} frustumCulled={false}>
            <meshStandardMaterial side={THREE.DoubleSide} vertexColors flatShading roughness={0.59} metalness={0.24} />
          </mesh>
          <lineSegments geometry={edge} frustumCulled={false}>
            <lineBasicMaterial color="#91b4d1" transparent opacity={0.56} />
          </lineSegments>
        </group>
      ))}
    </>
  )
}

export default function FoldSurface(props: FoldSurfaceProps) {
  return (
    <Canvas
      orthographic
      camera={{ position: [0, 0, 500], near: 1, far: 1400 }}
      frameloop="demand"
      dpr={[1, 1.65]}
      gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
    >
      <Panels {...props} />
    </Canvas>
  )
}
