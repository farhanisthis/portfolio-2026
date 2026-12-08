import { clamp, escapeDuration, mix, smooth } from './physics'
import type { Point } from './physics'
import { bridgeCurve, orbitCurvature, orbitLayout, orbitPoint, orbitTangent, sampledTrack } from './orbit'

function fitBridge(start: Point, end: Point, tangentIn: Point, tangentOut: Point, curvatureIn: Point,
  curvatureOut: Point, view: Point, margin: number, cap: number) {
  const length = Math.hypot(end.x - start.x, end.y - start.y)
  let best = { entry: length, exit: length, score: -Infinity }
  for (const a of [.68, .92, 1.18, 1.47, 1.80, 2.12]) for (const b of [.68, .92, 1.18, 1.47, 1.80, 2.12]) {
    const entry = length * a, speedOut = length * b
    const geometry = bridgeCurve(start, end, tangentIn, tangentOut, entry, speedOut, curvatureIn, curvatureOut)
    let radius = cap, penalty = 0
    for (let i = 1; i < 36; i++) {
      const p = geometry(i / 36)
      radius = Math.min(radius, 1 / Math.max(.00001, Math.abs(p.curvature)))
      penalty = Math.max(penalty, Math.max(0, p.velocity.y) * .82,
        Math.max(0, p.x - view.x + margin) * 2, Math.max(0, margin - p.x) * 2)
    }
    if (radius - penalty > best.score) best = { entry, exit: speedOut, score: radius - penalty }
  }
  return best
}

export function wordmarkPath(view: Point, origin: Point, hero: Point, width: number, startScale: number, drag: number, glyphHeight = width * .20) {
  const { center, radius, compact } = orbitLayout(view)
  const left = { x: -1, y: 0 }
  const flatCurvature = { x: 0, y: 0 }
  const lead = { x: origin.x - width * startScale / 2, y: origin.y }
  const from = Math.PI / 2 + Math.asin(clamp((center.x - lead.x + mix(51, 24, compact)) / radius) * .985)
  const through = from + Math.PI * 2
  const track = sampledTrack(lead, left)
  const entry = orbitPoint(center, radius, from)
  const reach = Math.max(17, Math.hypot(lead.x - entry.x, lead.y - entry.y))
  track.bridge(entry, left, orbitTangent(from), reach * 1.05, reach * 1.18, flatCurvature, orbitCurvature(from, radius))
  const entryArc = track.length()
  track.circle(center, radius, from, through)
  const circleEnd = track.length()
  const travellingScale = Math.min(startScale, 1)
  const restingWidth = width * travellingScale
  const exit = orbitPoint(center, radius, through)
  const direction = orbitTangent(through)
  const curvature = orbitCurvature(through, radius)
  const baselineStart = hero.x + restingWidth / 2
  const expansion = (width - restingWidth) / 2
  const minRunway = expansion * 1.45 + 14
  const sweep = Math.max(glyphHeight, Math.abs(exit.y - hero.y))
  const margin = glyphHeight * .63 + 12
  let landing: { middle: Point; tangent: Point; point: Point; entry: ReturnType<typeof fitBridge>; leave: ReturnType<typeof fitBridge>; score: number } | undefined
  // The two broad bends meet at zero curvature. Both are selected to leave room for the glyph outlines.
  for (const across of [.17, .31, .46, .61]) for (const lift of [.43, .56, .69]) {
    const middle = { x: Math.min(view.x - margin, exit.x + sweep * across), y: mix(hero.y, exit.y, lift) }
    for (const angle of [-1.08, -.86, -.65]) {
      const tangent = { x: Math.cos(angle), y: Math.sin(angle) }
      const entry = fitBridge(exit, middle, direction, tangent, curvature, flatCurvature, view, margin, radius)
      for (const room of [.07, .18, .30]) {
        const point = { x: Math.max(baselineStart + minRunway, Math.min(view.x - margin, baselineStart + sweep * room)), y: hero.y }
        const leave = fitBridge(middle, point, tangent, left, flatCurvature, flatCurvature, view, margin, radius)
        const score = Math.min(entry.score, leave.score) + .18 * (entry.score + leave.score) - sweep * across * .025
        if (!landing || score > landing.score) landing = { middle, tangent, point, entry, leave, score }
      }
    }
  }
  const straight = landing?.point ?? { x: baselineStart + minRunway, y: hero.y }
  if (landing) {
    track.bridge(landing.middle, direction, landing.tangent, landing.entry.entry, landing.entry.exit, curvature, flatCurvature)
    track.bridge(straight, landing.tangent, left, landing.leave.entry, landing.leave.exit, flatCurvature, flatCurvature)
  } else track.bridge(straight, direction, left, sweep, sweep, curvature, flatCurvature)
  const straightArc = track.length()
  const rest = { x: hero.x - restingWidth / 2, y: hero.y }
  const flat = straight.x - rest.x
  track.cubic(rest, left, left, flat / 3, flat / 3)
  const total = track.length()
  const runway = straight.x - baselineStart
  const finalSlope = 1 / travellingScale
  const shoulder = .14
  const centerSlope = ((1 - expansion / runway) - shoulder * (finalSlope + 1) / 2) / (1 - shoulder)
  const smoothIntegral = (q: number) => q ** 3 - q ** 4 / 2
  // Integrate a positive horizontal stretch field. Its tangents match the native heading and the untouched curve.
  function landingX(x: number) {
    const t = (x - baselineStart) / runway
    if (t <= 0) return hero.x + (x - hero.x) * finalSlope
    if (t >= 1) return x
    let displacement: number
    if (t < shoulder) displacement = finalSlope * t + (centerSlope - finalSlope) * shoulder * smoothIntegral(t / shoulder)
    else if (t <= 1 - shoulder) displacement = shoulder * (finalSlope + centerSlope) / 2 + centerSlope * (t - shoulder)
    else {
      const remaining = 1 - t
      displacement = 1 - expansion / runway - remaining - (centerSlope - 1) * shoulder * smoothIntegral(remaining / shoulder)
    }
    return baselineStart + expansion + runway * displacement
  }
  const entryTime = mix(.34, .47, compact)
  const transportEnd = escapeDuration - .12
  const throughSpeed = Math.min(1.75 * entryArc / entryTime, (total - entryArc) / (transportEnd - entryTime))
    * mix(1.10, .87, clamp((drag - 8) / 6))
  const headDistance = (seconds: number) => {
    const leaving = seconds < entryTime
    const interval = leaving ? entryTime : transportEnd - entryTime
    const t = clamp((seconds - (leaving ? 0 : entryTime)) / interval)
    const ease = t ** 3 * (10 - 15 * t + 6 * t ** 2)
    return leaving
      ? entryArc * ease + throughSpeed * interval * t ** 3 * (-4 + 7 * t - 3 * t ** 2)
      : mix(entryArc, total, ease) + throughSpeed * interval * (t + t ** 3 * (-6 + 8 * t - 3 * t ** 2))
  }
  function at(seconds: number, u: number) {
    const head = headDistance(seconds)
    const scale = mix(startScale, travellingScale, smooth((seconds - .16) / .67))
    const distance = head - u * width * scale
    const sample = track.at(distance)
    // Grow back to the original hero dimensions only as each part reaches the flat landing.
    const arrival = smooth((distance - straightArc) / runway)
    const settled = smooth((head - (total - restingWidth * .41)) / (restingWidth * .41))
    const x = distance >= straightArc ? mix(sample.x, landingX(sample.x), settled) : sample.x
    return {
      x,
      y: sample.y,
      distance,
      normalScale: scale * (1 + (finalSlope - 1) * settled * arrival),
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
