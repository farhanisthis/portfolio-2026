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
      for (let index = 0; index < 530; index++) {
        const { x, y, z, seed } = scatterPoint(next)
        if (seed < 0.68) continue
        const scale = focalLength / (cameraZ - z)
        context!.fillStyle = `rgb(175 193 198 / ${0.17 + seed * 0.24})`
        context!.beginPath()
        const px = width / 2 + (x - z * 0.048) * scale
        const py = height / 2 - (y - 0.07 - z * 0.041) * scale
        context!.arc(px, py, 0.67 + seed * 0.39, 0, Math.PI * 2)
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
