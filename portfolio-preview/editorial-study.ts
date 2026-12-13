export {}

const root = document.documentElement
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const motion = () => !reduced.matches && !root.hasAttribute('data-motion-off')

const technology = document.querySelector('#technologies')
const about = document.querySelector('#about')
const mast = document.querySelector('.mast')!
const divider = document.createElement('span')
divider.className = 'study-divider'
divider.setAttribute('aria-hidden', 'true')
divider.hidden = true
document.body.append(divider)

type ChapterPair = { from: Element; to: Element }
addEventListener('portfolio:study-start', event => {
  if (!motion()) return
  const { from, to } = (event as CustomEvent<ChapterPair>).detail
  const adjacent = (first: Element | null, second: Element | null) =>
    (from === first && to === second) || (from === second && to === first)

  root.style.setProperty('--study-travel', '0')
  if (adjacent(document.querySelector('#top'), document.querySelector('#work'))) {
    root.dataset.studyChapter = from.id === 'top' ? 'intro-forward' : 'intro-reverse'
  }
  if (to === technology) root.setAttribute('data-study-tech-entry', '')
  if (!adjacent(technology, about) || innerWidth <= 700) return

  const measure = (chapter: Element) => chapter
    .querySelector('.technology-groups, .about-education')!.getBoundingClientRect()
  const start = measure(from)
  const end = measure(to)
  const mastBottom = mast.getBoundingClientRect().bottom
  const finalTop = end.top - to.getBoundingClientRect().top + mastBottom
  const set = (property: string, value: number) => divider.style.setProperty('--' + property, value + 'px')
  set('start-x', start.left)
  set('end-x', end.left)
  set('start-y', Math.max(mastBottom, start.top))
  set('end-y', finalTop)
  set('start-length', start.height)
  set('end-length', end.height)
  divider.hidden = false
  root.dataset.studyChapter = from === technology ? 'about-forward' : 'about-reverse'
})
addEventListener('portfolio:chapter-settled', () => {
  divider.hidden = true
  delete root.dataset.studyChapter
  root.removeAttribute('data-study-tech-entry')
  root.style.removeProperty('--study-travel')
})

type Receipt = { recipient: HTMLElement; toLaptop: boolean; type: 'text-received' | 'file-received' }
const clipMe = document.querySelector<HTMLElement>('#clipme-live')!
const pulse = document.createElement('span')
pulse.className = 'study-transfer-pulse'
clipMe.querySelector('.device-connection')!.append(pulse)
const receiptStatus = document.createElement('span')
receiptStatus.className = 'visually-hidden'
receiptStatus.setAttribute('role', 'status')
receiptStatus.setAttribute('aria-atomic', 'true')
clipMe.append(receiptStatus)
const effects = new Map<HTMLElement, Animation>()
const timing = { duration: 320, easing: 'cubic-bezier(.2,.65,.32,1)' }
function play(node: HTMLElement, frames: Keyframe[], options = timing) {
  effects.get(node)?.cancel()
  if (!motion()) return
  const animation = node.animate(frames, options)
  effects.set(node, animation)
  animation.onfinish = () => effects.delete(node)
}
clipMe.addEventListener('clipme:study-received', event => {
  const { recipient, toLaptop, type } = (event as CustomEvent<Receipt>).detail
  receiptStatus.textContent = `${type === 'file-received' ? 'File' : 'Text'} received on the ${toLaptop ? 'laptop' : 'phone'}.`
  const direction = toLaptop ? 1 : -1
  play(pulse, [
    { opacity: 0, transform: `translateX(${direction * -25}px) scale(.65)` },
    { opacity: 1, offset: .22 },
    { opacity: 1, offset: .72 },
    { opacity: 0, transform: `translateX(${direction * 25}px) scale(.8)` },
  ])
  const screen = recipient.querySelector<HTMLElement>('.device-screen')!
  play(screen, [
    { outline: '2px solid transparent', outlineOffset: '1px' },
    { outline: '2px solid #aa91ff', outlineOffset: '1px', offset: .35 },
    { outline: '2px solid transparent', outlineOffset: '4px' },
  ], { ...timing, duration: 430 })
  const connection = clipMe.querySelector<HTMLElement>('#clipme-connection')!
  play(connection, [{ transform: 'translateY(0)' }, { transform: 'translateY(-2px)' }, { transform: 'translateY(0)' }])
})

const roles = document.querySelector<HTMLElement>('.college-roles')!
const active = document.createElement('span')
active.className = 'study-role-indicator'
active.hidden = true
active.setAttribute('aria-hidden', 'true')
roles.prepend(active)
function alignRole() {
  const selected = roles.querySelector('button[aria-pressed="true"]')
  active.hidden = !selected
  if (!selected) return
  const bounds = selected.getBoundingClientRect()
  const origin = roles.getBoundingClientRect()
  active.style.transform = `translate(${bounds.left - origin.left}px,${bounds.top - origin.top}px)`
  active.style.width = bounds.width + 'px'
  active.style.height = bounds.height + 'px'
}
const roleSizes = new ResizeObserver(alignRole)
roleSizes.observe(roles)
for (const button of roles.querySelectorAll('button')) roleSizes.observe(button)
addEventListener('smartcollege:ready', alignRole)
addEventListener('smartcollege:error', alignRole)
alignRole()
