import { frameDuration, frameHeightHold, frameRelease, loadingHalfWidth, loadingHold, mix, smooth } from './physics'
import type { Point } from './physics'

export type Study = 'A' | 'B' | 'C'
const release = frameRelease
const heightStop = .70
const motionLength = frameDuration - loadingHold - frameHeightHold
const dt = 1 / 240
const profiles = {
  A: { speed: 17, damping: 25, transfer: 19, recoil: .56, cornerDelay: .032 },
  B: { speed: 15, damping: 14, transfer: 24, recoil: 1.13, cornerDelay: .099 },
  C: { speed: 14, damping: 18, transfer: 86, recoil: .87, cornerDelay: .074 },
}
type Mass = Point & { vx: number; vy: number }
const cols = 23
const rows = 11

export function frameImpact(center: Point, half: Point, study: Study) {
  const profile = profiles[study]
  const q = (i: number, count: number) => i / (count - 1)
  // One shared perimeter. Each corner belongs to both neighbouring edges.
  const targets = [
    ...Array.from({length: cols}, (_, i) => ({ x: mix(-half.x, half.x, q(i, cols)), y: -half.y })),
    ...Array.from({length: rows - 2}, (_, i) => ({ x: half.x, y: mix(-half.y, half.y, q(i + 1, rows)) })),
    ...Array.from({length: cols}, (_, i) => ({ x: mix(half.x, -half.x, q(i, cols)), y: half.y })),
    ...Array.from({length: rows - 2}, (_, i) => ({ x: -half.x, y: mix(half.y, -half.y, q(i + 1, rows)) })),
  ]
  const points: Mass[] = targets.map(({ x }) => ({ x, y: 0, vx: 0, vy: 0 }))
  const last = points.length
  const right = cols + rows - 2
  const left = right + cols - 1
  const indices = [
    Array.from({length: cols}, (_, i) => i),
    Array.from({length: cols}, (_, i) => left - i),
    Array.from({length: rows}, (_, i) => (last - i) % last).reverse(),
    Array.from({length: rows}, (_, i) => cols - 1 + i),
  ]
  const states: Point[][] = []
  const impulse = (t: number, x: number) => {
    const position = (x + half.x) / (2 * half.x)
    const arrival = t - (1 - position) * .105
    if (arrival <= 0) return { x, y: 0 }
    const envelope = Math.exp(-19 * arrival) * (1 - smooth((t - .115) / .06))
    const recoil = profile.recoil * Math.min(13, half.x * .052) * envelope
    return {
      x: x - recoil * Math.sin(arrival * 49) * position,
      y: recoil * Math.sin(arrival * 53) * position * (1 - position) * .55,
    }
  }
  for (let i = 0; i <= Math.ceil(motionLength / dt); i++) {
    const t = i * dt
    if (t <= release) {
      for (const [j, point] of points.entries()) {
        const next = impulse(t, targets[j].x)
        point.vx = (next.x - point.x) / dt
        point.vy = (next.y - point.y) / dt
        Object.assign(point, next)
      }
    } else {
      const age = t - release
      const compression = Math.sin(age * 26) * Math.exp(-age * 6.5) * Math.min(13, half.x * .06) * profile.recoil
      const accelerations = points.map((p, j) => {
        const target = targets[j]
        const previous = points[(j - 1 + last) % last]
        const next = points[(j + 1) % last]
        const previousTarget = targets[(j - 1 + last) % last]
        const nextTarget = targets[(j + 1) % last]
        const across = Math.abs(target.x / half.x)
        // The top and bottom centres pick up the load first. Corners and side spans receive it later.
        const ripple = study === 'C' ? .016 * (1 - target.x / half.x) : 0
        const delay = profile.cornerDelay * across ** 1.8 + .022 * (1 - Math.abs(target.y / half.y)) + ripple
        const opening = smooth((age - delay) / .072)
        const k = profile.speed ** 2
        const tx = target.x + compression * Math.sign(target.x) * across ** 4 * (1 - .53 * Math.abs(target.y / half.y))
        return {
          x: (tx - p.x) * k + profile.transfer * ((previous.x + next.x - 2 * p.x) - (previousTarget.x + nextTarget.x - 2 * target.x)) - profile.damping * p.vx,
          y: (target.y * opening - p.y) * k + profile.transfer * ((previous.y + next.y - 2 * p.y) - opening * (previousTarget.y + nextTarget.y - 2 * target.y)) - profile.damping * p.vy,
        }
      })
      points.forEach((point, j) => {
        point.vx += accelerations[j].x * dt
        point.vy += accelerations[j].y * dt
        point.x += point.vx * dt
        point.y += point.vy * dt
      })
    }
    const settle = smooth((t - .50) / (heightStop - .50))
    states.push(points.map(({ x, y }, j) => ({
      x: center.x + mix(x, targets[j].x, settle),
      y: center.y + mix(y, targets[j].y, settle),
    })))
  }
  return (time: number) => {
    const holding = time >= release && time < release + loadingHold
    const afterLoading = time < release ? time : holding ? release : time - loadingHold
    // Hold the tall, narrow shape before drawing the corners apart on the second impulse.
    const active = afterLoading <= heightStop ? afterLoading : Math.max(heightStop, afterLoading - frameHeightHold)
    const index = Math.min(Math.max(0, active) / dt, states.length - 1)
    const from = states[Math.floor(index)]
    const to = states[Math.ceil(index)]
    const widthTime = active - heightStop
    const spread = widthTime <= .23 ? mix(loadingHalfWidth(half.x) / half.x, 1.025, smooth(widthTime / .23))
      : mix(1.025, 1, smooth((widthTime - .23) / .16))
    const edges = indices.map(edge => edge.map(j => ({
      x: center.x + (mix(from[j].x, to[j].x, index % 1) - center.x) * spread,
      y: mix(from[j].y, to[j].y, index % 1),
    })))
    return { edges, compressed: active <= release, holding }
  }
}
