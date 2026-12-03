// @refresh reset
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { Vector2, Vector3 } from 'three'
import { createEntranceParticles } from './entranceParticles'
import type { Motion } from './motion'
import { ease, mix } from './path'
import { storyShape } from './storyTiming'
import { createWater } from './water/current'

const entranceDuration = 4800

interface SceneProps {
  motion: Motion
  ready: () => void
  unavailable: () => void
}

function Scene({ motion, ready, unavailable }: SceneProps) {
  const water = useMemo(createWater, [])
  const particles = useMemo(createEntranceParticles, [])
  const pixelSize = useMemo(() => new Vector2(), [])
  const point = useMemo(() => new Vector3(), [])
  const gate = useRef({
    alive: false, fonts: false, compiling: false, compiled: false, frame: false, done: false,
    sampled: false, skip: false, start: null as number | null,
    beat: -1, width: 0, height: 0,
  }).current
  const { gl, invalidate } = useThree()
  const { stage, pose, synchronize, skipEntrance, invalidate: requestFrame } = motion

  useEffect(() => {
    gate.alive = true
    const canvas = gl.domElement
    const stageNode = stage.current
    requestFrame.current = invalidate
    skipEntrance.current = () => {
      gate.skip = true
      invalidate()
      return true
    }
    function contextLost(event: Event) {
      event.preventDefault()
      unavailable()
    }
    canvas.addEventListener('webglcontextlost', contextLost)
    void Promise.all([
      document.fonts.load('800 100px "Manrope Variable"'),
      document.fonts.load('550 12px "JetBrains Mono Variable"'),
    ]).then(() => document.fonts.ready).then(() => {
      if (!gate.alive) return
      gate.fonts = true
      invalidate()
    }).catch(() => { if (gate.alive) unavailable() })
    invalidate()
    return () => {
      gate.alive = false
      requestFrame.current = null
      skipEntrance.current = null
      stageNode?.removeAttribute('data-entrance')
      stageNode?.removeAttribute('data-gpu-visible')
      canvas.removeEventListener('webglcontextlost', contextLost)
    }
  }, [gate, gl, invalidate, stage, skipEntrance, requestFrame, unavailable])

  useEffect(() => () => {
    water.dispose()
    particles.dispose()
  }, [water, particles])

  useFrame(({ camera, size, scene }) => {
    const surface = stage.current
    if (!surface) return
    const canEnter = () => !location.hash && window.scrollY <= 2
    const resized = size.width !== gate.width || size.height !== gate.height

    function draw(node: HTMLDivElement, beat: number, t = 1) {
      const cameraZ = mix(11.65, 11.4, ease(.13, .88, t)) + .55 * storyShape(beat).closing
      camera.position.z = cameraZ
      camera.updateMatrixWorld()
      gl.getDrawingBufferSize(pixelSize)
      water.optics.resize(pixelSize)
      const ivory = Math.max(
        ease(1.1, 1.79, beat) * (1 - ease(5.82, 6.52, beat)),
        ease(11.58, 12.17, beat) * (1 - ease(13.36, 14.02, beat)),
      )
      water.optics.theme(ivory)
      water.update(beat, size.width, size.height, cameraZ, t)
      node.style.setProperty('--identity-distance', String(1 - ease(.91, 1.4, beat)))
      gate.beat = beat
      gate.width = size.width
      gate.height = size.height

      if (beat >= 11.95 && beat <= 13.76) {
        const { modules, closing } = storyShape(beat)
        const icons = Array.from(node.querySelectorAll<HTMLElement>('[data-skill-token]'),
          token => ({ token, box: token.parentElement!.getBoundingClientRect() }))
        const bounds = node.getBoundingClientRect()
        icons.forEach(({ token, box }, index) => {
          const delay = index / icons.length * .27
          const travel = ease(.20 + delay, .80 + delay * .42, modules)
          const settled = ease(.52 + delay, .86 + delay * .45, modules)
          const stop = token.dataset.skillToken === '0' ? .22 : token.dataset.skillToken === '1' ? .84 : .57
          water.screenAt(mix(.04, stop, travel), point)
          const x = bounds.left + point.x * size.width - box.left - 9
          const y = bounds.top + point.y * size.height - box.top - box.height / 2
          token.style.setProperty('--token-x', `${mix(x, 0, settled)}px`)
          token.style.setProperty('--token-y', `${mix(y, 0, settled)}px`)
          token.style.setProperty('--token-label', String(settled))
          token.style.setProperty('--token-visibility', String(ease(.20 + delay, .28 + delay, modules) * (1 - ease(.11, .46, closing))))
        })
      }
    }

    function finish(node: HTMLDivElement) {
      gate.done = true
      synchronize.current?.()
      draw(node, pose.current.beat)
      water.optics.formation.value = 1
      particles.object.visible = false
      node.setAttribute('data-gpu-visible', '')
      node.removeAttribute('data-entrance')
      node.style.setProperty('--intro-alpha', canEnter() ? '1' : '0')
      ready()
    }

    if (gate.done) {
      if (resized || gate.beat !== pose.current.beat) draw(surface, pose.current.beat)
      return
    }
    if (!gate.compiling) {
      if (!gate.fonts) return
      gate.compiling = true
      try {
        // Sample text and water in their exact resting state before moving the camera.
        draw(surface, canEnter() ? 0 : pose.current.beat)
        if (canEnter() && !gate.skip) {
          particles.initialize(surface, camera, [water.primary.geometry, water.satellite.geometry])
          particles.update(0, gl.getPixelRatio())
          gate.sampled = true
        }
        water.optics.formation.value = 0
        const compile = gl.compileAsync ? gl.compileAsync(scene, camera) : Promise.resolve(gl.compile(scene, camera))
        void compile.then(() => {
          if (!gate.alive) return
          gate.compiled = true
          invalidate()
        }).catch(() => { if (gate.alive) unavailable() })
      } catch {
        unavailable()
      }
      return
    }
    if (!gate.compiled || !gate.frame) return
    if (!canEnter() || gate.skip || !gate.sampled || resized) {
      finish(surface)
      return
    }
    const now = performance.now()
    if (gate.start === null) {
      gate.start = now
      surface.setAttribute('data-gpu-visible', '')
      surface.setAttribute('data-entrance', 'converging')
    }
    const time = Math.min(1, (now - gate.start) / entranceDuration)
    draw(surface, 0, time)
    water.optics.formation.value = ease(.65, .99, time)
    particles.update(time, gl.getPixelRatio())
    surface.style.setProperty('--intro-alpha', String(ease(.79, .985, time)))
    if (time === 1) finish(surface)
    else invalidate()
  })

  return <group dispose={null}>
    <primitive object={water.backdrop} onAfterRender={() => {
      if (!gate.compiled || gate.frame) return
      gate.frame = true
      invalidate()
    }} />
    <primitive object={water.primary.mesh} />
    <primitive object={water.satellite.mesh} />
    <primitive object={water.tributary.mesh} />
    <primitive object={water.drops} />
    <primitive object={particles.object} />
  </group>
}

export default function WaterScene(props: SceneProps) {
  return <Canvas frameloop="demand" dpr={[1, 1.5]} camera={{ fov: 35, position: [0, 0, 11.4], far: 60 }}
    gl={{ alpha: false, antialias: true, powerPreference: 'default' }}>
    <Scene {...props} />
  </Canvas>
}
