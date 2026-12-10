type Point = { x:number; y:number }
const step = 1 / 480
const gravity = 1300

export function createTechnologyRamp(pivot: Point, length: number, period: Point, radius: number, fallDistance: number, clearanceAngle: number, landingXTarget: number) {
  // The stop uses the period's tangent unless the slope crosses a rendered line of biography text.
  const dx = pivot.x - period.x
  const dy = pivot.y - period.y
  const angle = Math.min(clearanceAngle,Math.atan2(dx,dy) + Math.asin(radius / Math.hypot(dx,dy)))
  const tangent = { x:Math.sin(angle), y:Math.cos(angle) }
  const projected = dx*tangent.x + dy*tangent.y
  const run = Math.min(projected,length)
  const onRamp = {
    x:pivot.x-run*tangent.x+radius*tangent.y,
    y:pivot.y-run*tangent.y-radius*tangent.x,
  }
  const inertia = length*length/3 // per unit mass, about one end
  const poses = [0]
  let rotation = 0, angularVelocity = .18, impacts = 0
  let firstImpact = 0
  for (let i = 1; i <= 1440; i++) {
    const torque = gravity*length/2*Math.sin(rotation)
    angularVelocity += (torque/inertia-angularVelocity*.32)*step
    rotation += angularVelocity*step
    if (rotation >= angle) {
      if (impacts === 0) firstImpact = i*step
      rotation = angle
      angularVelocity *= -.17
      impacts++
      if (impacts >= 3 || Math.abs(angularVelocity) < .04) {
        poses.push(angle)
        break
      }
    }
    poses.push(rotation)
  }
  const settled = (poses.length-1)*step
  const acceleration = gravity*(5/7)*(tangent.y-.045*tangent.x)
  const gap = Math.hypot(onRamp.x-period.x,onRamp.y-period.y)
  const entryApex = Math.min(period.y,onRamp.y)-Math.min(34,20+gap*.16)
  const entryRise = Math.sqrt(2*(period.y-entryApex)/gravity)
  const entryFall = Math.sqrt(2*(onRamp.y-entryApex)/gravity)
  const entryDuration = entryRise+entryFall
  const rampContact = settled+entryDuration
  const entryVx = (onRamp.x-period.x)/entryDuration
  const entryVy = gravity*entryFall
  // The inelastic landing absorbs normal momentum and friction starts the rotation.
  const rollSpeed = Math.max(0,.44*(entryVx*tangent.x+entryVy*tangent.y))
  const rollDuration = 2*run/(rollSpeed+Math.sqrt(rollSpeed**2+2*acceleration*run))
  const release = rampContact+rollDuration
  const velocity = rollSpeed+acceleration*rollDuration
  const exit = { x:pivot.x+radius*tangent.y,y:pivot.y-radius*tangent.x }
  const vx = velocity*tangent.x, vy = velocity*tangent.y
  const drop = Math.max(0,fallDistance-exit.y)
  // The dot retains its launch velocity. Air resistance dissipates its horizontal
  // momentum and keeps the longer fall within the measured width of the stack.
  const drag = Math.max(.8,1.27*(vy+.5*gravity)/Math.max(1,drop))
  const terminal = gravity/drag
  const travel = (s:number) => -Math.expm1(-drag*s)/drag
  const fallen = (s:number) => terminal*s+(vy-terminal)*travel(s)
  let lower = 0, upper = 3
  for (let i = 0; i < 36; i++) {
    const mid = (lower+upper)/2
    if (fallen(mid) < drop) lower = mid
    else upper = mid
  }
  const flight = (lower+upper)/2
  const impact = release+flight
  // Preserve the tangent velocity at the lip and dissipate horizontal momentum
  // over the gap so the dot reaches the flexible section near the divider.
  const targetTravel = Math.max(1,landingXTarget-exit.x)
  let weakDrag = 0, strongDrag = Math.max(1,vx/targetTravel)
  for (let i = 0; i < 32; i++) {
    const mid = (weakDrag+strongDrag)/2
    if (vx*-Math.expm1(-mid*flight)/mid > targetTravel) weakDrag = mid
    else strongDrag = mid
  }
  const lateralDrag = (weakDrag+strongDrag)/2
  const lateralTravel = (s:number) => -Math.expm1(-lateralDrag*s)/lateralDrag
  const landingX = exit.x+vx*lateralTravel(flight)
  const impactVelocity = { x:vx*Math.exp(-lateralDrag*flight),y:terminal+(vy-terminal)*Math.exp(-drag*flight) }

  function rod(time: number) {
    const index = Math.min(poses.length-1,Math.max(0,time/step))
    const start = Math.floor(index), end = Math.min(poses.length-1,start+1)
    const current = poses[start]+(poses[end]-poses[start])*(index-start)
    return { tip:{ x:pivot.x-length*Math.sin(current), y:pivot.y-length*Math.cos(current) }, pivot, angle:current }
  }

  function ball(time: number) {
    if (time <= settled) return period
    if (time < rampContact) {
      const elapsed = time-settled
      return { x:period.x+entryVx*elapsed,y:entryApex+.5*gravity*(elapsed-entryRise)**2 }
    }
    const t = Math.min(time-rampContact,rollDuration)
    const airborne = Math.max(0,time-release)
    const distance = rollSpeed*t+.5*acceleration*t*t
    return {
      x:onRamp.x+distance*tangent.x+vx*lateralTravel(airborne),
      y:onRamp.y+distance*tangent.y+fallen(airborne),
    }
  }

  return { rod, ball, angle, firstImpact, settled, rampContact, release, impact, landingX, exit, tangent, impactVelocity }
}
