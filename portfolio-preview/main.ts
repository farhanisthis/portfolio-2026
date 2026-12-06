import './style.css'
import './hosted-clipme'
import { collegeCategories } from '../curiosity-in-motion/college-layout'

const sectionLinks = [...document.querySelectorAll<HTMLAnchorElement>('[data-section-link]')].map(link => ({
  link,
  section: document.getElementById(link.hash.slice(1))!,
}))
const scrollRoot = document.documentElement
const about = document.getElementById('about')!
const work = document.getElementById('work')!
const clipme = document.getElementById('clipme')!
const smartcollege = document.getElementById('smartcollege')!
let scrollFrame = 0

function updateReadingPosition() {
  scrollFrame = 0
  const maxScroll = Math.max(1, scrollRoot.scrollHeight - innerHeight)
  const progress = Math.min(1, Math.max(0, scrollY / maxScroll))
  scrollRoot.style.setProperty('--reading', String(progress))
  const focusLine = Math.min(160, innerHeight / 3)
  const reached = (element: HTMLElement) => element.getBoundingClientRect().top <= focusLine
  const activeWork = !reached(work) ? null : progress > .995 || reached(about) ? about : work
  const activeProject = activeWork === work && reached(clipme)
    ? (reached(smartcollege) ? smartcollege : clipme)
    : null
  for (const { link, section } of sectionLinks) {
    if (section === activeWork || section === activeProject) link.setAttribute('aria-current', 'location')
    else link.removeAttribute('aria-current')
  }
}

function scheduleReadingPosition() {
  if (!scrollFrame) scrollFrame = requestAnimationFrame(updateReadingPosition)
}

addEventListener('scroll', scheduleReadingPosition, { passive: true })
addEventListener('resize', scheduleReadingPosition)
new ResizeObserver(scheduleReadingPosition).observe(document.body)
scheduleReadingPosition()

const evidenceControls = document.querySelector<HTMLElement>('.evidence-controls')!
const evidenceButtons = [...evidenceControls.querySelectorAll<HTMLButtonElement>('[data-view]')]
const evidenceImage = document.querySelector<HTMLImageElement>('#college-image')!
const evidenceLink = document.querySelector<HTMLAnchorElement>('#college-full')!
const evidenceLabel = document.querySelector<HTMLElement>('#college-view')!
const evidenceTitle = document.querySelector<HTMLElement>('#evidence-title')!
const evidenceText = document.querySelector<HTMLElement>('#evidence-text')!
const dashboard = {
  id: 'dashboard',
  name: 'Dashboard',
  title: evidenceTitle.textContent!,
  detail: evidenceText.textContent!,
  caption: evidenceImage.alt,
}
const evidenceViews = [dashboard, ...collegeCategories]
let selection = 0

evidenceControls.hidden = false
for (const button of evidenceButtons) {
  button.addEventListener('click', async () => {
    const view = evidenceViews.find(candidate => candidate.id === button.dataset.view)
    if (!view) return
    const request = ++selection
    if (button.getAttribute('aria-pressed') === 'true') {
      evidenceText.textContent = view.detail
      return
    }
    const src = `/projects/smartcollege-${view.id}.webp`
    const image = new Image()
    image.src = src
    try {
      await image.decode()
    } catch {
      if (request === selection) evidenceText.textContent = 'This capture could not load. Select it again to retry.'
      return
    }
    if (request !== selection) return
    evidenceImage.src = src
    evidenceImage.alt = view.caption
    evidenceLink.href = src
    evidenceLabel.textContent = view.name
    evidenceTitle.textContent = view.title
    evidenceText.textContent = view.detail
    for (const option of evidenceButtons) option.setAttribute('aria-pressed', String(option === button))
  })
}
