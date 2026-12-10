import { createTechnologyMotion, techReverseDuration } from './technology-motion'

const sequence = document.querySelector<HTMLElement>('.intro-sequence')!
const stage = sequence.querySelector<HTMLElement>('.intro-stage')!
const sheet = sequence.querySelector<HTMLElement>('.intro-sheet')!
const about = sequence.querySelector<HTMLElement>('.about-chapter')!
const stop = sequence.querySelector<HTMLElement>('.about-stop')!
const technology = document.querySelector<HTMLElement>('.technologies-chapter')!
const technologyStop = sequence.querySelector<HTMLElement>('.technology-stop')!
const technologyCanvas = sequence.querySelector<HTMLCanvasElement>('.technology-motion-layer')!
const name = document.querySelector<HTMLElement>('#name')!
const introPeriod = name.querySelector<HTMLElement>('span:last-child')!
const aboutPeriod = sequence.querySelector<HTMLElement>('.about-period')!
const dot = sequence.querySelector<HTMLElement>('.about-moving-period')!
const ink = sequence.querySelector<HTMLCanvasElement>('.about-ink')!
const ctx = ink.getContext('2d')
const root = document.documentElement
const motion = matchMedia('(min-width:701px) and (prefers-reduced-motion:no-preference)')
const reviewTechnologyChoreography = import.meta.env.DEV && new URLSearchParams(location.search).get('review') === 'technology-motion'

type Point = { x: number; y: number }

export const aboutPhases = [0, .17, .38, .72, 1] as const
const [, rollEnd, firstHit, secondHit] = aboutPhases
const clamp = (x: number) => Math.min(1, Math.max(0, x))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t) }

let model: ReturnType<typeof measure> | undefined
let tech: ReturnType<typeof createTechnologyMotion>
let playingTechnology = false
let lastCommittedWheel = 0
let onwardScroll = 0
let frame = 0
let renderedProgress = 0
let preparationFrameTime = 0
let measureFrame = 0
let alignedStaticTechnologyLink = false

function measure() {
  const bounds = stage.getBoundingClientRect()
  const width = bounds.width
  const height = bounds.height
  const dpr = Math.min(2, devicePixelRatio || 1)
  const period = aboutPeriod.getBoundingClientRect()
  const target = { x: period.x - bounds.x + period.width / 2, y: period.y - bounds.y + period.height / 2 }
  const nameStyle = getComputedStyle(name)
  ctx!.font = nameStyle.fontWeight + ' ' + nameStyle.fontSize + ' ' + nameStyle.fontFamily
  const periodInk = ctx!.measureText('.')
  const mark = document.createElement('span')
  mark.style.cssText = 'display:inline-block;width:0;height:0'
  name.append(mark)
  const baseline = mark.getBoundingClientRect().bottom
  mark.remove()
  const sourceRect = introPeriod.getBoundingClientRect()
  const sourceSize = { x: periodInk.actualBoundingBoxRight + periodInk.actualBoundingBoxLeft, y: periodInk.actualBoundingBoxAscent + periodInk.actualBoundingBoxDescent }
  const source = { x: sourceRect.left - bounds.left + (periodInk.actualBoundingBoxRight - periodInk.actualBoundingBoxLeft) / 2,
    y: baseline - bounds.top + (periodInk.actualBoundingBoxDescent - periodInk.actualBoundingBoxAscent) / 2 }
  const radius = Math.min(sourceSize.x, sourceSize.y) / 2
  const inkGroups = [...about.querySelectorAll<HTMLElement>('[data-about-ink]')].map(element => {
    const range = document.createRange()
    range.selectNodeContents(element)
    const origin = element.getBoundingClientRect()
    const color = getComputedStyle(element).color
    const lines = [...range.getClientRects()].filter(box => box.width > 0).map(box => {
      const x = box.x - bounds.x, y = box.y - bounds.y
      return { x, y, localX: box.x - origin.x, localY: box.y - origin.y, width: box.width, height: box.height, color,
        arrival: Math.min(.066, Math.hypot(x - target.x, y - target.y) / Math.max(width, height) * .092) }
    })
    return { element, lines }
  })
  const lines = inkGroups.flatMap(group => group.lines)
  const nearest = Math.min(...lines.map(line => line.arrival))
  for (const line of lines) line.arrival -= nearest
  ink.width = Math.round(width * dpr)
  ink.height = Math.round(height * dpr)
  const roll = Math.min(125, width * .135)
  const horizontalSpeed = 2 * Math.min(25, width * .023) / rollEnd
  const ground = height - radius
  return { width, height, dpr, source, sourceSize, target, targetSize: period.width, radius, inkGroups, roll, horizontalSpeed, ground,
    impactX: source.x + roll + horizontalSpeed * (firstHit - rollEnd) }
}

