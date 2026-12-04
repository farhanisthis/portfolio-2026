import { Vector2, Vector3 } from 'three'

export const clamp = (value: number, min = 0, max = 1) => Math.max(min, Math.min(max, value))
export const ease = (x: number) => { const t=clamp(x); return t*t*(3-2*t) }

export const contactAxes = Array.from({length: 12}, (_, index) => {
  const angle = index * Math.PI / 12
  return new Vector2(Math.cos(angle), Math.sin(angle))
})

export type Body = {
  home: Vector3
  offset: Vector2
  velocity: Vector2
  force: Vector2
  tilt: Vector3
  spin: Vector3
  torque: Vector3
  contactMin: Float64Array
  contactMax: Float64Array
  contactScale: number
  radius: number
  mass: number
  limit: number
  enabled?: boolean
  spinScale?: number
}

export type Hand = {
  active: boolean
  x: number
  y: number
  vx: number
  vy: number
  time: number
  held: number | null
  direct?: boolean
  top?: number
}

export function makeBody(mass: number): Body {
  return {
    home: new Vector3(), offset: new Vector2(), velocity: new Vector2(), force: new Vector2(),
    tilt: new Vector3(), spin: new Vector3(), torque: new Vector3(),
    contactMin: new Float64Array(contactAxes.length), contactMax: new Float64Array(contactAxes.length),
    contactScale: 1, radius: 1, mass, limit: 1.5,
  }
}

