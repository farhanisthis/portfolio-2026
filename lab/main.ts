import '@fontsource-variable/manrope'
import '@fontsource-variable/jetbrains-mono'
import './style.css'
import { projects } from '../src/projects'
import { phaseNames, smooth, stops } from './studies'
import type { StudyId, Theme } from './studies'
import { createViewport } from './viewport'
import { livingPhases, livingStops, livingTime, localReveal, playbackProgress, playbackTime } from './livingTimeline'

const stage = document.querySelector<HTMLElement>('#stage')!
const host = document.querySelector<HTMLElement>('#canvas-host')!
const chapters = document.querySelectorAll<HTMLElement>('[data-content]')
const studies = document.querySelectorAll<HTMLButtonElement>('[data-study]')
const standard = document.querySelector<HTMLElement>('#standard-sequence')!
const living = document.querySelector<HTMLElement>('#living-sequence')!
const jumps = document.querySelectorAll<HTMLButtonElement>('[data-stop]')
const livingLockup = document.querySelector<HTMLElement>('[data-living="1"]')!
const journey = document.querySelector<HTMLElement>('[data-living="2"]')!
const milestones = journey.querySelectorAll('li')
const exhibit = document.querySelector<HTMLElement>('.exhibit')!
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const play = document.querySelector<HTMLButtonElement>('#play')!
const replay = document.querySelector<HTMLButtonElement>('#replay')!
const scrub = document.querySelector<HTMLInputElement>('#progress')!
const count = document.querySelector<HTMLOutputElement>('#percent')!
const themeButton = document.querySelector<HTMLButtonElement>('#environment')!
const studyLabel = document.querySelector<HTMLElement>('#study-label')!
const phaseLabel = document.querySelector<HTMLElement>('#phase-label')!
const panel = document.querySelector<HTMLElement>('#camera-panel')!
const inspect = document.querySelector<HTMLButtonElement>('#inspect')!
const orbit = document.querySelector<HTMLInputElement>('#orbit')!
const angle = document.querySelector<HTMLOutputElement>('#orbit-value')!
const cameraPosition = document.querySelector<HTMLOutputElement>('#camera-position')!
const fallback = document.querySelector<HTMLElement>('#fallback')!

const clipme = projects.find(project => project.id === 'clipme')!
document.querySelector<HTMLImageElement>('#project-image')!.src = `/projects/${clipme.image!.src}`
document.querySelector<HTMLElement>('#project-context')!.textContent = clipme.context
document.querySelector<HTMLAnchorElement>('#project-source')!.href = clipme.repository

const query = new URLSearchParams(location.search)
const requested = query.get('study')
let active: StudyId = requested === 'B' || requested === 'C' || requested === 'D' || requested === 'E' ? requested : 'A'
let theme: Theme = query.get('theme') === 'ivory' ? 'ivory' : 'dark'
let progress = 0
let frame = 0
let playing = false
let viewport: ReturnType<typeof createViewport> | undefined
let lastPhase = -1

function render() {
  const isLiving = active === 'E'
  const phase = isLiving ? livingTime(progress).hold : Math.min(4, Math.round(progress * 4))
  if (phase !== lastPhase) {
    stage.dataset.phase = String(phase)
    phaseLabel.textContent = (isLiving ? livingPhases : phaseNames)[phase]
    chapters.forEach(chapter => {
      const key = Number(chapter.dataset.content)
      chapter.hidden = isLiving ? !(key === 2 && phase === 3 || key === 3 && phase >= 4) : key !== Math.min(3, phase)
    })
    livingLockup.hidden = !isLiving || phase !== 1
    journey.hidden = !isLiving || phase !== 2
    const controls = isLiving ? living : standard
    controls.querySelectorAll('button').forEach((button, index) => {
      if (index === phase) button.setAttribute('aria-current', 'step')
      else button.removeAttribute('aria-current')
    })
    lastPhase = phase
  }
  const open = viewport ? isLiving ? livingReveal(phase) : progress >= .75 ? 1 : phase === 0 ? 0
    : smooth(.13, .245, 0.25 - Math.abs(progress - stops[phase])) : 1
  stage.style.setProperty('--reveal', open.toFixed(3))
  if (isLiving) {
    stage.dataset.layout = host.clientWidth < 660 ? 'narrow' : 'wide'
    milestones.forEach((item, index) => item.style.setProperty('--bay-open', viewport ? String(localReveal(progress, 2, index)) : '1'))
    exhibit.inert = open < .28
  }
  scrub.value = String(Math.round(progress * 1000))
  count.value = `${Math.round(progress * 100)}%`
  const value = viewport?.draw(progress, Number(orbit.value))
  if (!panel.hidden) cameraPosition.value = value || 'No WebGL camera'
}