function ball(p: number, m: NonNullable<typeof model>, reverse: boolean) {
  const { source, sourceSize, ground, radius, target, targetSize, roll, horizontalSpeed, impactX } = m
  const round = ease(p / .085)
  let position: Point
  if (p <= rollEnd) {
    const u = p / rollEnd
    // Match the falling velocity at the ledge without sending the period farther sideways in free fall.
    const displacement = roll * ease(u) + horizontalSpeed * rollEnd * u ** 2 * (u - 1)
    position = { x: source.x + displacement, y: source.y }
  } else if (p < firstHit) {
    const t = p - rollEnd
    position = { x: source.x + roll + horizontalSpeed * t, y: mix(source.y, ground, (t / (firstHit - rollEnd)) ** 2) }
  } else if (p < secondHit) {
    const t = p - firstHit
    const flight = secondHit - firstHit
    const riseAboveHeading = reverse ? Math.min(92, m.height * .11) : Math.min(76, m.height * .095)
    const apex = Math.max(radius + 8, target.y - riseAboveHeading)
    // Solve gravity from the requested apex and the two contact heights.
    const gravity = 2 * (Math.sqrt(ground - apex) + Math.sqrt(target.y - apex)) ** 2 / flight ** 2
    const velocityY = (target.y - ground) / flight - gravity * flight / 2
    position = { x: mix(impactX, target.x, t / flight), y: ground + velocityY * t + gravity * t * t / 2 }
  } else position = target
  const landing = ease((p - secondHit - .035) / .135)
  const pulse = (impact: number, span: number) => {
    const t = (p - impact) / span
    return t >= 0 && t < 1 ? Math.sin(Math.PI * t) * (1 - t) : 0
  }
  const compression = pulse(firstHit, .065) * .4 + pulse(secondHit, .077) * .27
  const w = mix(mix(sourceSize.x, radius * 2, round), targetSize, landing) * (1 + compression)
  const h = mix(mix(sourceSize.y, radius * 2, round), targetSize, landing) * (1 - compression)
  const correction = pulse(firstHit, .065) * radius * .25 + pulse(secondHit, .077) * radius * .20
  dot.style.width = w + 'px'
  dot.style.height = h + 'px'
  dot.style.borderRadius = round * (1 - landing) * 50 + '%'
  dot.style.transform = 'translate3d(' + (position.x - w / 2) + 'px,' + (position.y - h / 2 + correction) + 'px,0)'
}

function curtain(p: number, m: NonNullable<typeof model>) {
  const { width, height, impactX } = m
  const elapsed = (p - firstHit) / (secondHit - firstHit)
  const points = Array.from({ length: 25 }, (_, index) => {
    const x = width * index / 24
    const delay = Math.abs(x - impactX) / width * .28
    const age = Math.max(0, elapsed - delay)
    // Critically damped pull, with a lower force at the edges until the tension arrives.
    const lift = 1 - (1 + 9 * age) * Math.exp(-9 * age)
    return { x, y: height * (1 - 1.15 * lift) }
  })
  let path = 'M0 0H' + width + 'L' + width + ' ' + points.at(-1)!.y
  for (let i = points.length - 1; i > 0; i--) {
    const from = points[i], to = points[i - 1]
    const mid = (from.x + to.x) / 2
    path += 'Q' + from.x + ' ' + from.y + ' ' + mid + ' ' + (from.y + to.y) / 2
  }
  path += 'L0 ' + points[0].y + 'Z'
  sheet.style.clipPath = p < firstHit ? '' : 'path("' + path + '")'
  sheet.style.translate = p < firstHit ? '' : '0 ' + (-height * .09 * ease(elapsed)) + 'px'
}

