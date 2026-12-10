import { createTechnologyRamp } from './technology-ramp'

type Bounds = { left: number; right: number; top: number; bottom: number }
const clamp = (x: number) => Math.max(0, Math.min(1, x))
const mix = (a: number, b: number, p: number) => a + (b - a) * p
const ease = (x: number) => { const p = clamp(x); return p * p * (3 - 2 * p) }
export const techReverseDuration = 520
const contactDuration = .28
const ruleRecovery = .84
const periodRecovery = .52
function cameraClock(time: number) {
  // Integrate a smooth velocity ramp on either side of the tracking segment.
  const start = .15, end = .12
  const area = 1-(start+end)/2
  const ramp = (u:number, span:number) => {
    const p = u/span
    return span*p**3*(1-.5*p)/area
  }
  if (time < start) return ramp(time,start)
  if (time > 1-end) return 1-ramp(1-time,end)
  return (time-start/2)/area
}

// These partitions clip the actual SVG artwork. Launch fragments retain each mark's structure.
const assembly: Record<string, { axis: 'x' | 'y' | 'diagonal'; cuts: number[]; turn: number }> = {
  html5: { axis: 'x', cuts: [.33, .66], turn: .27 },
  css3: { axis: 'y', cuts: [.28, .58], turn: -.20 },
  javascript: { axis: 'diagonal', cuts: [.37, .67], turn: .19 },
  react: { axis: 'y', cuts: [.32, .65], turn: .48 },
  tailwindcss: { axis: 'y', cuts: [.50], turn: -.34 },
  nodejs: { axis: 'diagonal', cuts: [.35, .62], turn: .24 },
  express: { axis: 'x', cuts: [.28, .55, .78], turn: .09 },
  mongodb: { axis: 'x', cuts: [.46, .54], turn: -.26 },
  python: { axis: 'y', cuts: [.49], turn: .36 },
  c: { axis: 'diagonal', cuts: [.34, .68], turn: -.19 },
  cplusplus: { axis: 'x', cuts: [.29, .68], turn: .18 },
  git: { axis: 'diagonal', cuts: [.33, .64], turn: .23 },
  github: { axis: 'y', cuts: [.28, .68], turn: -.17 },
}

// Path groups follow the source artwork’s paint order: base, facets and internal marks.
const layers: Record<string, number[][]> = {
  html5: [[0], [1], [2,3]],
  css3: [[0], [1], [2,3,4,5]],
  javascript: [[0], [1]],
  tailwindcss: [[0], [1]],
  nodejs: [[0], [1], [2]],
  express: [[1], [0]],
  mongodb: [[0,2,3,4], [1,5,6,7], [8,9,10,11,12,13,14,15]],
  python: [[0], [1], [2]],
  cplusplus: [[0], [1,2], [3]],
  github: [[0], [1]],
}
const brandLayers = new Map<string, Promise<HTMLImageElement[]>>()

function loadBrandLayers(brand: string, url: string) {
  const existing = brandLayers.get(brand)
  if (existing) return existing
  const parts = fetch(url).then(async response => {
    if (!response.ok) return []
    const svg = new DOMParser().parseFromString(await response.text(),'image/svg+xml').documentElement
    if (brand === 'tailwindcss' || brand === 'express') {
      const first = svg.querySelector('path')!
      const [upper,lower] = first.getAttribute('d')!.split('zM')
      const second = first.cloneNode() as SVGPathElement
      first.setAttribute('d',upper + 'z')
      second.setAttribute('d','M' + lower)
      first.after(second)
    }
    return Promise.all(layers[brand].map(async group => {
      const part = svg.cloneNode(true) as SVGSVGElement
      part.querySelectorAll('path').forEach((path,index) => { if (!group.includes(index)) path.remove() })
      part.setAttribute('width','128')
      part.setAttribute('height','128')
      const image = new Image()
      image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(part))
      await image.decode()
      return image
    }))
  }).catch(() => [])
  brandLayers.set(brand,parts)
  return parts
}

