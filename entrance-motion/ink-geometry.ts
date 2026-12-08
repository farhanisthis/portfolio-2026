import type { Point } from './physics'

export type GlyphColumn = { upper: Point; lower: Point; u: number; radius: number }
export type GlyphSample = { glyph: string; u: number; outline: Point[]; ink: Point[] }

export function sampleGlyphInk(image: ImageData, anchors: { glyph: string; u: number }[]) {
  const { width, height, data } = image
  const visited = new Uint8Array(width * height)
  const glyphs: GlyphSample[] = anchors.filter(a => a.glyph !== ' ').map(a => ({ ...a, outline: [], ink: [] }))
  const solid = (i: number) => data[i * 4 + 3] >= 154
  for (let seed = 0; seed < visited.length; seed++) {
    if (visited[seed] || !solid(seed)) continue
    const component = [seed]
    let sum = 0
    visited[seed] = 1
    for (let i = 0; i < component.length; i++) {
      const index = component[i], x = index % width, y = Math.floor(index / width)
      sum += x
      const neighbours = [x > 0 ? index - 1 : -1, x + 1 < width ? index + 1 : -1,
        y > 0 ? index - width : -1, y + 1 < height ? index + width : -1]
      for (const next of neighbours) {
        if (next < 0 || visited[next] || !solid(next)) continue
        visited[next] = 1
        component.push(next)
      }
    }
    const center = sum / component.length / width
    const glyph = glyphs.reduce((a, b) => Math.abs(a.u - center) < Math.abs(b.u - center) ? a : b)
    for (const index of component) {
      const x = index % width, y = Math.floor(index / width)
      const p = { x: (x + .5) / width, y: (y + .5) / height }
      if (!solid(index - 1) || !solid(index + 1) || !solid(index - width) || !solid(index + width)) {
        if ((x + y) % 2 === 0) glyph.outline.push(p)
      } else if (x % 3 === 0 && y % 3 === 0) glyph.ink.push(p)
    }
  }
  return glyphs
}

export function transformedInk(samples: GlyphSample[], columns: GlyphColumn[]) {
  const project = (uv: Point) => {
    const index = Math.min(columns.length - 2, Math.floor(uv.x * (columns.length - 1)))
    const u = uv.x * (columns.length - 1) - index
    const a = columns[index], b = columns[index + 1]
    if (u + uv.y <= 1) return {
      x: a.upper.x + u * (b.upper.x - a.upper.x) + uv.y * (a.lower.x - a.upper.x),
      y: a.upper.y + u * (b.upper.y - a.upper.y) + uv.y * (a.lower.y - a.upper.y),
    }
    return {
      x: b.lower.x + (1 - u) * (a.lower.x - b.lower.x) + (1 - uv.y) * (b.upper.x - b.lower.x),
      y: b.lower.y + (1 - u) * (a.lower.y - b.lower.y) + (1 - uv.y) * (b.upper.y - b.lower.y),
    }
  }
  return samples.map(sample => ({ glyph: sample.glyph, outline: sample.outline.map(project), ink: sample.ink.map(project) }))
}

export function measureGlyphSpacing(glyphs: ReturnType<typeof transformedInk>) {
  let closest = Infinity, intersections = 0
  const occupancy = new Map<string, number>()
  for (const [i, glyph] of glyphs.entries()) {
    for (const p of glyph.ink) {
      const cell = Math.floor(p.x * 1.25) + ':' + Math.floor(p.y * 1.25)
      const owner = occupancy.get(cell)
      if (owner !== undefined && owner !== i) intersections++
      occupancy.set(cell, i)
    }
    if (i === 0) continue
    for (const a of glyphs[i - 1].outline) for (const b of glyph.outline) {
      closest = Math.min(closest, (a.x - b.x) ** 2 + (a.y - b.y) ** 2)
    }
  }
  return { minimum: Math.sqrt(closest), intersections }
}