function paintInk(p: number, m: NonNullable<typeof model>) {
  const context = ctx!
  context.setTransform(m.dpr, 0, 0, m.dpr, 0, 0)
  context.clearRect(0, 0, m.width, m.height)
  for (const { element, lines } of m.inkGroups) {
    let mask = ''
    let done = true
    for (const { x, y, width, height, localX, localY, color, arrival } of lines) {
      const age = p - secondHit - arrival
      const opening = ease((age - .012) / .14)
      const middle = y + height * .53
      const wave = age > 0 ? Math.sin(95 * age) * Math.exp(-29 * age) * (2.6 - arrival * 21) : 0
      if (opening < 1) done = false
      if (opening > 0) {
        // Reveal the original typeset line through a narrow opening that grows in both directions.
        const seam = localY + height * .53 + wave * (1 - opening)
        const top = mix(seam, localY - 1, opening)
        const bottom = mix(seam, localY + height + 1, opening)
        mask += 'M' + (localX - 2) + ' ' + top + 'H' + (localX + width + 2) + 'V' + bottom + 'H' + (localX - 2) + 'Z'
      }
      if (opening < .68) {
        const retreat = ease(opening / .68)
        const inset = width * .075 * retreat
        context.strokeStyle = color
        context.lineWidth = 1.25 * (1 - retreat)
        context.globalAlpha = 1 - retreat
        context.lineCap = 'round'
        context.beginPath()
        context.moveTo(x + inset, middle)
        context.quadraticCurveTo(x + width / 2, middle - wave * 2, x + width - inset, middle)
        context.stroke()
        context.globalAlpha = 1
      }
    }
    element.style.clipPath = done ? '' : mask ? 'path("' + mask + '")' : 'inset(50%)'
  }
}

function render(raw: number, reverse = false) {
  if (!model || root.hasAttribute('data-entrance')) return
  const p = clamp(raw)
  renderedProgress = p
  sequence.dataset.aboutProgress = p.toFixed(4)
  const middle = p > .0001 && p < .9999
  sheet.style.visibility = p >= secondHit ? 'hidden' : ''
  sheet.inert = p >= firstHit
  introPeriod.style.opacity = middle ? '0' : ''
  aboutPeriod.style.opacity = middle ? '0' : ''
  dot.hidden = !middle
  ink.hidden = !middle
  if (middle) {
    ball(p, model, reverse)
    curtain(p, model)
    paintInk(p, model)
  } else {
    for (const { element } of model.inkGroups) element.style.clipPath = ''
    sheet.style.clipPath = ''
    sheet.style.translate = ''
  }
}

type TransitionState = 'IDLE' | 'PREPARING' | 'RELEASED' | 'ANIMATING' | 'SETTLING' | 'COMPLETE'
let state: TransitionState = 'IDLE'
let direction = 1
let playback = 0
let queuedReturn = false
let opposingInput = 0
let touchY: number | undefined
let committedAt = 0
let reviewing = false
let atTechnology = false
const physicalDuration = 2300
const forwardRollDuration = 680
const rollRate = rollEnd / forwardRollDuration
const reverseAirTime = 290
const navigationKeys = new Set(['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '])

function setState(next: TransitionState) {
  state = next
  sequence.dataset.transitionState = next
}

function navigationBounds() {
  const nav = document.querySelector('.mast')!.getBoundingClientRect().height
  const start = Math.max(0, window.scrollY + sequence.getBoundingClientRect().top - nav)
  return { start, end: start + stop.offsetTop, techEnd: start + technologyStop.offsetTop,
    preparation: Math.min(112, Math.max(76, stage.offsetHeight * .112)) }
}

function isCommitted() {
  return state === 'RELEASED' || state === 'ANIMATING' || state === 'SETTLING'
}

function releaseNavigation() {
  cancelAnimationFrame(playback)
  playback = 0
  playingTechnology = false
  root.removeAttribute('data-about-committed')
}