function brandingClip(context: CanvasRenderingContext2D, axis: string, from: number, to: number) {
  context.beginPath()
  if (axis === 'diagonal') {
    context.moveTo(2 * from + .5, -1)
    context.lineTo(2 * to + .5, -1)
    context.lineTo(2 * to - 1.5, 1)
    context.lineTo(2 * from - 1.5, 1)
    context.closePath()
  } else if (axis === 'x') context.rect(from - .5, -.5, to - from + .003, 1)
  else context.rect(-.5, from - .5, 1, to - from + .003)
  context.clip()
}

export function createTechnologyMotion(stage: HTMLElement, about: HTMLElement, chapter: HTMLElement, canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const rect = stage.getBoundingClientRect()
  const width = rect.width, height = rect.height
  const density = Math.min(2, devicePixelRatio || 1)
  canvas.width = Math.round(width * density)
  canvas.height = Math.round(height * density)
  const read = (node: Element): Bounds => {
    const box = node.getBoundingClientRect()
    return { left: box.left - rect.left, right: box.right - rect.left, top: box.top - rect.top, bottom: box.bottom - rect.top }
  }
  const intro = chapter.querySelector<HTMLElement>('.technology-intro')!
  const oldPeriod = about.querySelector<HTMLElement>('.about-period')!
  const oldDivider = about.querySelector<HTMLElement>('.about-education')!
  const divider = read(oldDivider)
  const dividerColor = getComputedStyle(oldDivider).borderInlineStartColor
  const newPeriod = intro.querySelector<HTMLElement>('.about-period')!
  const periodColor = getComputedStyle(oldPeriod).backgroundColor
  const periodFrom = read(oldPeriod), periodTo = read(newPeriod)
  const rule = chapter.querySelector<HTMLElement>('.technology-impact-rule')!
  const surface = read(rule)
  const ruleWidth = surface.right - surface.left
  const fromSize = periodFrom.right - periodFrom.left, toSize = periodTo.right - periodTo.left
  const radius = fromSize / 2
  const center = (box: Bounds) => ({ x:(box.left + box.right) / 2, y:(box.top + box.bottom) / 2 })
  const origin = center(periodFrom), destination = center(periodTo)
  const pivot = { x:divider.left+.5,y:divider.bottom }
  const biography = [...about.querySelectorAll('.about-biography p')].flatMap(paragraph => {
    const range = document.createRange()
    range.selectNodeContents(paragraph)
    return [...range.getClientRects()]
  })
  const clearanceAngle = Math.min(...biography.filter(line => line.right-rect.left > origin.x-radius).map(line =>
    Math.atan2(pivot.x-(line.right-rect.left)-radius,pivot.y-(line.top-rect.top)+4)))
  const springEnd = surface.left+ruleWidth*.15
  const ramp = createTechnologyRamp(pivot,divider.bottom-divider.top,origin,radius+.5,surface.top-radius+height,clearanceAngle,surface.left+ruleWidth*.12)
  const techImpact = ramp.impact, techLanding = techImpact+1.47
  const reverseLaunch = techImpact+contactDuration
  const techDuration = (techLanding+periodRecovery)*1000
  const contact = { x:ramp.landingX,y:surface.top-radius }
  const fallDuration = techImpact-ramp.release
  const fallDistance = contact.y+height-ramp.exit.y
  const chapterProgress = (time:number) => {
    const progress = clamp((time-ramp.release)/fallDuration)
    if (progress === 0 || progress === 1) return progress
    const trackedTime = cameraClock(progress)
    const trackedPosition = ramp.ball(ramp.release+trackedTime*fallDuration).y-ramp.exit.y
    return mix(trackedTime,trackedPosition/fallDistance,.68)
  }
  const reboundDuration = techLanding-reverseLaunch
  const launchX = .27*(destination.x-contact.x)/reboundDuration
  const springFrequency = Math.PI/contactDuration
  const springDamping = 1.3
  const springLoad = Math.min(.74*ramp.impactVelocity.y,185)
  const launchY = -springLoad*Math.exp(-springDamping*contactDuration)
  const waveDistance = (x: number,y: number) => Math.hypot((x - contact.x) * .25,y - surface.top)
  const groups = [...chapter.querySelectorAll<HTMLElement>('.technology-group')]
  const icons = [...chapter.querySelectorAll<HTMLElement>('[data-technology]')].map((node, index) => {
    const image = node.querySelector('img')!
    const label = node.querySelector('span')!
    const box = read(image)
    const brand = node.dataset.technology!
    const target = center(box)
    const mark = { image, label, box, brand, profile:assembly[brand], filter:getComputedStyle(image).filter, index, target,
      distance:waveDistance(target.x,target.y), parts:[] as HTMLImageElement[] }
    if (layers[brand]) void loadBrandLayers(brand,image.src).then(parts => { mark.parts = parts })
    return mark
  })
  const firstDistance = Math.min(...icons.slice(0,5).map(icon => icon.distance))
  const waveSpeed = height * .86

  function deflection(x: number, age: number) {
    if (age <= 0 || age >= ruleRecovery || x <= surface.left || x >= springEnd) return 0
    const shape = x < contact.x
      ? ease((x-surface.left)/(contact.x-surface.left))
      : ease((springEnd-x)/(springEnd-contact.x))
    if (age <= contactDuration) {
      return shape * springLoad/springFrequency*Math.exp(-springDamping*age)*Math.sin(springFrequency*age)
    }
    const recovery = age-contactDuration
    return shape * launchY*recovery*Math.exp(-16*recovery)*ease((ruleRecovery-age)/.18)
  }

  function drawRule(age: number) {
    const springWidth = springEnd-surface.left
    const segments = Math.ceil(springWidth/2)
    // The rule beyond the spring keeps its original position and colour.
    ctx!.beginPath()
    ctx!.moveTo(springEnd,surface.top+.5)
    ctx!.lineTo(surface.right,surface.top+.5)
    ctx!.strokeStyle = '#373737'
    ctx!.lineWidth = 1
    ctx!.stroke()
    ctx!.beginPath()
    for (let i = 0; i <= segments; i++) {
      const x = surface.left+springWidth*i/segments
      const y = surface.top + .5 + deflection(x,age)
      if (i === 0) ctx!.moveTo(x,y)
      else ctx!.lineTo(x,y)
    }
    const tone = Math.round(55+26*clamp(Math.abs(deflection(contact.x,age))/14))
    ctx!.strokeStyle = 'rgb(' + tone + ' ' + tone + ' ' + tone + ')'
    ctx!.lineWidth = 1
    ctx!.stroke()
  }

  function drawRamp(time: number, chapterOffset: number) {
    if (chapterOffset >= height) return
    const rod = ramp.rod(time)
    ctx!.beginPath()
    ctx!.moveTo(rod.tip.x,rod.tip.y-chapterOffset)
    ctx!.lineTo(pivot.x,pivot.y-chapterOffset)
    // The raised stop touches the rod only at its limiting angle.
    const stopHeight = 9
    const stopY = pivot.y-stopHeight-chapterOffset
    const stopX = pivot.x-Math.tan(ramp.angle)*stopHeight
    ctx!.moveTo(stopX,stopY)
    ctx!.lineTo(stopX-4,stopY)
    ctx!.lineTo(stopX-4,pivot.y+4-chapterOffset)
    ctx!.lineTo(pivot.x,pivot.y+4-chapterOffset)
    ctx!.lineTo(pivot.x,pivot.y-chapterOffset)
    ctx!.lineWidth = 1
    const contrast = ease(time/.35)
    ctx!.strokeStyle = 'color-mix(in srgb, ' + dividerColor + ', #8b837a ' + 100*.56*contrast + '%)'
    ctx!.stroke()
  }

  function ballPose(time: number) {
    const age = time - techImpact
    if (age < 0) {
      const pos = ramp.ball(time)
      const round = ease((time-ramp.firstImpact)/(ramp.settled-ramp.firstImpact+.12))
      const t = clamp((time-ramp.rampContact)/.14)
      const squash = radius*.27*Math.sin(Math.PI*t)*(1-t)
      return { x:pos.x-ramp.tangent.y*squash,y:pos.y+ramp.tangent.x*squash-height*chapterProgress(time),
        w:radius+squash*.57,h:radius-squash,round,tilt:Math.PI/2-ramp.angle }
    }
    if (time <= reverseLaunch) {
      const p = clamp(age / contactDuration)
      const squash = radius * .43 * Math.sin(Math.PI * p) * (1.28-.56*p)
      const x = contact.x+contactDuration*p*(1-p)*(ramp.impactVelocity.x*(1-p)-launchX*p)
      return { x,y:surface.top + deflection(x,age) - radius + squash, w:radius + squash * .69, h:radius - squash, round:1 }
    }
    if (time < techLanding) {
      const elapsed = time-reverseLaunch
      const p = elapsed/reboundDuration
      const size = mix(radius,toSize / 2,p)
      const releaseY = contact.y
      const gravity = 2*(destination.y-releaseY-launchY*reboundDuration)/reboundDuration**2
      const x = mix(contact.x,destination.x,ease(p))+launchX*elapsed*(1-p)**2
      return { x,y:releaseY+launchY*elapsed+.5*gravity*elapsed**2,w:size,h:size,round:1 }
    }
    const p = clamp((time - techLanding) / periodRecovery)
    const size = toSize / 2
    const squash = Math.sin(Math.PI * p) * (1 - p) ** 2 * size * .38
    return { x:destination.x,y:destination.y + squash,w:size+squash*.54,h:size-squash,round:1-ease(p) }
  }

  function paintPeriod(pose: ReturnType<typeof ballPose>) {
    const { x,y,w,h,round } = pose
    ctx!.save()
    ctx!.translate(x,y)
    if ('tilt' in pose && Math.abs(w-h)>.001) ctx!.rotate(pose.tilt!)
    ctx!.beginPath()
    ctx!.roundRect(-w,-h,2*w,2*h,Math.min(w,h)*round)
    ctx!.fillStyle = periodColor
    ctx!.fill()
    ctx!.restore()
  }
  function drawIcons(time: number, only?: string) {
    for (const { image, label, box, brand, profile, filter, index, parts, target, distance } of icons) {
      const { x,y } = target
      if (only && only !== brand) {
        image.style.visibility = 'hidden'
        label.style.clipPath = 'inset(100%)'
        continue
      }
      const w = box.right - box.left, h = box.bottom - box.top
      const delay = techImpact + Math.max(0,distance-firstDistance) / waveSpeed
      const duration = .97 + (index % 3) * .065
      const u = clamp((time - delay) / duration)
      image.style.visibility = u >= 1 ? '' : 'hidden'
      label.style.clipPath = u >= 1 ? '' : 'inset(0 0 ' + 100 * (1 - ease((u - .74) / .26)) + '% 0)'
      if (time < delay || u >= 1 || !image.complete || !image.naturalWidth) continue
      // Gather each mark from its own grid cell. The approach bends as its remaining distance decays.
      const approach = (1 - u) ** 2.65
      const direction = index % 2 === 0 ? -1 : 1
      const offsetX = direction * (21 + (index % 4) * 8) * approach
      const offsetY = (20 + (index % 3) * 6) * approach
      const lift = Math.sin(Math.PI * u) * approach * 26
      const size = mix(.48, 1, ease(u / .85))
      const assembled = ease((u - .13) / .69)
      const color = ease((u - .43) / .51)
      const pieces = [0, ...profile.cuts, 1]
      ctx!.save()
      ctx!.translate(x + offsetX, y + offsetY - lift)
      ctx!.rotate(profile.turn * approach)
      ctx!.filter = (filter === 'none' ? '' : filter + ' ') + 'grayscale(' + (1 - color) + ')'
      if (brand === 'git' && assembled < .98) {
        // The branch skeleton becomes a set of apertures through the exact diamond SVG.
        ctx!.save()
        ctx!.scale(w*size/128,h*size/128)
        ctx!.translate(-64,-64)
        ctx!.beginPath()
        const diamond = 91 * ease((assembled - .46) / .51)
        ctx!.moveTo(64,64-diamond)
        ctx!.lineTo(64+diamond,64)
        ctx!.lineTo(64,64+diamond)
        ctx!.lineTo(64-diamond,64)
        ctx!.closePath()
        for (const joint of [{ x:64,y:38 },{ x:91,y:64 },{ x:64,y:90 }]) {
          const spread = 5 + 11 * assembled
          ctx!.moveTo(joint.x + spread,joint.y)
          ctx!.arc(joint.x,joint.y,spread,0,Math.PI*2)
        }
        ctx!.clip()
        ctx!.drawImage(image,0,0,128,128)
        ctx!.restore()
        ctx!.restore()
        continue
      }
      if (brand === 'react' && assembled < .97) {
        // Three orbital strokes wind into their intersections before the original SVG takes over.
        ctx!.save()
        ctx!.scale(w * size / 128, h * size / 128)
        ctx!.filter = 'grayscale(' + (1 - color) + ')'
        ctx!.strokeStyle = '#61dafb'
        ctx!.lineWidth = mix(2,5.5,assembled)
        for (let ring = 0; ring < 3; ring++) {
          ctx!.beginPath()
          const angle = ring * Math.PI / 3 + (1 - assembled) * (ring - 1) * .6
          ctx!.ellipse(0,0,60,mix(11,23,assembled),angle,-Math.PI / 2,-Math.PI / 2 + Math.PI * 2 * mix(.24,1,assembled))
          ctx!.stroke()
        }
        if (assembled > .27) {
          ctx!.beginPath()
          ctx!.arc(0,0,11.4 * ease((assembled - .27) / .55),0,Math.PI * 2)
          ctx!.fillStyle = '#61dafb'
          ctx!.fill()
        }
        ctx!.restore()
        ctx!.restore()
        continue
      }
      if (parts.length) {
        if (brand === 'mongodb') {
          ctx!.beginPath()
          ctx!.moveTo(0,h*size*.38)
          ctx!.quadraticCurveTo(-w*.025,0,0,-h*size*.42)
          ctx!.strokeStyle = 'rgb(144 148 134 / ' + (1 - assembled) + ')'
          ctx!.lineWidth = 1.15
          ctx!.stroke()
        }
        for (const [i, part] of parts.entries()) {
          const formation = ease((u - .12 - i * .055) / .63)
          const offset = (i - (parts.length - 1) / 2) * (1 - formation)
          ctx!.save()
          ctx!.translate(offset * w * .42, offset * h * (brand === 'express' ? .12 : .52))
          ctx!.rotate(offset * profile.turn)
          const scale = size * (1 - (1 - formation) * .18 * i)
          const spread = brand === 'mongodb' && i < 2 ? mix(.12,1,formation) : 1
          ctx!.drawImage(part,-w * scale * spread / 2,-h * scale / 2,w * scale * spread,h * scale)
          ctx!.restore()
        }
        ctx!.restore()
        continue
      }
      for (let i = 1; i < pieces.length; i++) {
        const offset = (i - (pieces.length) / 2) * (1 - assembled)
        ctx!.save()
        ctx!.translate(offset * w * .30 * u, offset * h * .40 * u)
        ctx!.rotate(offset * profile.turn)
        ctx!.scale(w * size, h * size)
        brandingClip(ctx!, profile.axis, pieces[i - 1], pieces[i])
        // SVG intrinsic proportions are fitted exactly as in the final object-fit:contain frame.
        const ratio = image.naturalWidth / image.naturalHeight
        const imageWidth = Math.min(1, ratio * h / w)
        const imageHeight = Math.min(1, w / h / ratio)
        ctx!.drawImage(image, -imageWidth / 2, -imageHeight / 2, imageWidth, imageHeight)
        ctx!.restore()
      }
      ctx!.restore()
    }
  }

  function reset(landed: boolean) {
    canvas.hidden = true
    about.style.visibility = landed ? 'hidden' : ''
    chapter.style.visibility = landed ? '' : 'hidden'
    chapter.style.pointerEvents = ''
    chapter.style.translate = ''
    about.style.translate = ''
    oldPeriod.style.opacity = ''
    oldDivider.style.borderInlineStartColor = ''
    newPeriod.style.opacity = ''
    rule.style.visibility = ''
    for (const group of groups) {
      group.style.borderTopColor = ''
      group.querySelector<HTMLElement>('h3')!.style.clipPath = ''
    }
    for (const { image,label } of icons) { image.style.visibility = ''; label.style.clipPath = '' }
  }

  function draw(seconds: number, reverse = false, review?: { brand?:string; trajectory?:boolean }) {
    if (seconds <= 0) { reset(false); return }
    if (seconds >= techDuration / 1000 && !review?.brand) { reset(true); return }

    const handoff = reverse ? clamp(seconds / (techDuration / 1000)) : chapterProgress(seconds)
    const guides = reverse ? 1 : chapterProgress(seconds)
    // The two chapters occupy adjacent viewport-height positions for the entire handoff.
    about.style.visibility = handoff === 1 ? 'hidden' : ''
    about.style.translate = '0 ' + (-height * handoff) + 'px'
    chapter.style.visibility = ''
    chapter.style.translate = '0 ' + height * (1 - handoff) + 'px'
    chapter.style.pointerEvents = 'none'
    canvas.hidden = false
    oldPeriod.style.opacity = '0'
    oldDivider.style.borderInlineStartColor = reverse ? '' : 'transparent'
    newPeriod.style.opacity = '0'

    for (const group of groups) {
      group.style.borderTopColor = 'rgb(55 55 55 / ' + guides + ')'
      group.querySelector<HTMLElement>('h3')!.style.clipPath = 'inset(0 ' + 100 * (1 - guides) + '% 0 0)'
    }
    ctx!.setTransform(density,0,0,density,0,0)
    ctx!.clearRect(0,0,width,height)
    if (reverse) {
      rule.style.visibility = ''
      for (const { image,label } of icons) { image.style.visibility = ''; label.style.clipPath = '' }
      const size = mix(radius,toSize / 2,handoff)
      paintPeriod({ x:mix(origin.x,destination.x,handoff),y:mix(origin.y,destination.y,handoff),w:size,h:size,round:0 })
    } else {
      const age = seconds - techImpact
      drawRamp(seconds,height*handoff)
      rule.style.visibility = age >= 0 && age < ruleRecovery ? 'hidden' : ''
      if (age >= 0 && age < ruleRecovery) drawRule(age)
      drawIcons(seconds,review?.brand)
      if (review?.trajectory) {
        ctx!.beginPath()
        for (let i = 0; i <= 160; i++) {
          const pose = ballPose(i * techLanding / 160)
          if (i) ctx!.lineTo(pose.x,pose.y)
          else ctx!.moveTo(pose.x,pose.y)
        }
        ctx!.strokeStyle = '#82c8ad'
        ctx!.setLineDash([4,5])
        ctx!.stroke()
        ctx!.setLineDash([])
        ctx!.strokeRect(contact.x-radius,surface.top-2*radius,radius*2,radius*2)
      }
      paintPeriod(ballPose(seconds))
    }
  }
  return { draw, reset, duration:techDuration, timings:{ fall:ramp.firstImpact, settle:ramp.settled, roll:ramp.rampContact, release:ramp.release, impact:techImpact, rebound:reverseLaunch, landing:techLanding }, inspect: (seconds: number) => ({
    pose:ballPose(seconds), surface, contact, deflection:deflection(contact.x,seconds-techImpact),
    springEnd, ruleFlex: [surface.left,(springEnd+surface.right)/2,surface.right].map(x=>deflection(x,seconds-techImpact)),
    rod:ramp.rod(seconds), active:icons.filter(icon => seconds >= techImpact + Math.max(0,icon.distance - firstDistance) / waveSpeed).map(icon => icon.brand),
  }) }
}
