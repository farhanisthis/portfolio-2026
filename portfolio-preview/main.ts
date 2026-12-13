import { clipMeStartup, initializeClipMe } from './hosted-clipme'
import './smartcollege-exhibit'
initializeClipMe()
let historicalReview = false
if (import.meta.env.DEV) {
  const query = new URLSearchParams(location.search)
  document.documentElement.toggleAttribute('data-motion-off',query.get('motion') === 'off')
  const review = query.get('review')
  historicalReview = review === 'about-motion' || review === 'technology-motion'
  if (historicalReview) void import('./legacy-chapters')
}
if (!historicalReview) {
  void import('./editorial-study').then(() => import('./chapter-navigation'))
}
if (document.documentElement.hasAttribute('data-entrance')) {
  void import('./entrance').then(({ startEntrance }) => startEntrance([clipMeStartup]))
    .catch(() => document.documentElement.removeAttribute('data-entrance'))
}

const sectionLinks = [...document.querySelectorAll<HTMLAnchorElement>('[data-section-link]')].map(link => ({
  link,
  section: document.getElementById(link.hash.slice(1))!,
}))
const contact = document.getElementById('contact')!
const mast = document.querySelector<HTMLElement>('.mast')!
let scrollFrame = 0

new ResizeObserver(() => {
  requestAnimationFrame(() => {
    document.documentElement.style.setProperty('--chapter-header-height',mast.getBoundingClientRect().height+'px')
  })
}).observe(mast)

function updateReadingPosition() {
  scrollFrame = 0
  if (document.documentElement.hasAttribute('data-chapter-settling')) return
  const focusLine = Math.min(160, innerHeight / 3)
  const reached = (element: HTMLElement) => element.getBoundingClientRect().top <= focusLine
  const atBottom = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2
  const active = atBottom ? contact : sectionLinks.reduce<HTMLElement | null>(
    (current, { section }) => reached(section) ? section : current,null,
  )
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
addEventListener('portfolio:chapter-settled', scheduleReadingPosition)
new ResizeObserver(scheduleReadingPosition).observe(document.body)
scheduleReadingPosition()
