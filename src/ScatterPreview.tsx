import { useLayoutEffect, useRef } from 'react'
import { randomSequence, scatterPoint } from './scatter'

export default function ScatterPreview() {
  const preview = useRef<HTMLCanvasElement>(null)

  useLayoutEffect(() => {
    const canvas = preview.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context || location.hash || scrollY > 2) return

    function paint() {
      const { clientWidth: width, clientHeight: height } = canvas!
      if (!width || !height) return
      canvas!.width = width
      canvas!.height = height
      const next = randomSequence()
      const focalLength = height / (2 * Math.tan(35 * Math.PI / 360))
      const cameraZ = 11.4 + (Math.max(1, 1.4 / (width / height)) - 1) * 11.45
      for (let index = 0; index < 720; index++) {
        const { x, y, z, seed } = scatterPoint(next)
        if (seed < 0.61) continue
        const scale = focalLength / (cameraZ - z)
        context!.fillStyle = `rgb(199 220 220 / ${0.21 + seed * 0.30})`
        context!.beginPath()
        const px = width / 2 + (x - z * 0.048) * scale
        const py = height / 2 - (y - 0.07 - z * 0.041) * scale
        context!.arc(px, py, (0.70 + seed * 0.46) * Math.min(1.4, scale / 85), 0, Math.PI * 2)
        context!.fill()
      }
    }

    paint()
    const resize = new ResizeObserver(paint)
    resize.observe(canvas)
    return () => resize.disconnect()
  }, [])

  return <canvas ref={preview} className="scatter-preview" aria-hidden="true" />
}