function animate(nextDirection: number, technologyTransition = false) {
  if (isCommitted() || !model || !motion.matches) return
  direction = nextDirection
  playingTechnology = technologyTransition
  queuedReturn = false
  onwardScroll = 0
  lastCommittedWheel = performance.now()
  opposingInput = 0
  committedAt = performance.now()
  root.setAttribute('data-about-committed', '')
  setState('RELEASED')
  preparationFrameTime = 0
  const bounds = navigationBounds()
  const origin = technologyTransition ? bounds.end : bounds.start
  const destination = technologyTransition ? bounds.techEnd : bounds.end
  const entry = direction > 0 ? origin : destination
  const offset = technologyTransition ? 0 : direction * bounds.preparation
  window.scrollTo({ top:entry + offset, behavior:'instant' })
  const from = direction > 0 ? rollEnd : 1
  const to = direction > 0 ? 1 : 0
  const rollStart = Math.min(renderedProgress,rollEnd)
  const rollTime = !technologyTransition && direction > 0 ? (rollEnd-rollStart)/rollRate : 0
  const techDuration = tech?.duration ?? 0
  if (technologyTransition) {
    render(1)
    tech?.draw(direction > 0 ? 0 : techDuration / 1000)
  }
  else render(rollTime > 0 ? rollStart : from,direction < 0)
  const started = performance.now()

  function tick(now: number) {
    // The first animation-frame timestamp can predate a commit in the same browser frame.
    const sinceCommit = Math.max(0,now-started)
    if (sinceCommit < rollTime) {
      render(rollStart+sinceCommit*rollRate)
      playback = requestAnimationFrame(tick)
      return
    }
    const elapsed = sinceCommit-rollTime
    setState('ANIMATING')
    const reverse = direction < 0
    const airborneStart = (1 - secondHit) * physicalDuration
    const airborneDuration = (secondHit - firstHit) * physicalDuration
    const extended = reverse ? reverseAirTime * clamp((elapsed - airborneStart) / (airborneDuration + reverseAirTime)) : 0
    const distance = Math.min(Math.abs(to - from), (elapsed - extended) / physicalDuration)
    const duration = reverse ? techReverseDuration : techDuration
    const techTime = reverse ? techDuration * (1 - ease(elapsed / duration)) : elapsed
    const finished = technologyTransition ? elapsed >= duration : distance >= Math.abs(to - from)
    if (technologyTransition) {
      tech?.draw(techTime / 1000,reverse)
    } else render(from + direction * distance, reverse)
    if (!finished) {
      playback = requestAnimationFrame(tick)
      return
    }
    setState('SETTLING')
    const { start, end, techEnd } = navigationBounds()
    window.scrollTo({ top:technologyTransition ? (reverse ? end : techEnd) : (reverse ? start : end), behavior:'instant' })
    if (technologyTransition) { atTechnology = !reverse; tech?.reset(atTechnology) }
    else render(to)
    playback = requestAnimationFrame(() => {
      const returnRequested = queuedReturn
      const onward = onwardScroll
      setState(technologyTransition || direction > 0 ? 'COMPLETE' : 'IDLE')
      releaseNavigation()
      if (returnRequested) animate(-direction, technologyTransition)
      else if (technologyTransition && direction > 0 && onward) {
        window.scrollBy({ top:onward, behavior:'smooth' })
      }
    })
  }
  playback = requestAnimationFrame(tick)
}

function track(now = performance.now()) {
  frame = 0
  if (!model || isCommitted() || reviewing) return
  const { start, end, techEnd, preparation } = navigationBounds()
  const scroll = scrollY
  root.toggleAttribute('data-about-navigation', scroll <= (tech ? techEnd : end) + 2)
  if (state === 'COMPLETE') {
    if (atTechnology) {
      if (scroll < techEnd - 2) animate(-1, true)
    } else if (scroll <= end - preparation) animate(-1)
    else if (tech && scroll > end + 2) animate(1, true)
    return
  }
  const progress = clamp((scroll - start) / preparation)
  if (progress >= 1) animate(1)
  else {
    setState(progress > .01 ? 'PREPARING' : 'IDLE')
    const target = progress*rollEnd
    const available = Math.min(34,preparationFrameTime ? now-preparationFrameTime : 16.7)*rollRate
    const remaining = target-renderedProgress
    render(renderedProgress+Math.sign(remaining)*Math.min(Math.abs(remaining),available))
    if (Math.abs(remaining) > available) {
      preparationFrameTime = now
      frame = requestAnimationFrame(track)
    } else preparationFrameTime = 0
  }
}

