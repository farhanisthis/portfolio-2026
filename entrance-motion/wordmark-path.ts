import { clamp, escapeDuration, mix, smooth } from './physics'
import type { Point } from './physics'
import { orbitCurvature, orbitLayout, orbitPoint, orbitTangent, sampledTrack, turnProfile } from './orbit'

const turnSamples = 96

function arcVector(headingAt: (u: number) => number) {
  let x = 0, y = 0, left = 0, right = 0
  for (let i = 0; i < turnSamples; i++) {
    const angle = headingAt((i + .5) / turnSamples)
    x += Math.cos(angle) / turnSamples
    y += Math.sin(angle) / turnSamples
    left = Math.min(left, x)
    right = Math.max(right, x)
  }
  return { x, y, left, right }
}

function fitLanding(exit: Point, direction: Point, radius: number, heroY: number, minX: number, view: Point, margin: number) {
  const start = Math.atan2(direction.y, direction.x)
  const rise = Math.max(12, exit.y - heroY)
  let best: { first: number; second: number; open: (u: number) => number; flatten: (u: number) => number; score: number } | undefined
  for (let middle = -1.90; middle <= -.025; middle += .055) {
    const closingTurn = -Math.PI - middle
    const approaches = [.10, .20, .32].map(shoulder => {
      const flatten = (u: number) => middle + closingTurn * turnProfile(u, shoulder)
      return { shoulder, flatten, vector: arcVector(flatten) }
    })
    for (const inShoulder of [.10, .22, .34]) {
      for (let length = rise * .32; length <= rise * 1.70; length += rise * .024) {
        const initialSlope = length / radius
        const diff = middle - start - initialSlope * inShoulder / 2
        if (diff <= 0) continue
        const open = (u: number) => {
          const profile = turnProfile(u, inShoulder)
          const initial = u < inShoulder ? u - (1 - inShoulder) * profile : inShoulder / 2
          return start + diff * profile + initialSlope * initial
        }
        const opening = arcVector(open)
        const x = exit.x + opening.x * length
        const y = exit.y + opening.y * length
        for (const { shoulder: outShoulder, flatten, vector: closing } of approaches) {
          const stop = (heroY - y) / closing.y
          if (stop <= 0) continue
          const landingX = x + closing.x * stop
          const left = Math.min(exit.x + opening.left * length, x + closing.left * stop)
          const right = Math.max(exit.x + opening.right * length, x + closing.right * stop)
          if (landingX < minX) continue
          const minimumRadius = Math.min(radius, length * (1 - inShoulder) / diff, stop * (1 - outShoulder) / -closingTurn)
          const overflow = Math.max(0, margin - left, right - (view.x - margin))
          const score = minimumRadius - overflow * 3 - (length + stop) * .012
          if (!best || score > best.score) best = { first: length, second: stop, open, flatten, score }
        }
      }
    }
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
  const minimumRunway = expansion * mix(1.45, 1.28, compact) + 14
  const margin = glyphHeight * travellingScale * .55 + 6
  const landing = fitLanding(exit, direction, radius, hero.y, baselineStart + minimumRunway, view, margin)
  // The signed turn ramps from the circular curvature, reverses through zero, then
  // gradually returns to zero. All glyphs traverse this same curve at arc-length offsets.
  let straight: Point
  if (landing) {
    track.turn(landing.first, landing.open, turnSamples)
    straight = track.turn(landing.second, landing.flatten, turnSamples)
  } else {
    straight = { x: baselineStart + minimumRunway, y: hero.y }
    const reach = Math.hypot(straight.x - exit.x, straight.y - exit.y)
    track.bridge(straight, direction, left, reach, reach, curvature, flatCurvature)
  }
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
