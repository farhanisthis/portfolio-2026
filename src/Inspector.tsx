import { useEffect, useState } from 'react'
import type { Motion } from './motion'

export default function Inspector({ motion, mode }: { motion: Motion; mode: string }) {
  const [open, setOpen] = useState(false)
  const [pose, setPose] = useState(motion.pose.current)
  useEffect(() => {
    if (!open) return
    const sample = () => setPose(motion.pose.current)
    sample()
    const interval = window.setInterval(sample, 150)
    return () => window.clearInterval(interval)
  }, [motion.pose, open])

  return (
    <details className="inspector" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>Motion inspector</summary>
      <dl>
        <dt>Renderer</dt><dd>{mode}</dd>
        <dt>Scene</dt><dd>{pose.phase}</dd>
        <dt>Scroll</dt><dd>{Math.round(pose.progress * 100)}%</dd>
        <dt>Opening</dt><dd>{Math.round(pose.opening * 100)}%</dd>
        <dt>Path alignment</dt><dd>{Math.round(pose.moveToPath * 100)}%</dd>
      </dl>
    </details>
  )
}