function registerOpposingInput(delta: number, deliberate = false) {
  if (!isCommitted() || !delta || performance.now() - committedAt < 100) return
  if (Math.sign(delta) !== direction) {
    opposingInput += Math.abs(delta)
    if (deliberate || opposingInput >= 72) queuedReturn = true
  } else if (!queuedReturn) opposingInput = 0
}

function syncLocation() {
  if (!model) return
  releaseNavigation()
  queuedReturn = false
  const { end, techEnd } = navigationBounds()
  const settled = location.hash !== '#top' && scrollY >= end - 2
  atTechnology = Boolean(tech && scrollY >= techEnd - 2)
  tech?.reset(atTechnology)
  setState(settled ? 'COMPLETE' : 'IDLE')
  render(settled ? 1 : 0)
  track()
}

function update() {
  if (model && !frame) frame = requestAnimationFrame(track)
}

function refresh() {
  measureFrame = 0
  if (root.hasAttribute('data-entrance')) return
  const nav = document.querySelector('.mast')!.getBoundingClientRect().height
  const height = innerHeight - nav
  const contentHeight = sequence.querySelector('.about-content')!.getBoundingClientRect().height
  const enabled = Boolean(ctx && motion.matches && height > contentHeight + 72)
  const active = sequence.hasAttribute('data-about-motion')
  if (!enabled && !active) {
    if (!alignedStaticTechnologyLink && document.fonts.status === 'loaded' && location.hash === '#technologies' &&
        Math.abs(technology.getBoundingClientRect().top - nav) < nav * 2) {
      alignedStaticTechnologyLink = true
      technology.scrollIntoView({ behavior:'instant' })
    }
    return
  }
  if (!enabled) {
    releaseNavigation()
    root.removeAttribute('data-about-navigation')
    setState('IDLE')
    render(0)
    model = undefined
    sequence.removeAttribute('data-about-motion')
    tech?.reset(false)
    tech = undefined
    sequence.removeAttribute('data-technology-motion')
    sequence.style.removeProperty('--technology-travel')
    technology.style.visibility = ''
    technologyStop.removeAttribute('id')
    technology.id = 'technologies'
    sequence.after(technology)
    stop.removeAttribute('id')
    about.id = 'about'
    return
  }
  sequence.style.setProperty('--about-height', height + 'px')
  sequence.style.setProperty('--about-travel', Math.round(height * 1.22) + 'px')
  sequence.setAttribute('data-about-motion', '')
  about.removeAttribute('id')
  stop.id = 'about'
  tech?.reset(atTechnology)
  model = measure()
  if (reviewTechnologyChoreography && height >= 610 && innerWidth >= 1000 &&
      height > technology.querySelector('.technology-content')!.getBoundingClientRect().height + 48) {
    sequence.setAttribute('data-technology-motion', '')
    sequence.style.setProperty('--technology-travel', Math.round(height * .86) + 'px')
    stage.prepend(technology)
    technology.removeAttribute('id')
    technologyStop.id = 'technologies'
    tech = createTechnologyMotion(stage, about, technology, technologyCanvas)
    tech?.reset(atTechnology)
  } else if (sequence.hasAttribute('data-technology-motion')) {
    tech?.reset(false)
    tech = undefined
    atTechnology = false
    sequence.removeAttribute('data-technology-motion')
    sequence.style.removeProperty('--technology-travel')
    technologyStop.removeAttribute('id')
    technology.id = 'technologies'
    technology.style.visibility = ''
    sequence.after(technology)
  }
  if (!active) {
    if (location.hash && location.hash !== '#top' && location.hash !== '#content') {
      document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior:'instant' })
    }
    syncLocation()
  } else update()
}

function scheduleRefresh() {
  if (!measureFrame) measureFrame = requestAnimationFrame(refresh)
}

