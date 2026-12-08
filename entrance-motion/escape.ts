import { clamp, mix } from './physics'
import type { Point } from './physics'
import { orbitCurvature, orbitLayout, orbitPoint, orbitTangent, sampledTrack } from './orbit'


export function cableTrack(view: Point, half: Point, upper: boolean, tension: number) {
  const rod = upper ? 0 : 2 * half.y
  const direction = upper ? 1 : -1
  const length = 2 * (half.x + rod)
  const { center, radius, compact } = orbitLayout(view)
  const lead = { x: view.x / 2 + direction * (half.x + rod), y: view.y / 2 - direction * half.y }
  const initial = { x: direction, y: 0 }
  // Follow nearby concentric tracks while preserving the opposite pulls and the attached lower rods.
  const trackRadius = radius + (upper ? mix(106, 45, compact) : mix(131, 66, compact))
  const from = upper ? -.58 : 3.02
  const through = upper ? -1.31 : 7.00
  const winding = upper ? -1 : 1
  const entry = orbitPoint(center, trackRadius, from)
  const track = sampledTrack(lead, initial)
  const approach = Math.hypot(lead.x - entry.x, lead.y - entry.y)
  const flat = { x: 0, y: 0 }
  track.bridge(entry, initial, orbitTangent(from, winding), approach * (upper ? 1.28 : 1.08),
    approach * 1.22, flat, orbitCurvature(from, trackRadius))
  track.circle(center, trackRadius, from, through)
  const departure = orbitPoint(center, trackRadius, through)
  const outside = { x: upper ? view.x * .60 : view.x * .13, y: upper ? -view.y * .17 : view.y * 1.18 }
  const extension = Math.hypot(outside.x - departure.x, outside.y - departure.y)
  const out = orbitTangent(upper ? .19 : 3.42, -1)
  track.bridge(outside, orbitTangent(through, winding), out, extension * .87, extension * 1.02, orbitCurvature(through, trackRadius), flat)
  const beyond = length + 60
  track.cubic({ x: outside.x + out.x * beyond, y: outside.y + out.y * beyond }, out, out, beyond / 3, beyond / 3)
  const total = track.length()
  return (time: number) => {
    const t = clamp(time / (2.72 - .19 * (tension - .88)))
    const normal = t ** 2 * (2 - t)
    const compactPull = 1 - (1 - t ** 1.34) ** 1.35
    const pulled = total * mix(normal, compactPull, upper ? compact : compact * .15)
    return Array.from({length: 72}, (_, i) => track.at(pulled - length * i / 71))
  }
}
