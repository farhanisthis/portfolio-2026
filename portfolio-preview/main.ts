import './style.css'
import { clipMeStartup, initializeClipMe } from './hosted-clipme'
import { collegeCategories } from '../curiosity-in-motion/college-evidence'
if (document.documentElement.hasAttribute('data-entrance')) {
  initializeClipMe()
  void import('./entrance').then(({ startEntrance }) => startEntrance([clipMeStartup]))
    .catch(() => document.documentElement.removeAttribute('data-entrance'))
}

const sectionLinks = [...document.querySelectorAll<HTMLAnchorElement>('[data-section-link]')].map(link => ({
  link,
  section: document.getElementById(link.hash.slice(1))!,
}))
const about = document.getElementById('about')!
const contact = document.getElementById('contact')!
const work = document.getElementById('work')!
let scrollFrame = 0

function updateReadingPosition() {
  scrollFrame = 0
  const focusLine = Math.min(160, innerHeight / 3)
  const reached = (element: HTMLElement) => element.getBoundingClientRect().top <= focusLine
  const atBottom = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2
  const active = location.hash === '#contact' && (reached(about) || atBottom) ? contact
    : reached(contact) && contact.offsetTop > about.offsetTop ? contact
    : reached(about) || atBottom ? about : reached(work) ? work : null
  for (const { link, section } of sectionLinks) {
    if (section === active) link.setAttribute('aria-current', 'location')
    else link.removeAttribute('aria-current')
  }
}

function scheduleReadingPosition() {
  if (!scrollFrame) scrollFrame = requestAnimationFrame(updateReadingPosition)
}

addEventListener('scroll', scheduleReadingPosition, { passive: true })
addEventListener('resize', scheduleReadingPosition)
addEventListener('hashchange', scheduleReadingPosition)
new ResizeObserver(scheduleReadingPosition).observe(document.body)
scheduleReadingPosition()

const evidenceControls = document.querySelector<HTMLElement>('.evidence-controls')!
const collegeLive = document.querySelector<HTMLDetailsElement>('.college-live')!
const collegeLiveScreen = collegeLive.querySelector<HTMLElement>('.college-live-screen')!
collegeLive.addEventListener('toggle', () => {
  if (!collegeLive.open || collegeLiveScreen.firstChild) return
  const frame = document.createElement('iframe')
  frame.title = 'Live SmartCollege application'
  frame.src = collegeLive.querySelector<HTMLAnchorElement>('a')!.href
  collegeLiveScreen.append(frame)
})
const evidenceButtons = [...evidenceControls.querySelectorAll<HTMLButtonElement>('[data-view]')]
const evidenceImage = document.querySelector<HTMLImageElement>('#college-image')!
const evidenceFrame = evidenceImage.closest<HTMLElement>('.college-capture')!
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
    evidenceFrame.dataset.view = view.id
    evidenceLink.href = src
    evidenceLabel.textContent = view.name
    evidenceTitle.textContent = view.title
    evidenceText.textContent = view.detail
    for (const option of evidenceButtons) option.setAttribute('aria-pressed', String(option === button))
  })
}
