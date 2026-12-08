export const frameRelease = .175
export const loadingHold = .24
export const frameDuration = 1.46 + loadingHold
export const escapeDuration = 2.9
export const fallDelay = .115
export const fallDuration = .51
export const deflectedFall = .29

export const phases = [
  ['loading', 'Loading line', 4],
  ['enclosure', 'Hollow enclosure', frameDuration],
  ['typing', 'Name formation', 1.55],
  ['hold', 'Anticipation', .3],
  ['hinges', 'Hinged sides', 1.08],
  ['escape', 'Flexible borders and name', escapeDuration],
  ['period', 'Red period', fallDelay + fallDuration + deflectedFall],
  ['impact', 'Impact reveal', 1.1],
] as const

export const chapters = phases.map(([id, label, duration], index) => ({
  id, label, duration, start: phases.slice(0, index).reduce((sum, phase) => sum + phase[2], 0),
}))
export const duration = chapters.at(-1)!.start + chapters.at(-1)!.duration
export const phaseIndex = (time: number) => Math.max(0, chapters.filter(chapter => time >= chapter.start).length - 1)
export const defaults = { gravity: 24, rebound: .16, tension: .88, drag: 10, elasticity: 1, impact: 1 }
export type Physics = typeof defaults
export type Point = { x: number; y: number }



const step = 1 / 240
export const clamp = (n: number) => Math.max(0, Math.min(1, n))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (t: number) => {
  const x = clamp(t)
  return x * x * (3 - 2 * x)
}

export function loadProgress(seconds: number, readiness = 1) {
  if (seconds < .58) return .1 * smooth(seconds / .58)
  if (seconds < 1.08) return .1
  const elapsed = clamp((seconds - 1.08) / 2.92)
  // Integrated speed rises from rest, peaks after halfway and returns to zero at completion.
  const rhythm = mix(elapsed ** 2.5 * (3.5 - 2.5 * elapsed), elapsed ** 2.8, .25 * smooth((elapsed - .72) / .28))
  return .1 + Math.min(.9 * rhythm, .8 * clamp(readiness) + .1, readiness === 1 ? .9 : .86)
}

export function hingeSimulation(settings: Physics) {
  const samples = [0]
  let angle = .001
  let omega = 1.48
  for (let t = step; t <= 1.1; t += step) {
    omega += (settings.gravity * Math.sin(angle) - 2.8 * omega) * step
    angle += omega * step
    if (angle >= Math.PI / 2) {
      angle = Math.PI / 2
      omega *= -settings.rebound
      if (Math.abs(omega) < .12) omega = 0
    }
    samples.push(angle)
  }
  return (t: number) => {
    const index = Math.min(t / step, samples.length - 1)
    return mix(samples[Math.floor(index)], samples[Math.ceil(index)], index % 1)
  }
}

export function periodFlight(time: number, startY: number, tittleContact: Point, period: Point, size: Point, rebound: number) {
  const fall = Math.max(0, time)
  const approach = tittleContact.y - startY
  const incomingGravity = 2 * approach / fallDuration ** 2
  if (fall < fallDuration) return {
    x: tittleContact.x, y: startY + .5 * incomingGravity * fall ** 2, tittleHit: false, rotation: 0,
  }

  // The first collision redirects part of the downward momentum to the right and briefly lifts the period.
  const outgoing = -.23 * incomingGravity * fallDuration
  const fallGravity = 2 * (period.y - tittleContact.y - outgoing * deflectedFall) / deflectedFall ** 2
  const redirected = fall - fallDuration
  // A glancing contact applies an angular impulse at the edge of the period.
  const angularDrag = 3.7
  const spin = Math.min(12.5, incomingGravity * fallDuration / Math.max(1, size.x) * .24)
  const tumbling = (t: number) => spin * -Math.expm1(-angularDrag * t) / angularDrag
  const groundSupport = (rotation: number) =>
    (Math.abs(Math.cos(rotation)) - 1) * size.y / 2 + Math.abs(Math.sin(rotation)) * size.x / 2
  if (redirected < deflectedFall) {
    const u = redirected / deflectedFall
    const rotation = tumbling(redirected)
    return {
      x: mix(tittleContact.x, period.x, 1 - (1 - u) ** 2.5),
      y: tittleContact.y + outgoing * redirected + .5 * fallGravity * redirected ** 2 - groundSupport(rotation) * smooth((u - .55) / .45),
      tittleHit: true, rotation,
    }
  }

  let elapsed = redirected - deflectedFall
  const contactAngle = tumbling(deflectedFall)
  const contactSpin = spin * Math.exp(-angularDrag * deflectedFall)
  const damping = 13
  const frequency = 16
  const rotation = Math.exp(-damping * elapsed) * (contactAngle * Math.cos(frequency * elapsed)
    + (contactSpin + damping * contactAngle) / frequency * Math.sin(frequency * elapsed))
  let velocity = (outgoing + fallGravity * deflectedFall) * rebound
  while (velocity > 7) {
    const flight = 2 * velocity / fallGravity
    if (elapsed < flight) return {
      x: period.x, y: period.y - velocity * elapsed + .5 * fallGravity * elapsed ** 2 - groundSupport(rotation),
      tittleHit: true, rotation,
    }
    elapsed -= flight
    velocity *= rebound
  }
  return { x: period.x, y: period.y - groundSupport(rotation), tittleHit: true, rotation }
}