function livingReveal(phase: number) {
  if (phase >= 4) return smooth(.69, .985, progress * 5 - 3)
  return localReveal(progress, phase)
}

function pause() {
  cancelAnimationFrame(frame)
  playing = false
  play.textContent = '▶ Play'
}

function seek(value: number) {
  pause()
  progress = value
  render()
}

function run(reset: boolean) {
  pause()
  if (reset || progress === 1) progress = 0
  if (active === 'E' && reducedMotion.matches) {
    seek(reset ? livingStops[1] : livingStops.find(stop => stop > progress) ?? livingStops[1])
    return
  }
  playing = true
  play.textContent = 'Ⅱ Pause'
  const start = performance.now() - (active === 'E' ? playbackTime(progress) : progress * 15500)
  function tick(now: number) {
    progress = active === 'E' ? playbackProgress(now - start) : Math.min(1, (now - start) / 15500)
    render()
    if (progress < 1) frame = requestAnimationFrame(tick)
    else pause()
  }
  frame = requestAnimationFrame(tick)
}

function address() {
  const parameters = new URLSearchParams({ study: active })
  if (theme === 'ivory') parameters.set('theme', theme)
  history.replaceState(null, '', `/lab?${parameters}`)
}

function select(id: StudyId) {
  active = id
  stage.dataset.study = id
  standard.hidden = id === 'E'
  living.hidden = id !== 'E'
  lastPhase = -1
  exhibit.inert = false
  studies.forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.study === active))
    if (button.dataset.study === active) studyLabel.textContent = button.textContent?.trim() ?? ''
  })
  viewport?.select(id)
  seek(id === 'E' && reducedMotion.matches ? .2 : 0)
}

function lighting() {
  document.documentElement.dataset.theme = theme
  themeButton.setAttribute('aria-pressed', String(theme === 'ivory'))
  themeButton.textContent = theme === 'ivory' ? 'Dark lighting' : 'Ivory lighting'
  viewport?.theme(theme)
  render()
}

studies.forEach(button => button.addEventListener('click', () => {
  select(button.dataset.study as StudyId)
  address()
}))
jumps.forEach(button => button.addEventListener('click', () => seek(Number(button.dataset.stop))))
scrub.addEventListener('input', () => seek(Number(scrub.value) / 1000))
play.addEventListener('click', () => playing ? pause() : run(false))
replay.addEventListener('click', () => run(true))
themeButton.addEventListener('click', () => {
  theme = theme === 'ivory' ? 'dark' : 'ivory'
  lighting()
  address()
})
inspect.addEventListener('click', () => {
  panel.hidden = !panel.hidden
  inspect.setAttribute('aria-expanded', String(!panel.hidden))
  render()
})
orbit.addEventListener('input', () => {
  angle.value = `${orbit.value}°`
  render()
})
document.querySelector('#reset-camera')!.addEventListener('click', () => {
  orbit.value = '0'
  angle.value = '0°'
  render()
})

function unavailable() {
  viewport?.dispose()
  viewport = undefined
  fallback.hidden = false
  if (active === 'E' && progress === 0) progress = livingStops[1]
  render()
}

select(active)
lighting()
try {
  await document.fonts.load('800 165px "Manrope Variable"')
  viewport = createViewport(host, stage, unavailable)
  viewport.select(active)
  viewport.theme(theme)
  render()
} catch {
  unavailable()
}
new ResizeObserver(render).observe(host)
