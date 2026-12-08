type GlyphBounds = { left: number; top: number; width: number; height: number }

export function tittleBounds(image: ImageData, density: number, fontSize: number): GlyphBounds {
  const { width, height, data } = image
  const seen = new Uint8Array(width * height)
  const minimumX = Math.max(0, Math.floor(width - fontSize * density * .52))
  // The final i is the rightmost letter. Its tittle is an isolated component in the upper glyph band.
  for (let x = width - 1; x >= minimumX; x--) {
    for (let y = 0; y < height * .42; y++) {
      const seed = y * width + x
      if (seen[seed] || data[seed * 4 + 3] < 116) continue
      const pending = [seed]
      seen[seed] = 1
      let left = x, right = x, top = y, bottom = y
      for (let i = 0; i < pending.length; i++) {
        const pixel = pending[i]
        const px = pixel % width
        const py = Math.floor(pixel / width)
        left = Math.min(left, px)
        right = Math.max(right, px)
        top = Math.min(top, py)
        bottom = Math.max(bottom, py)
        for (const [nx, ny] of [[px - 1, py], [px + 1, py], [px, py - 1], [px, py + 1]]) {
          if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue
          const next = ny * width + nx
          if (seen[next] || data[next * 4 + 3] < 116) continue
          seen[next] = 1
          pending.push(next)
        }
      }
      const box = { left: left / density, top: top / density, width: (right - left + 1) / density, height: (bottom - top + 1) / density }
      if (box.height <= fontSize * .20 && box.height >= fontSize * .055 &&
          box.width >= box.height * .64 && box.width <= box.height * 1.65 && top < height * .29) return box
    }
  }
  // Use the rightmost ink metrics if a renderer's antialiasing obscures the component boundary.
  const side = fontSize * .095
  return { left: width / density - side - 4, top: 4, width: side, height: side }
}

export function glyphCutout(name: DOMRect, tittle: GlyphBounds) {
  const l = tittle.left - name.left - 1
  const t = tittle.top - name.top - 1
  const r = l + tittle.width + 2
  const b = t + tittle.height + 2
  return 'path(evenodd, "M-32 -32 H' + (name.width + 32) + ' V' + (name.height + 32) +
    ' H-32 Z M' + l + ' ' + t + ' H' + r + ' V' + b + ' H' + l + ' Z")'
}
