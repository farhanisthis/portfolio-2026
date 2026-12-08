import { chapters, duration, phaseIndex, defaults } from './physics'
import type { Physics } from './physics'
import type { Study } from './frame-impact'
import type {} from './stage'

const frame = document.querySelector<HTMLIFrameElement>('#screen')!
const play = document.querySelector<HTMLButtonElement>('#play')!
const replay = document.querySelector<HTMLButtonElement>('#replay')!
const previous = document.querySelector<HTMLButtonElement>('#previous')!
const next = document.querySelector<HTMLButtonElement>('#next')!
const speed = document.querySelector<HTMLSelectElement>('#speed')!
const viewport = document.querySelector<HTMLSelectElement>('#viewport')!
const focus = document.querySelector<HTMLSelectElement>('#focus')!
const frameStudy = document.querySelector<HTMLSelectElement>('#frame-study')!
const typeStudy = document.querySelector<HTMLSelectElement>('#type-study')!
const timeline = document.querySelector<HTMLInputElement>('#timeline')!
const clock = document.querySelector<HTMLOutputElement>('#time')!
const orbitToggle = document.querySelector<HTMLInputElement>('#orbit-toggle')!
const phaseList = document.querySelector<HTMLElement>('#chapters')!
const parameterList = document.querySelector<HTMLElement>('#parameters')!
const resources = () => frame.contentWindow?.motionStudy
const settings = { ...defaults }
const settlementReview = new URLSearchParams(location.search).get('review') === 'settlement'
const settlementStart = chapters.find(chapter => chapter.id === 'escape')!.start + 1.60
if (settlementReview) speed.value = '.25'
const phaseButtons = chapters.map(chapter => {
  const button = document.createElement('button')
  button.type = 'button'
  button.textContent = chapter.label
  button.disabled = true
  button.setAttribute('aria-pressed', 'false')
  const playPhase = () => {
    const from = chapter.start - (chapter.id === 'impact' ? .12 : 0)
    const through = chapter.start + chapter.duration + (chapter.id === 'period' ? .28 : 0)
    start(from, Math.min(duration, through - .001))
  }
  button.addEventListener('click', playPhase)
  if (chapter.id === 'enclosure' || chapter.id === 'escape') {
    const selector = chapter.id === 'enclosure' ? frameStudy : typeStudy
    selector.addEventListener('change', () => {
      resources()?.retune(settings, { frame: frameStudy.value as Study, wordmark: typeStudy.value as Study })
      playPhase()
    })
  }
  phaseList.append(button)
  return button
})
const sliders = [
  ['gravity', 'Hinge gravity', 16, 34, .5],
  ['rebound', 'Rebound', .05, .24, .01],
  ['tension', 'Border tension', .68, .98, .01],
  ['drag', 'Wordmark drag', 8, 14, .25],
  ['elasticity', 'Wordmark flex', .2, 1.65, .05],
  ['impact', 'Wave deformation', .25, 1.6, .05],
] as const
const sliderInputs = sliders.map(([key, label, min, max, step]) => {
  const group = document.createElement('label')
  const input = document.createElement('input')
  const value = document.createElement('output')
  input.type = 'range'
  input.min = String(min)
  input.max = String(max)
  input.step = String(step)
  input.value = value.value = String(defaults[key])
  input.addEventListener('input', () => {
    pause()
    settings[key] = Number(input.value)
    value.value = input.value
    resources()?.retune(settings)
  })
  group.append(label, value, input)
  parameterList.append(group)
  return { input, value, key: key as keyof Physics }
})
document.querySelector('#reset-physics')!.addEventListener('click', () => {
  pause()
  Object.assign(settings, defaults)
  for (const { input, value, key } of sliderInputs) input.value = value.value = String(defaults[key])
  resources()?.retune(settings)
})
timeline.max = String(duration)
let current = 0
let end = duration
let playing = false
let previousFrame = 0
let request = 0

function draw(t: number) {
  current = Math.max(0, Math.min(duration, t))
  timeline.value = String(current)
  const active = phaseIndex(current)
  clock.value = current.toFixed(2) + ' s / ' + duration.toFixed(2) + ' s'
  for (const [index, button] of phaseButtons.entries()) button.setAttribute('aria-pressed', String(index === active))
  resources()?.draw(current)
}

function pause() {
  playing = false
  play.textContent = 'Play'
  cancelAnimationFrame(request)
}
function tick(now: number) {
  if (!playing) return
  draw(Math.min(end, current + Math.max(0, now - previousFrame) * Number(speed.value) / 1000))
  previousFrame = now
  if (current >= end) pause()
  else request = requestAnimationFrame(tick)
}
function start(from: number, to: number) {
  pause()
  draw(from)
  end = to
  playing = true
  play.textContent = 'Pause'
  previousFrame = performance.now()
  request = requestAnimationFrame(tick)
}
function loaded() {
  if (!resources() || !play.disabled) return
  for (const control of [play, replay, previous, next, timeline, ...phaseButtons]) control.disabled = false
  resources()?.showOrbit(orbitToggle.checked)
  draw(settlementReview ? settlementStart : 0)
}
function connect() {
  if (resources()) loaded()
  else frame.contentWindow?.addEventListener('motion-study-ready', loaded, { once: true })
}
connect()
frame.addEventListener('load', connect)

play.addEventListener('click', () => playing ? pause() : start(current >= duration ? 0 : current, duration))
replay.addEventListener('click', () => start(0, duration))
previous.addEventListener('click', () => { pause(); draw(current - 1 / 60) })
next.addEventListener('click', () => { pause(); draw(current + 1 / 60) })
timeline.addEventListener('input', () => { pause(); draw(timeline.valueAsNumber) })
viewport.addEventListener('change', () => { pause(); frame.dataset.size = viewport.value })
orbitToggle.addEventListener('change', () => resources()?.showOrbit(orbitToggle.checked))
focus.addEventListener('change', () => {
  const root = frame.contentDocument?.documentElement
  if (root) root.dataset.focus = focus.value
})
