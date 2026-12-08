import { clamp, mix, smooth } from './physics'
import type { Point } from './physics'

type Sample = Point & { arc: number; angle: number }
const tau = 2 * Math.PI
const lerp = (a: Point, b: Point, t: number): Point => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t) })
const offset = (p: Point, direction: Point, distance: number): Point =>
  ({ x: p.x + direction.x * distance, y: p.y + direction.y * distance })

export function orbitLayout(view: Point) {
  const compact = 1 - smooth((view.x - 420) / 500)
  const radius = Math.min(view.y * .215, view.x * mix(.195, .238, compact))
  return {
    center: { x: view.x * mix(.39, .47, compact), y: view.y * .5 - radius + mix(16, 41, compact) },
    radius, compact,
  }
}

export const orbitPoint = (center: Point, radius: number, angle: number): Point =>
  ({ x: center.x + radius * Math.cos(angle), y: center.y + radius * Math.sin(angle) })

export const orbitTangent = (angle: number, winding = 1): Point =>
  ({ x: -Math.sin(angle) * winding, y: Math.cos(angle) * winding })

export const orbitCurvature = (angle: number, radius: number): Point =>
  ({ x: -Math.cos(angle) / radius, y: -Math.sin(angle) / radius })

export function turnProfile(u: number, shoulder: number) {
  const integral = (t: number) => t ** 3 * (1 - t / 2)
  if (u < shoulder) return shoulder * integral(u / shoulder) / (1 - shoulder)
  if (u > 1 - shoulder) return 1 - shoulder * integral((1 - u) / shoulder) / (1 - shoulder)
  return (u - shoulder / 2) / (1 - shoulder)
}

function bezier(points: Point[], t: number) {
  const work = [...points]
  for (let count = work.length - 1; count > 0; count--) {
    for (let i = 0; i < count; i++) work[i] = lerp(work[i], work[i + 1], t)
  }
  return work[0]
}

const derivative = (points: Point[]) => points.slice(1).map((p, i) =>
  ({ x: (p.x - points[i].x) * (points.length - 1), y: (p.y - points[i].y) * (points.length - 1) }))

export function bridgeCurve(start: Point, end: Point, leave: Point, arrive: Point, entrySpeed: number, exitSpeed: number,
  initialCurvature: Point, finalCurvature: Point) {
  const points = [
    start,
    offset(start, leave, entrySpeed / 5),
    offset(offset(start, leave, 2 * entrySpeed / 5), initialCurvature, entrySpeed ** 2 / 20),
    offset(offset(end, arrive, -2 * exitSpeed / 5), finalCurvature, exitSpeed ** 2 / 20),
    offset(end, arrive, -exitSpeed / 5),
    end,
  ]
  const velocities = derivative(points)
  const accelerations = derivative(velocities)
  return (t: number) => {
    const point = bezier(points, t)
    const velocity = bezier(velocities, t)
    const acceleration = bezier(accelerations, t)
    const speed = Math.max(.0001, Math.hypot(velocity.x, velocity.y))
    const curvature = (velocity.x * acceleration.y - velocity.y * acceleration.x) / speed ** 3
    return { ...point, velocity, curvature }
  }
}

export function sampledTrack(start: Point, heading: Point) {
  const points: Sample[] = [{ ...start, arc: 0, angle: 0 }]
  const initial = Math.atan2(heading.y, heading.x)
  let tangent = initial
  const last = () => points[points.length - 1]
  function push(point: Point, derivative: Point) {
    const previous = last()
    const raw = Math.atan2(derivative.y, derivative.x)
    tangent += Math.atan2(Math.sin(raw - tangent), Math.cos(raw - tangent))
    const distance = Math.hypot(point.x - previous.x, point.y - previous.y)
    if (distance > .000001) points.push({ ...point, arc: previous.arc + distance,
      angle: Math.max(previous.angle, Math.min(tau, tangent - initial)) })
  }
  return {
    length: () => last().arc,
    turn(length: number, headingAt: (fraction: number) => number, steps = 96) {
      const step = length / steps
      for (let i = 1; i <= steps; i++) {
        const middle = headingAt((i - .5) / steps)
        const end = headingAt(i / steps)
        const point = offset(last(), { x: Math.cos(middle), y: Math.sin(middle) }, step)
        push(point, { x: Math.cos(end), y: Math.sin(end) })
      }
      return last()
    },
    cubic(end: Point, leave: Point, arrive: Point, aLength: number, bLength: number) {
      const first = last()
      const a = offset(first, leave, aLength)
      const b = offset(end, arrive, -bLength)
      for (let j = 1; j <= 72; j++) {
        const t = j / 72
        const ab = lerp(first, a, t), bc = lerp(a, b, t), cd = lerp(b, end, t)
        const rear = lerp(ab, bc, t), front = lerp(bc, cd, t)
        push(lerp(rear, front, t), { x: front.x - rear.x, y: front.y - rear.y })
      }
    },
    bridge(end: Point, leave: Point, arrive: Point, entrySpeed: number, exitSpeed: number,
      initialCurvature: Point, finalCurvature: Point) {
      const curve = bridgeCurve(last(), end, leave, arrive, entrySpeed, exitSpeed, initialCurvature, finalCurvature)
      for (let i = 1; i <= 160; i++) {
        const point = curve(i / 160)
        push(point, point.velocity)
      }
    },
    circle(center: Point, radius: number, from: number, through: number, drift: Point = { x: 0, y: 0 }) {
      const count = Math.ceil(Math.abs(through - from) * 54)
      for (let j = 1; j <= count; j++) {
        const u = j / count
        const angle = mix(from, through, u)
        const horizontal = clamp((u - .37) / .60)
        const vertical = clamp((u - .035) / .52)
        const glide = (t: number) => t ** 3 * (10 - 15 * t + 6 * t ** 2)
        const rate = (t: number, span: number) => 30 * t ** 2 * (1 - t) ** 2 / span / (Math.abs(through - from) * radius)
        const position = { x: center.x + drift.x * glide(horizontal), y: center.y + drift.y * glide(vertical) }
        const tangent = orbitTangent(angle, Math.sign(through - from))
        push(orbitPoint(position, radius, angle), { x: tangent.x + drift.x * rate(horizontal, .60), y: tangent.y + drift.y * rate(vertical, .52) })
      }
    },
    at(distance: number) {
      if (distance <= 0) return { ...offset(start, heading, distance), angle: 0 }
      if (distance >= last().arc) return last()
      let low = 0, high = points.length - 1
      while (high - low > 1) {
        const middle = (low + high) >> 1
        if (points[middle].arc < distance) low = middle
        else high = middle
      }
      const a = points[low], b = points[high]
      const fraction = clamp((distance - a.arc) / (b.arc - a.arc))
      return { ...lerp(a, b, fraction), angle: mix(a.angle, b.angle, fraction) }
    },
  }
}
