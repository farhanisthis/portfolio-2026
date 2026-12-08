import { clamp, mix } from './physics'
import type { Point } from './physics'
import { orbitLayout, sampledTrack, turnProfile } from './orbit'

export function cableTrack(view: Point, half: Point, upper: boolean, tension: number) {
  const rod = upper ? 0 : 2 * half.y
  const direction = upper ? 1 : -1
  const length = 2 * (half.x + rod)
  const { radius, compact } = orbitLayout(view)
  const lead = { x: view.x / 2 + direction * (half.x + rod), y: view.y / 2 - direction * half.y }
  const track = sampledTrack(lead, { x: direction, y: 0 })
  const bearing = upper ? 0 : Math.PI
  const turn = upper ? mix(1.31, 1.49, compact) : mix(1.43, 1.51, compact)
  const bendRadius = radius * (upper ? mix(.65, .73, compact) : mix(.53, .41, compact))
  const shoulder = upper ? .32 : .26
  const curvedLength = bendRadius * turn / (1 - shoulder)
  // Curvature rises from zero, stays circular, then returns to zero before the tangent exit.
  const exit = track.turn(curvedLength, u => bearing - turn * turnProfile(u, shoulder))
  const exitBearing = bearing - turn
  const out = { x: Math.cos(exitBearing), y: Math.sin(exitBearing) }
  const outsideY = upper ? -view.y * .14 : view.y * 1.15
  // Extend by the full cable length so the final point passes through the same turn.
  const beyond = Math.max(0, (outsideY - exit.y) / out.y) + length + 8
  track.cubic({ x: exit.x + out.x * beyond, y: exit.y + out.y * beyond }, out, out, beyond / 3, beyond / 3)
  const total = track.length()
  return (time: number) => {
    const t = clamp(time / (2.72 - .19 * (tension - .88)))
    const normal = t ** 2 * (2 - t)
    const compactPull = 1 - (1 - t ** 1.34) ** 1.35
    const pulled = total * mix(normal, compactPull, upper ? compact : compact * .15)
    return Array.from({ length: 72 }, (_, i) => track.at(pulled - length * i / 71))
  }
}
