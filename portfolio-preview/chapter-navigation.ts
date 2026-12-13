const desktop = matchMedia('(min-width: 1050px) and (min-height: 620px) and (pointer:fine) and (prefers-reduced-motion:no-preference)')
const selectors = ['#top','#work','.college-chapter','#other-projects','#technologies','#about','#contact']
const chapters = selectors.map(selector => document.querySelector<HTMLElement>(selector)!)
const mast = document.querySelector<HTMLElement>('.mast')!
const root = document.documentElement
const gestureGap = 220
const tolerance = 2
let animation = 0
let settlingAt: number | undefined
let lastWheel = -Infinity
let wheelDirection = 0
let consumed = false

function visibleHeight() {
  return visualViewport?.scale === 1 ? visualViewport.height : innerHeight
}

function updateFits() {
  const usable = visibleHeight()-mast.getBoundingClientRect().height
  chapters.forEach(chapter => chapter.toggleAttribute('data-viewport-fit',chapter.getBoundingClientRect().height<=usable+tolerance))
}

const chapterSizes = new ResizeObserver(updateFits)
for (const chapter of [...chapters,mast]) chapterSizes.observe(chapter)
visualViewport?.addEventListener('resize',updateFits)

function stop() {
  if (!animation) return
  cancelAnimationFrame(animation)
  animation = 0
  settlingAt = undefined
  root.removeAttribute('data-chapter-settling')
  dispatchEvent(new Event('portfolio:chapter-settled'))
}

function move(top: number, index: number, source: number) {
  stop()
  const from = scrollY
  const duration = Math.max(350,Math.min(520,360 + Math.abs(top-from)*.09))
  const start = performance.now()
  settlingAt = index
  root.setAttribute('data-chapter-settling','')
  const study = root.hasAttribute('data-editorial-motion') && index !== source
  if (study) dispatchEvent(new CustomEvent('portfolio:study-start', { detail: { from: chapters[source], to: chapters[index] } }))
  function tick(now: number) {
    const p = Math.max(0,Math.min(1,(now-start)/duration))
    const eased = p*p*(3-2*p)
    scrollTo({ top:from+(top-from)*eased,behavior:'instant' })
    if (study) root.style.setProperty('--study-travel', String(eased))
    if (p === 1) stop()
    else animation = requestAnimationFrame(tick)
  }
  animation = requestAnimationFrame(tick)
}

function settle(direction: number, amount = Infinity, alreadyScrolling = false) {
  const mastHeight = mast.getBoundingClientRect().height
  const maximum = Math.max(0,root.scrollHeight-innerHeight)
  const height = visibleHeight()
  const viewport = height - mastHeight
  const bounds = chapters.map(chapter => {
    const box = chapter.getBoundingClientRect()
    const top = Math.max(0,Math.min(maximum,box.top+scrollY-mastHeight))
    return { top,end:Math.min(maximum,Math.max(top,box.bottom+scrollY-height)),tall:box.height>viewport+tolerance }
  })
  const from = scrollY
  const current = settlingAt ?? bounds.reduce((index,bound,i) => bound.top <= from+tolerance ? i : index,0)
  const chapter = bounds[current]
  const advancing = direction > 0
  if (!animation && chapter.tall && (advancing ? from < chapter.end-tolerance : from > chapter.top+tolerance)) {
    const edge = advancing ? chapter.end : chapter.top
    if (amount < Math.abs(from-edge)) return false
    move(edge,current,current)
    return true
  }
  // An ongoing native gesture can reach the end of a long chapter. Its next
  // wheel packet belongs to the same gesture and must stop at this edge.
  if (alreadyScrolling) return false
  const next = current+direction
  if (!bounds[next]) return false
  const top = advancing ? bounds[next].top : bounds[next].end
  if (Math.abs(from-top)<=tolerance) return false
  move(top,next,current)
  return true
}

function available() {
  return desktop.matches && !root.hasAttribute('data-entrance')
}

function usableTarget(target: EventTarget | null) {
  if (!(target instanceof Element)) return true
  if (target.closest('input,textarea,select,[contenteditable],iframe,.device-screen')) return false
  for (let node: Element | null = target; node instanceof HTMLElement && node !== document.body; node = node.parentElement) {
    if (node.scrollHeight > node.clientHeight+tolerance && /auto|scroll/.test(getComputedStyle(node).overflowY)) return false
  }
  return true
}

addEventListener('wheel',event => {
  if (!available() || event.ctrlKey || event.metaKey || event.defaultPrevented || !event.cancelable ||
      !usableTarget(event.target) || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return
  const delta = event.deltaY*(event.deltaMode===1 ? 16 : event.deltaMode===2 ? innerHeight : 1)
  const now = performance.now()
  const direction = Math.sign(delta)
  const reversed = direction !== wheelDirection && Math.abs(delta)>=16
  const fresh = !animation && now-lastWheel > gestureGap || reversed
  if (fresh) consumed = false
  lastWheel = now
  wheelDirection = direction
  consumed ||= settle(direction,Math.abs(delta),!fresh)
  if (consumed) event.preventDefault()
},{ passive:false })

addEventListener('keydown', event => {
  if (event.key === 'Escape') { stop(); return }
  if (!available() || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || !usableTarget(event.target) ||
      (event.target instanceof Element && event.target.closest('a,button,summary,[role="button"]'))) return
  if (!['PageDown','PageUp',' '].includes(event.key)) { stop(); return }
  if (event.repeat) {
    if (animation) event.preventDefault()
    return
  }
  const direction = event.key==='PageUp' || (event.key===' ' && event.shiftKey) ? -1 : 1
  if (settle(direction,innerHeight*.88)) event.preventDefault()
})

addEventListener('pointerdown',stop,{ passive:true })
addEventListener('touchstart',stop,{ passive:true })
addEventListener('resize',stop,{ passive:true })
addEventListener('hashchange',stop)
desktop.addEventListener('change',stop)
export {}