export function makeSolver(bodies: Body[]) {
  const direction = new Vector2()
  const motion = new Vector2()
  const normal = new Vector2()
  const travel = new Vector2()
  let buffer = 0
  let recentContact = -1
  let contacts = 0
  let handTime = -1
  let penetration = 0
  const inputSamples: number[] = []

  function reset() {
    for (const body of bodies) {
      body.offset.setScalar(0)
      body.velocity.setScalar(0)
      body.tilt.setScalar(0)
      body.spin.setScalar(0)
    }
    buffer = 0
  }

  function nudge(index: number, horizontal = .7) {
    const body = bodies[index]
    if (!body) return
    body.velocity.x += horizontal*3.5/Math.sqrt(body.mass)
    body.velocity.y += 1.95/Math.sqrt(body.mass)
    body.spin.z += horizontal*2.3*(body.spinScale??1)/body.mass
    body.spin.y -= horizontal*1.2/body.mass
  }

  function release(index:number, x:number, y:number){
    const body=bodies[index]
    if(!body?.enabled)return
    body.velocity.multiplyScalar(.18).add(travel.set(x,y).multiplyScalar(.67).clampLength(0,5.4))
    body.spin.z=clamp(body.spin.z + (x-.65*y)*.085*(body.spinScale??1),-2.6,2.6)
  }

  function constrain(body:Body, hand:Hand, pocketX:number,pocketY:number,progress:number){
    const px=pocketX+body.radius*.30, py=pocketY+body.radius*.25
    let x=body.home.x+body.offset.x, y=body.home.y+body.offset.y
    const ellipse=Math.hypot(x/px,y/py)
    if(progress<.76 && ellipse>0.002 && ellipse<1){
      x/=ellipse;y/=ellipse
    }
    if(hand.top!==undefined)y=Math.min(y,hand.top-body.radius*.73)
    body.offset.set(x-body.home.x,y-body.home.y)
  }

  function advance(dt: number, hand: Hand, pocketX: number, pocketY: number, progress: number, now: number) {
    const step = 1 / 140
    buffer += Math.min(.055, dt)
    let firstResponse = false

    while (buffer >= step) {
      buffer -= step
      for (let i=0; i<bodies.length; i++) {
        const b=bodies[i], heavy=Math.sqrt(b.mass)
        if(b.enabled===false)continue
        b.force.copy(b.offset).multiplyScalar(-38).addScaledVector(b.velocity,-7.5*heavy)
        b.torque.copy(b.tilt).multiplyScalar(-22).addScaledVector(b.spin,-5.4*heavy)
        if (hand.active) {
          direction.set(b.home.x+b.offset.x-hand.x,b.home.y+b.offset.y-hand.y)
          const distance=direction.length()
          if(hand.direct && hand.held===i){
            b.torque.multiplyScalar(.85)
            firstResponse=true
          }else if(hand.held===i) {
            b.force.addScaledVector(direction,-91).addScaledVector(b.velocity,-14).clampLength(0,132)
            b.torque.x += -hand.vy*.64
            b.torque.y += hand.vx*.72
            b.torque.z += (direction.x*.7-hand.vy*.31)
            firstResponse = true
          } else if (hand.held===null && distance < b.radius+.86) {
            const influence=1-distance/(b.radius+.86)
            if (distance<.001) direction.set(.7,.45)
            direction.normalize()
            b.force.addScaledVector(direction,99*influence*influence)
            motion.set(hand.vx*.9,hand.vy*.9).clampLength(0,8.5)
            b.force.addScaledVector(motion,influence*2.2)
            b.torque.x+=direction.y*7.8*influence
            b.torque.y-=direction.x*8.8*influence
            b.torque.z+=(direction.x*hand.vy-direction.y*hand.vx)*1.05*influence*(b.spinScale??1)
            firstResponse = true
          }
        }

        if (progress<.9) {
          const x=b.home.x+b.offset.x, y=b.home.y+b.offset.y
          const nx=x/(pocketX+b.radius*.24), ny=y/(pocketY+b.radius*.16)
          const inside=Math.hypot(nx,ny)
          if(inside<1 && b.offset.lengthSq()>.0005) {
            direction.set(nx,ny).normalize()
            b.force.addScaledVector(direction,(1-inside)*118*(1-progress*.65))
          }
        }
      }

      for(const b of bodies){
        if(b.enabled===false)continue
        const held=b===bodies[hand.held??-1]
        if(held&&hand.direct){
          travel.set(hand.x-b.home.x-b.offset.x,hand.y-b.home.y-b.offset.y).clampLength(0,.228)
          b.offset.add(travel)
          b.velocity.copy(travel).multiplyScalar(1/step).clampLength(0,9.2)
        }else{
          b.velocity.addScaledVector(b.force,step/b.mass).clampLength(0,8)
          b.offset.addScaledVector(b.velocity,step)
        }
        const limit = held ? b.limit * (hand.direct?2.15:1.65) : b.limit
        if(b.offset.lengthSq()>limit*limit){
          b.offset.setLength(limit)
          const outward=b.velocity.dot(b.offset)/(limit*limit)
          if(outward>0) b.velocity.addScaledVector(b.offset,-outward*.88)
        }
        b.spin.addScaledVector(b.torque,step/(.65+.35*b.mass)).clampLength(0,3.8)
        b.tilt.addScaledVector(b.spin,step).clampLength(0,.61)
        if(b.offset.lengthSq()+b.velocity.lengthSq()+b.tilt.lengthSq()+b.spin.lengthSq()<.000003) {
          b.offset.setScalar(0);b.velocity.setScalar(0);b.tilt.setScalar(0);b.spin.setScalar(0)
        }
        if(held&&hand.direct)constrain(b,hand,pocketX,pocketY,progress)
      }
      if(hand.direct&&hand.held!==null)separate(now,4,false)
    }
    if(firstResponse && handTime!==hand.time){
      handTime=hand.time
      const latency=performance.now()-hand.time
      if(latency>=0&&latency<125){
        inputSamples.push(latency)
        if(inputSamples.length>1024) inputSamples.shift()
      }
    }
    return bodies.some(b=>b.offset.lengthSq()+b.velocity.lengthSq()+b.tilt.lengthSq()+b.spin.lengthSq()>.000002)
  }

  // Find the shortest separating translation between the projected convex footprints.
  function overlap(a: Body, b: Body) {
    motion.copy(b.offset).multiplyScalar(b.contactScale).addScaledVector(a.offset,-a.contactScale)
    let least = Infinity
    for (let i=0; i<contactAxes.length; i++) {
      const axis = contactAxes[i]
      const shift = motion.dot(axis)
      const forward = a.contactMax[i] - b.contactMin[i] - shift
      const backward = b.contactMax[i] + shift - a.contactMin[i]
      if (forward <= 0 || backward <= 0) return 0
      const depth = Math.min(forward,backward)
      if (depth < least) {
        least = depth
        normal.copy(axis).multiplyScalar(forward <= backward ? 1 : -1)
      }
    }
    return least
  }

  function separate(now: number, passes=12, measure=true) {
    // Revisiting all pairs propagates pushes through groups before the frame is drawn.
    for (let pass=0; pass<passes; pass++) {
      let corrected = false
      for (let i=0; i<bodies.length-1; i++) for (let j=i+1; j<bodies.length; j++) {
        const a = bodies[i], b = bodies[j]
        if(a.enabled===false||b.enabled===false)continue
        const depth = overlap(a,b)
        if (depth <= .0005) continue
        const inverseA = 1/a.mass, inverseB = 1/b.mass
        const weight = inverseA+inverseB
        a.offset.addScaledVector(normal,-depth*inverseA/(weight*a.contactScale))
        b.offset.addScaledVector(normal,depth*inverseB/(weight*b.contactScale))
        corrected = true
        const approach = motion.copy(b.velocity).multiplyScalar(b.contactScale)
          .addScaledVector(a.velocity,-a.contactScale).dot(normal)
        if (approach < 0) {
          const bounce = approach < -.45 ? 1.12 : 1
          const impulse = -approach*bounce/weight
          a.velocity.addScaledVector(normal,-impulse*inverseA/a.contactScale)
          b.velocity.addScaledVector(normal,impulse*inverseB/b.contactScale)
          if (approach < -.45) {
            a.spin.z -= impulse*.22*inverseA*(a.spinScale??1)
            b.spin.z += impulse*.22*inverseB*(b.spinScale??1)
          }
        }
        if (now-recentContact>42) {contacts++;recentContact=now}
      }
      if (!corrected) break
    }
    if(!measure)return
    penetration = 0
    for (let i=0; i<bodies.length-1; i++) for (let j=i+1; j<bodies.length; j++) {
      if(bodies[i].enabled===false||bodies[j].enabled===false)continue
      penetration = Math.max(penetration, overlap(bodies[i],bodies[j]))
    }
  }

  return {bodies,reset,nudge,release,advance,separate,inputSamples,
    get contacts(){return contacts}, get penetration(){return penetration}}
}
