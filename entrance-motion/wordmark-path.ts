import { clamp, escapeDuration, mix } from './physics'
import type { Point } from './physics'
import { orbitCurvature, orbitLayout, sampledTrack } from './orbit'

function settleEase(progress: number) {
  const t = clamp(progress)
  return t ** 3 * (10 - 15 * t + 6 * t ** 2)
}

export function wordmarkPath(view: Point, origin: Point, hero: Point, width: number, startScale: number, drag: number, glyphHeight = width * .20) {
  const layout = orbitLayout(view)
  const { compact } = layout
  const radius = layout.radius * mix(1, .78, compact)
  const left = { x: -1, y: 0 }
  const flatCurvature = { x: 0, y: 0 }
  const lead = { x: origin.x - width * startScale / 2, y: origin.y }
  const travellingScale = Math.min(startScale, 1)
  const restingWidth = width * travellingScale
  const baselineStart = hero.x + width / 2
  const minimumRunway = mix(14, 26, compact)
  const from = Math.PI / 2
  const through = from + Math.PI * 2
  const entry = { x: lead.x - Math.max(22, glyphHeight * .62), y: lead.y - radius * .06 }
  const center = { x: entry.x, y: entry.y - radius }
  const track = sampledTrack(lead, left)
  const reach = Math.hypot(lead.x - entry.x, lead.y - entry.y)
  track.bridge(entry, left, left, reach, reach, flatCurvature, orbitCurvature(from, radius))
  const entryArc = track.length()
  const straight = { x: baselineStart + minimumRunway, y: hero.y }
  const exitX = Math.max(straight.x + glyphHeight * 1.05, view.x * mix(.515, .90, compact))
  const span = exitX - straight.x
  const exitY = Math.min(entry.y, hero.y + span * mix(.8, .57, compact))
  track.circle(center, radius, from, through, { x: exitX - entry.x, y: exitY - entry.y })
  const circleEnd = track.length()
  // The horizontal handles are evenly spaced. Every point travels left through the S-curve.
  const rise = Math.max(1, exitY - hero.y)
  const curvature = { x: 0, y: -Math.min(1 / radius, 8 * rise / span ** 2) }
  track.bridge(straight, left, left, span, span, curvature, flatCurvature)
  const straightArc = track.length()
  const rest = { x: baselineStart - restingWidth, y: hero.y }
  const flat = straight.x - rest.x
  track.cubic(rest, left, left, flat / 3, flat / 3)
  const total = track.length()
  const runway = straight.x - baselineStart
  const finalSlope = 1 / travellingScale
  const shoulder = .14
  const centerSlope = (1 - shoulder * (finalSlope + 1) / 2) / (1 - shoulder)
  const smoothIntegral = (q: number) => q ** 3 - q ** 4 / 2
  // Integrate a positive horizontal stretch field. Its tangents match the native heading and the untouched curve.
  function landingX(x: number) {
    const t = (x - baselineStart) / runway
    if (t <= 0) return baselineStart + (x - baselineStart) * finalSlope
    if (t >= 1) return x
    let displacement: number
    if (t < shoulder) displacement = finalSlope * t + (centerSlope - finalSlope) * shoulder * smoothIntegral(t / shoulder)
    else if (t <= 1 - shoulder) displacement = shoulder * (finalSlope + centerSlope) / 2 + centerSlope * (t - shoulder)
    else {
      const remaining = 1 - t
      displacement = 1 - remaining - (centerSlope - 1) * shoulder * smoothIntegral(remaining / shoulder)
    }
    return baselineStart + runway * displacement
  }
  const entryTime = mix(.34, .47, compact)
  const transportEnd = escapeDuration - .12
  const throughSpeed = Math.min(1.75 * entryArc / entryTime, (total - entryArc) / (transportEnd - entryTime))
    * mix(1.10, .87, clamp((drag - 8) / 6))
  const headDistance = (seconds: number) => {
    const leaving = seconds < entryTime
    const interval = leaving ? entryTime : transportEnd - entryTime
    const t = clamp((seconds - (leaving ? 0 : entryTime)) / interval)
    const ease = settleEase(t)
    return leaving
      ? entryArc * ease + throughSpeed * interval * t ** 3 * (-4 + 7 * t - 3 * t ** 2)
      : mix(entryArc, total, ease) + throughSpeed * interval * (t + t ** 3 * (-6 + 8 * t - 3 * t ** 2))
  }
  function at(seconds: number, u: number) {
    // Carry a little more travel through the middle of the orbit, leaving more time for the turn into the heading.
    const pace = settleEase((seconds - .82) / .70) * (1 - settleEase((seconds - 1.52) / 1.24))
    const head = headDistance(seconds + .11 * pace)
    const scale = mix(startScale, travellingScale, settleEase((seconds - .16) / .67))
    const distance = head - u * width * scale
    const sample = track.at(distance)
    // Grow back to the original hero dimensions only as each part reaches the flat landing.
    const arrival = settleEase((distance - straightArc) / runway)
    const x = distance >= straightArc ? landingX(sample.x) : sample.x
    return {
      x,
      y: sample.y,
      distance,
      normalScale: scale * (1 + (finalSlope - 1) * arrival),
      orbitAngle: 360 * clamp((distance - entryArc) / (circleEnd - entryArc)),
    }
  }
  return {
    at,
    points: Array.from({length: 302}, (_, i) => track.at(total * i / 301)),
    entryArc,
    circleEnd,
  }
}
