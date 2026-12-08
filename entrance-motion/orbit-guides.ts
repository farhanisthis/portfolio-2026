import type { Point } from './physics'
import type { wordmarkPath } from './wordmark-path'
import type { GlyphColumn, transformedInk } from './ink-geometry'

type Anchor = { glyph: string; u: number }

function gapToSegment(p: Point, a: Point, b: Point) {
  const dx = b.x - a.x, dy = b.y - a.y
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / Math.max(.0001, dx * dx + dy * dy)))
  return Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t)
}

export function drawTrackGuides(ctx: CanvasRenderingContext2D, view: Point, dpr: number,
  track: ReturnType<typeof wordmarkPath>, anchors: Anchor[], time: number, rails: Point[][], columns: GlyphColumn[],
  ink: ReturnType<typeof transformedInk>, metrics: { minimum: number; intersections: number; minRadius: number }) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, view.x, view.y)
  ctx.strokeStyle = '#f16c5f'
  ctx.lineWidth = 1.3
  ctx.setLineDash([4, 5])
  ctx.beginPath()
  for (const [i, p] of track.points.entries()) {
    if (i === 0) ctx.moveTo(p.x, p.y)
    else ctx.lineTo(p.x, p.y)
  }
  ctx.stroke()
  ctx.setLineDash([])
  ctx.fillStyle = '#f39bcc'
  for (const glyph of ink) for (const point of glyph.outline) ctx.fillRect(point.x - .65, point.y - .65, 1.3, 1.3)
  ctx.font = '11px ui-monospace, monospace'
  ctx.textBaseline = 'top'
  const poses = anchors.map(anchor => ({ glyph: anchor.glyph, u: anchor.u, ...track.at(time, anchor.u) }))
  for (const [index, pose] of poses.entries()) {
    const rear = track.at(time, Math.min(1, pose.u + .006))
    const forward = track.at(time, Math.max(0, pose.u - .006))
    const x = forward.x - rear.x, y = forward.y - rear.y
    const length = Math.max(.001, Math.hypot(x, y))
    const dx = x / length, dy = y / length
    ctx.strokeStyle = '#63e0cf'
    ctx.beginPath()
    ctx.moveTo(pose.x, pose.y)
    ctx.lineTo(pose.x + dx * 17, pose.y + dy * 17)
    ctx.lineTo(pose.x + dx * 12 - dy * 3.5, pose.y + dy * 12 + dx * 3.5)
    ctx.stroke()
    ctx.fillStyle = '#fbe4a1'
    ctx.beginPath()
    ctx.arc(pose.x, pose.y, 2.4, 0, Math.PI * 2)
    ctx.fill()
    const column = columns[Math.round(pose.u * (columns.length - 1))]
    const radius = column.radius > 999 ? '∞' : column.radius.toFixed(0)
    const sample = index === 0 || index === Math.floor(poses.length / 2) || index === poses.length - 1
    const label = (pose.glyph === ' ' ? '·' : pose.glyph) + (sample ? ' R' + radius : '')
    ctx.fillText(label, pose.x - dy * 11, pose.y + dx * 11)
  }
  const advances = poses.slice(1).map((pose, i) => poses[i].distance - pose.distance)
  let clearance = Infinity
  for (const point of ink.flatMap(glyph => glyph.outline)) {
    for (const rail of rails) {
      for (let i = 1; i < rail.length; i++) clearance = Math.min(clearance, gapToSegment(point, rail[i - 1], rail[i]) - 1.7)
    }
  }
  const readout = [
    'ORBIT GUIDE',
    'Leading ' + poses[0].orbitAngle.toFixed(0) + '°  ·  trailing ' + poses.at(-1)!.orbitAngle.toFixed(0) + '°',
    'Advance ' + Math.min(...advances).toFixed(1) + '–' + Math.max(...advances).toFixed(1) + ' px',
    'Ink gap ' + metrics.minimum.toFixed(1) + ' px  ·  rail gap ' + Math.max(0, clearance).toFixed(1) + ' px',
    'Tightest local radius ' + (metrics.minRadius > 9999 ? 'straight' : metrics.minRadius.toFixed(0) + ' px'),
    'Sampled ink intersections ' + metrics.intersections,
  ]
  const y = Math.max(12, view.y - 123)
  ctx.fillStyle = 'rgba(12, 15, 19, .94)'
  ctx.fillRect(12, y, 257, 108)
  ctx.fillStyle = '#f6eae1'
  readout.forEach((line, i) => ctx.fillText(line, 23, y + 9 + 16 * i))
}
