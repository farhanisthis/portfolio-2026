import '../portfolio-preview/style.css'
import './micro-transitions.css'

const main = document.querySelector<HTMLElement>('#studies')!
const status = document.querySelector<HTMLElement>('#study-status')!
const motionToggle = document.querySelector<HTMLButtonElement>('#motion-toggle')!
const approach = document.querySelector<HTMLSelectElement>('#study-approach')!
const description = document.querySelector<HTMLElement>('#study-description')!
const preference = matchMedia('(prefers-reduced-motion: reduce)')
const nav = [...document.querySelectorAll<HTMLAnchorElement>('.mast nav a')]
const sampleMarks = new Set(['react','tailwindcss','git','python','mongodb'])
let motionEnabled = !preference.matches
let frame = 0

function addNote(section: HTMLElement, words: string) {
  const note = document.createElement('p')
  note.className = 'wrap study-note'
  note.textContent = words
  section.append(note)
}

function enableMarkPreviews(technology: HTMLElement) {
  for (const item of technology.querySelectorAll<HTMLElement>('[data-technology]')) {
    const playable = sampleMarks.has(item.dataset.technology!)
    const mark = document.createElement(playable ? 'button' : 'div')
    mark.className = 'study-mark'
    mark.append(...item.children)
    item.append(mark)
    if (!(mark instanceof HTMLButtonElement)) continue
    mark.type = 'button'
    mark.setAttribute('aria-label','Preview '+mark.textContent!.trim()+' icon motion')
    let timer = 0
    mark.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'touch') mark.setAttribute('data-hover','')
    })
    mark.addEventListener('pointerleave', () => mark.removeAttribute('data-hover'))
    mark.addEventListener('click', () => {
      window.clearTimeout(timer)
      mark.setAttribute('data-play','')
      timer = window.setTimeout(() => mark.removeAttribute('data-play'),260)
    })
  }
}

async function mountStudies() {
  const response = await fetch('/')
  if (!response.ok) throw new Error('Portfolio markup was unavailable')
  const current = new DOMParser().parseFromString(await response.text(),'text/html')
  const about = document.importNode(current.querySelector<HTMLElement>('.about-chapter')!,true)
  const technology = document.importNode(current.querySelector<HTMLElement>('.technologies-chapter')!,true)
  const project = document.querySelector<HTMLTemplateElement>('#project-study')!.content.cloneNode(true) as DocumentFragment
  const clipmeIntro = document.importNode(current.querySelector<HTMLElement>('#clipme .clipme-intro')!,true)
  project.querySelector('#clipme')!.prepend(clipmeIntro)
  addNote(about,'Watch the alignment of biography, education and the rules as you scroll in either direction.')
  addNote(technology,'Compare how the heading and categories settle. Try the React, Tailwind CSS, Git, Python or MongoDB marks afterward.')
  enableMarkPreviews(technology)
  status.replaceWith(about,technology,project)
  main.removeAttribute('aria-busy')

  const lines = [...main.querySelectorAll<HTMLElement>('.about-education,.education-entry + .education-entry,.technology-group + .technology-group')]
  const compositions = [...main.querySelectorAll<HTMLElement>('.about-content,.technology-content,.study-work .project')]
  const sections = nav.map(link => document.querySelector<HTMLElement>(link.hash)!)

  function draw() {
    frame = 0
    const focusLine = Math.min(innerHeight*.35,215)
    const positions = sections.map(section => section.getBoundingClientRect().top)
    const active = positions.reduce((last,top,index) => top <= focusLine ? index : last,-1)
    nav.forEach((link,index) => {
      if (index === active) link.setAttribute('aria-current','location')
      else link.removeAttribute('aria-current')
    })
    const attention = motionEnabled ? lines.map(line =>
      Math.max(0,Math.min(1,(innerHeight*.88-line.getBoundingClientRect().top)/(innerHeight*.48)))) : []
    const travel = motionEnabled ? compositions.map(section => {
      const top = section.getBoundingClientRect().top
      return Math.max(0,Math.min(1,(top-innerHeight*.24)/(innerHeight*.57)))
    }) : []
    lines.forEach((line,index) => line.style.setProperty('--study-progress',String(attention[index] ?? 0)))
    compositions.forEach((section,index) => section.style.setProperty('--entry-offset',String(travel[index] ?? 0)))
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw)
  }
  function applyPreference() {
    document.body.toggleAttribute('data-motion',motionEnabled)
    motionToggle.setAttribute('aria-pressed',String(motionEnabled))
    motionToggle.textContent = motionEnabled ? 'Motion on' : 'Motion off'
    motionToggle.disabled = preference.matches
    schedule()
  }

  motionToggle.addEventListener('click', () => { motionEnabled = !motionEnabled; applyPreference() })
  function chooseStudy() {
    document.body.dataset.approach = approach.value
    description.textContent = approach.value === 'alignment'
      ? 'Headings and evidence move at different rates toward a shared vertical alignment.'
      : 'The two columns and the technology groups close their gaps as the sections come into view.'
  }
  approach.addEventListener('change',chooseStudy)
  chooseStudy()
  preference.addEventListener('change', () => { motionEnabled = !preference.matches; applyPreference() })
  addEventListener('scroll',schedule,{ passive:true })
  addEventListener('resize',schedule)
  applyPreference()
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView()
}

void mountStudies().catch(() => {
  status.textContent = 'The studies could not load. Refresh this page to try again.'
  main.removeAttribute('aria-busy')
  motionToggle.disabled = true
})