addEventListener('scroll', update, { passive:true })
addEventListener('wheel', event => {
  if (!model || reviewing || event.ctrlKey || event.metaKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return
  const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1
  const delta = event.deltaY * unit
  if (isCommitted()) {
    const now = performance.now()
    // A new, strong gesture after a lull may carry on once the current chapter has landed.
    if (playingTechnology && direction > 0 && now - committedAt > 450 &&
        now - lastCommittedWheel > 250 && delta > innerHeight * .43) {
      onwardScroll = Math.min(delta,innerHeight)
    }
    lastCommittedWheel = now
    registerOpposingInput(delta)
    if (event.cancelable) event.preventDefault()
    return
  }
  const { start, end, techEnd, preparation } = navigationBounds()
  const next = scrollY + delta
  const preparesForward = state !== 'COMPLETE' && delta > 0 && next >= start + preparation
  const preparesBack = state === 'COMPLETE' && !atTechnology && delta < 0 && scrollY <= end + 2 && next <= end - preparation
  const handoff = Boolean(tech && state === 'COMPLETE' && !atTechnology && delta > 0 && next > end + 2)
  const returns = Boolean(tech && atTechnology && delta < 0 && scrollY <= techEnd + 2 && next < techEnd - 2)
  if ((preparesForward || preparesBack || handoff || returns) && event.cancelable) {
    event.preventDefault()
    animate(preparesForward || handoff ? 1 : -1, handoff || returns)
  }
}, { passive:false, capture:true })
addEventListener('touchstart', event => { touchY = event.touches.length === 1 ? event.touches[0].clientY : undefined }, { passive:true })
addEventListener('touchmove', event => {
  const next = event.touches.length === 1 ? event.touches[0].clientY : undefined
  if (touchY !== undefined && next !== undefined) registerOpposingInput(touchY - next)
  touchY = next
}, { passive:true })
addEventListener('keydown', event => {
  if (!isCommitted() || !navigationKeys.has(event.key) || event.ctrlKey || event.metaKey || event.altKey) return
  if (event.target instanceof HTMLElement && event.target.closest('input,textarea,button,summary,select,[contenteditable=true]')) return
  if (playingTechnology && event.key === 'End') {
    releaseNavigation()
    atTechnology = Boolean(tech)
    tech?.reset(atTechnology)
    setState('COMPLETE')
    render(1)
    window.scrollTo({ top:document.documentElement.scrollHeight,behavior:'instant' })
    if (event.cancelable) event.preventDefault()
    return
  }
  const backward = ['ArrowUp', 'PageUp', 'Home'].includes(event.key) || (event.key === ' ' && event.shiftKey)
  registerOpposingInput(backward ? -1 : 1, true)
  if (event.cancelable) event.preventDefault()
})
addEventListener('focusin', event => {
  if (!model || !(event.target instanceof HTMLElement) || sequence.contains(event.target)) return
  const relation = sequence.compareDocumentPosition(event.target)
  if (!(relation & Node.DOCUMENT_POSITION_FOLLOWING)) return
  releaseNavigation()
  atTechnology = Boolean(tech)
  tech?.reset(atTechnology)
  setState('COMPLETE')
  render(1)
})
for (const event of ['hashchange', 'popstate']) {
  addEventListener(event, () => {
    releaseNavigation()
    if (model && location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior:'instant' })
    syncLocation()
  })
}
addEventListener('resize', scheduleRefresh)
motion.addEventListener('change', scheduleRefresh)
new MutationObserver(scheduleRefresh).observe(root, { attributes:true, attributeFilter:['data-entrance'] })
void document.fonts.ready.then(scheduleRefresh)

if (import.meta.env.DEV) {
  Object.assign(window,{
    aboutMotionReview: {
      ready: () => Boolean(model),
      seek(progress: number, reverse = false) {
        reviewing = true
        releaseNavigation()
        root.style.scrollSnapType = 'none'
        const mast = document.querySelector('.mast')!.getBoundingClientRect().height
        const start = scrollY + sequence.getBoundingClientRect().top - mast
        tech?.reset(false)
        window.scrollTo({ top:start + stop.offsetTop * clamp(progress), behavior:'instant' })
        render(progress, reverse)
      },
    },
    technologyMotionReview: {
      ready: () => Boolean(tech),
      seek(progress: number, reverse = false, options?: { brand?:string; trajectory?:boolean }) {
        if (!tech) return
        reviewing = true
        releaseNavigation()
        root.style.scrollSnapType = 'none'
        window.scrollTo({ top:navigationBounds().end, behavior:'instant' })
        render(1)
        tech.draw(clamp(progress) * tech.duration / 1000,reverse,options)
      },
      timing: () => tech ? { ...tech.timings,duration:tech.duration } : undefined,
      inspect: (time: number) => tech?.inspect(time),
    },
  })
}
