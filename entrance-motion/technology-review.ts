import { techReverseDuration } from '../portfolio-preview/technology-motion'

type Review = {
  ready: () => boolean
  seek: (p: number, reverse?:boolean, options?: { brand?:string; trajectory?:boolean }) => void
  inspect: (time:number) => { active:string[]; deflection:number } | undefined
  timing: () => { settle:number; roll:number; release:number; impact:number; rebound:number; landing:number; duration:number } | undefined
}
const screen = document.querySelector('iframe')!
const scrub = document.querySelector<HTMLInputElement>('#progress')!
const speed = document.querySelector<HTMLSelectElement>('#speed')!
const brand = document.querySelector<HTMLSelectElement>('#brand')!
const trajectory = document.querySelector<HTMLInputElement>('#trajectory')!
const status = document.querySelector('#review-status')!
const review = () => (screen.contentWindow as Window & { technologyMotionReview?: Review })?.technologyMotionReview
let position = 0
let animation = 0

function draw(next: number, reverse = false) {
  position = next
  scrub.value = String(next)
  const api = review()
  const timing = api?.timing()
  if (!timing) return
  const time = next * timing.duration / 1000
  api?.seek(next,reverse,{ brand:brand.value, trajectory:trajectory.checked })
  const impact = api?.inspect(time)
  const phase = reverse ? 'Return handoff' : next === 0 ? 'About Me' : time < timing.settle ? 'Divider fall' : time < timing.roll ? 'Fall to ramp' : time < timing.release ? 'Ramp roll' : time < timing.impact ? 'Scroll and drop' : time < timing.rebound ? 'Spring compression and recovery' : time < timing.landing ? 'Rebound' : next < 1 ? 'Settlement' : 'Technologies'
  status.textContent = Math.round(time * 1000) + ' ms · ' + phase +
    (impact && !reverse && time >= timing.impact ? ' · ' + impact.active.length + ' active marks · ' + impact.deflection.toFixed(1) + ' px at contact' : '')
}

function play(from: number, to: number) {
  cancelAnimationFrame(animation)
  const reverse = to < from
  const timing = review()?.timing()
  if (!timing) return
  draw(from,reverse)
  const start = performance.now()
  const duration = Math.abs(to - from) * (reverse ? techReverseDuration : timing.duration)
  function tick(now: number) {
    const elapsed = Math.min(duration,(now - start) * Number(speed.value))
    const p = duration ? elapsed / duration : 1
    const travel = reverse ? p*p*(3-2*p) : p
    draw(elapsed < duration ? from + (to-from) * travel : to,reverse)
    animation = elapsed < duration ? requestAnimationFrame(tick) : 0
  }
  animation = requestAnimationFrame(tick)
}

document.querySelector('#assembly')!.addEventListener('click', () => {
  const timing = review()?.timing()
  if (timing) play(timing.impact * 1000 / timing.duration,1)
})
document.querySelector('#ramp')!.addEventListener('click', () => {
  const timing = review()?.timing()
  if (timing) play(0,timing.release * 1000 / timing.duration)
})
document.querySelector('#replay')!.addEventListener('click', () => play(0,1))
document.querySelector('#reverse')!.addEventListener('click', () => play(position === 0 ? 1 : position,0))
scrub.addEventListener('input', () => { cancelAnimationFrame(animation); draw(scrub.valueAsNumber) })
brand.addEventListener('change', () => draw(position))
trajectory.addEventListener('change', () => draw(position))
document.querySelector<HTMLSelectElement>('#phase')!.addEventListener('change', ({ target }) => {
  const selected = (target as HTMLSelectElement).value
  const timing = review()?.timing()
  if (!timing) return
  const phases: Record<string,number> = {
    fall:timing.settle*.65, 'ramp-contact':timing.roll, roll:(timing.roll+timing.release)/2,
    drop:(timing.release+timing.impact)/2, impact:timing.impact, spring:(timing.impact+timing.rebound)/2,
    rebound:timing.rebound, landing:timing.landing,
  }
  cancelAnimationFrame(animation)
  animation = 0
  draw(phases[selected] === undefined ? Number(selected) : phases[selected]*1000/timing.duration)
})

const poll = window.setInterval(() => {
  if (!review()?.ready()) return
  clearInterval(poll)
  clearTimeout(feedback)
  document.querySelector('fieldset')!.disabled = false
  draw(0)
  screen.contentWindow?.addEventListener('wheel', event => {
    if (event.ctrlKey || event.metaKey) return
    event.preventDefault()
    if (!animation && event.deltaY > 0 && position < 1) play(position,1)
    if (!animation && event.deltaY < 0 && position > 0) play(position,0)
  }, { passive:false })
}, 100)
const feedback = window.setTimeout(() => {
  clearInterval(poll)
  status.textContent = 'Use a wider or taller preview window with motion enabled.'
}, 6000)
