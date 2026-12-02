import { useEffect, useState } from 'react'
import type { RefObject } from 'react'
import type { Motion } from './motion'
import type { Telemetry } from './Workstation'

const labels = ['Boot', 'Learning path', 'Inside the computer']

export default function Inspector({ motion, metrics, mode }: { motion: Motion; metrics: RefObject<Telemetry>; mode: string }) {
  const [open, setOpen] = useState(false)
  const [readout, setReadout] = useState({ scene: 'Boot', progress: 0, yaw: 0, fps: 0, depth: 0, dpr: 0 })
  useEffect(() => {
    if (!open) return
    const update = () => setReadout({
      scene: labels[motion.scene.current.phase],
      progress: Math.round(motion.progress.current * 100),
      yaw: motion.scene.current.yaw,
      ...metrics.current,
    })
    update()
    const interval = window.setInterval(update, 250)
    return () => window.clearInterval(interval)
  }, [open, motion.scene, motion.progress, metrics])

  return (
    <details className="inspector" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>Motion inspector</summary>
      <dl>
        <dt>Renderer</dt><dd>{mode}</dd>
        {mode === 'WebGL' && (
          <>
            <dt>Scene</dt><dd>{readout.scene}</dd>
            <dt>Scroll</dt><dd>{readout.progress}%</dd>
            <dt>Camera Z</dt><dd>{readout.depth.toFixed(2)}</dd>
            <dt>Workstation yaw</dt><dd>{readout.yaw.toFixed(2)}</dd>
            <dt>FPS</dt><dd>{readout.fps || 'Sampling'}</dd>
            <dt>Pixel ratio</dt><dd>{readout.dpr.toFixed(2)}×</dd>
          </>
        )}
      </dl>
    </details>
  )
}
