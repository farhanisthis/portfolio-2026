export {}

const origin = 'https://www.clipme.in'
const standaloneOrigin = 'https://clipme.in'
const localPort = import.meta.env.DEV ? import.meta.env.VITE_CLIPME_DEMO_PORT : undefined
const localOrigin = 'http://127.0.0.1:' + (/^\d{4,5}$/.test(localPort ?? '') ? localPort : '4320')
const channel = 'clipme-demo/v1'
const deviceNames = ['mobile','desktop'] as const
const exhibit = document.querySelector<HTMLElement>('#clipme-live')!
const guide = exhibit.querySelector<HTMLElement>('.clipme-guide')!
const roomLabel = exhibit.querySelector<HTMLElement>('#clipme-room')!
const external = exhibit.querySelector<HTMLAnchorElement>('#clipme-external')!
const status = exhibit.querySelector<HTMLElement>('#clipme-guide-status')!
const connection = exhibit.querySelector<HTMLElement>('#clipme-connection')!
const instructions = exhibit.querySelector<HTMLElement>('#clipme-instructions')!
const copySample = exhibit.querySelector<HTMLButtonElement>('#clipme-copy-sample')!
const prepareFile = exhibit.querySelector<HTMLButtonElement>('#clipme-prepare-file')!
const reset = exhibit.querySelector<HTMLButtonElement>('#clipme-new-room')!
const resetLabel = reset.querySelector('span')!
const switcher = exhibit.querySelector<HTMLElement>('.clipme-device-switch')!
const switches = [...switcher.querySelectorAll('button')]
const devices = exhibit.querySelector<HTMLElement>('.hosted-devices')!
const panels = [...devices.querySelectorAll<HTMLElement>('.hosted-device')]
const compact = matchMedia('(max-width: 1080px)')
const chapter = exhibit.closest<HTMLElement>('.work-chapter')!
const project = exhibit.closest<HTMLElement>('.project')!
const heading = chapter.querySelector<HTMLElement>('.section-heading')!
const footer = exhibit.querySelector<HTMLElement>('.clipme-stage-bar')!
const connector = devices.querySelector<HTMLElement>('.device-connection')!
const mast = document.querySelector<HTMLElement>('.mast')!
let active = compact.matches ? 1 : 0
let starting = false
let frameWatchdog = 0
type Session = { id: string; resetToken: string; frames: Record<typeof deviceNames[number], string> }
let session: (Session & { origin: string }) | undefined
const online = new Set<string>()
const ready = new Set<string>()
let settleStartup: (ready: boolean) => void
export const clipMeStartup = new Promise<boolean>(resolve => { settleStartup = resolve })

function fitDevices() {
  if (compact.matches) { devices.style.removeProperty('--clipme-device-width'); return }
  const number = (value: string) => parseFloat(value)||0
  const frameStyle = getComputedStyle(devices)
  const spacing = [chapter,project,devices].reduce((height,node) => {
    const css = getComputedStyle(node)
    return height+number(css.paddingTop)+number(css.paddingBottom)+number(css.borderTopWidth)+number(css.borderBottomWidth)
  },0)
  const controls = [heading,guide,footer].reduce((height,node) => {
    if (node.hidden) return height
    const css = getComputedStyle(node)
    return height+node.getBoundingClientRect().height+number(css.marginTop)+number(css.marginBottom)
  },0)
  const viewport = visualViewport?.scale === 1 ? visualViewport.height : innerHeight
  const rowHeight = viewport-mast.getBoundingClientRect().height-spacing-controls-number(frameStyle.marginTop)-1
  const horizontal = number(frameStyle.paddingLeft)+number(frameStyle.paddingRight)+2*number(frameStyle.columnGap)+connector.getBoundingClientRect().width
  const phoneFloor = number(getComputedStyle(root).fontSize)*11
  const laptopFloor = 515
  const laptopToPhone = 3.35
  // The frame artwork keeps its intrinsic proportions. The minimum device widths
  // allow the chapter to overflow rather than squeeze the two app viewports.
  const phoneLimit = rowHeight*897/1752
  const laptopLimit = rowHeight*1586/992
  const fitted = Math.min(phoneLimit*(1+laptopToPhone),laptopLimit+Math.max(phoneFloor,laptopLimit/laptopToPhone))
  devices.style.setProperty('--clipme-device-width',Math.floor(horizontal+Math.max(phoneFloor+laptopFloor,fitted))+'px')
}

const root = document.documentElement
let fitFrame = 0
const fitObserver = new ResizeObserver(() => {
  cancelAnimationFrame(fitFrame)
  fitFrame = requestAnimationFrame(fitDevices)
})
for (const node of [mast,heading,guide,footer]) fitObserver.observe(node)
visualViewport?.addEventListener('resize',fitDevices)
window.addEventListener('resize',fitDevices)

function showDevice(index: number) {
  active = index
  switcher.hidden = !compact.matches
  for (const [panelIndex, panel] of panels.entries()) {
    panel.hidden = compact.matches && panelIndex !== index
    switches[panelIndex].setAttribute('aria-pressed', String(panelIndex === index))
  }
}

function mountFrames(urls: string[], frameOrigin: string) {
  exhibit.setAttribute('data-compact-demo', '')
  for (const [index, panel] of panels.entries()) {
    const frame = document.createElement('iframe')
    frame.title = 'ClipMe live app in Device ' + (index === 0 ? 'A' : 'B')
    frame.allow = `clipboard-write ${frameOrigin}`
    frame.referrerPolicy = 'no-referrer'
    frame.hidden = true
    frame.src = urls[index]
    const screen = panel.querySelector('.device-screen')!
    screen.querySelector('iframe')?.remove()
    screen.append(frame)
  }
  showDevice(active)
  clearTimeout(frameWatchdog)
  frameWatchdog = window.setTimeout(() => {
    if (ready.size === 2) return
    connection.textContent = 'Live preview unavailable · Reset room'
    instructions.textContent = 'Try resetting the room or open ClipMe in a new tab.'
    settleStartup(false)
  },6500)
}

async function requestSession(at: string, previous?: Session) {
  const url = at + '/api/demo/sessions' + (previous ? `/${encodeURIComponent(previous.id)}/reset` : '')
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(previous ? { resetToken: previous.resetToken } : {}),
    signal: AbortSignal.timeout(at === localOrigin ? 3500 : 15000),
  })
  if (!response.ok) throw new Error('Compact session unavailable')
  const result = await response.json() as Partial<Session>
  if (typeof result.id !== 'string' || !/^D-[A-F0-9]{32}$/.test(result.id) || typeof result.resetToken !== 'string') throw new Error('Invalid demo session')
  for (const device of deviceNames) {
    const frame = new URL(result.frames?.[device] ?? '',at)
    if (frame.origin !== at || frame.pathname !== '/embed/' + result.id
      || frame.searchParams.get('device') !== device || frame.searchParams.get('parent') !== location.origin
      || !frame.hash.startsWith('#access=')) throw new Error('Invalid demo frame')
  }
  return { ...result as Session, origin: at }
}

async function openRoom() {
  if (starting) return
  starting = true
  reset.disabled = true
  status.textContent = ''
  exhibit.removeAttribute('data-connected')
  connection.textContent = 'Preparing room…'
  if (!session) {
    instructions.textContent = 'Starting the live demo…'
    copySample.disabled = true
  }
  const previous = session
  try {
    if (previous) {
      try { session = await requestSession(previous.origin,previous) }
      catch { session = await requestSession(previous.origin) }
    } else {
      for (const at of import.meta.env.DEV ? [localOrigin,origin] : [origin]) {
        try { session = await requestSession(at); break }
        catch { /* The hosted standalone room is still available. */ }
      }
    }
    if (session) {
      resetLabel.textContent = 'Reset room'
      online.clear()
      ready.clear()
      roomLabel.textContent = session.id.slice(-4)
      connection.textContent = 'Connecting the two devices…'
      external.href = standaloneOrigin + '/'
      external.textContent = 'Open standalone app ↗'
      instructions.textContent = 'Share from either device to see it on the other.'
      prepareFile.hidden = false
      mountFrames(deviceNames.map(device => new URL(session!.frames[device],session!.origin).href),session.origin)
    } else {
      connection.textContent = 'Live demo unavailable'
      resetLabel.textContent = 'Try again'
      instructions.textContent = 'Retry the demo or open ClipMe in a new tab.'
      settleStartup(false)
    }
  } catch {
    connection.textContent = 'Room reset failed'
    status.textContent = 'Try resetting the room again.'
  } finally {
    starting = false
    reset.disabled = false
  }
}

function send(index: number, type: string) {
  if (!session) return
  panels[index].querySelector('iframe')?.contentWindow?.postMessage({ channel, sessionId: session.id, type },session.origin)
}

addEventListener('message', event => {
  if (!session || event.origin !== session.origin) return
  const index = panels.findIndex(panel => panel.querySelector('iframe')?.contentWindow === event.source)
  const data = event.data
  if (index < 0 || !data || data.channel !== channel || data.sessionId !== session.id || data.device !== deviceNames[index]) return
  if (data.type === 'app-ready' && !ready.has(data.device)) {
    ready.add(data.device)
    panels[index].querySelector('iframe')!.hidden = false
    if (ready.size === 2) {
      clearTimeout(frameWatchdog)
      instructions.textContent = 'Share from either device to see it on the other.'
    }
    if (index === 0) send(0,'load-sample-text')
  }
  if (data.type === 'status') {
    if (data.state === 'connected' && data.peer === true) online.add(data.device)
    else online.delete(data.device)
    const unavailable = data.state === 'ended' || data.state === 'unavailable'
    const frame = panels[index].querySelector('iframe')!
    if (unavailable) frame.hidden = true
    else if (data.state === 'connected' && ready.has(data.device)) frame.hidden = false
    if (online.size === 2) settleStartup(true)
    else if (unavailable) settleStartup(false)
    exhibit.toggleAttribute('data-connected',online.size === 2)
    copySample.disabled = online.size !== 2
    connection.textContent = online.size === 2 ? 'Both devices connected' : unavailable ? 'Connection unavailable · Reset room' : 'Connecting the two devices…'
  }
  if (data.type === 'file-received') {
    if (!root.hasAttribute('data-editorial-motion')) status.textContent = `${index === 0 ? 'Phone' : 'Laptop'} received a file.`
  }
  if (root.hasAttribute('data-editorial-motion') && (data.type === 'text-received' || data.type === 'file-received')) {
    exhibit.dispatchEvent(new CustomEvent('clipme:study-received', {
      detail: { recipient: panels[index], toLaptop: index === 1, type: data.type },
    }))
  }
  if (data.type === 'transfer-failed') status.textContent = 'The transfer failed. Check the sending device for details.'
})

copySample.addEventListener('click', () => {
  showDevice(0)
  send(0,'load-sample-text')
  send(1,'show-text')
})
prepareFile.addEventListener('click', () => {
  showDevice(0)
  send(1,'show-files')
  send(0,'prepare-sample-file')
})
reset.addEventListener('click', () => void openRoom())
switches.forEach((button, index) => button.addEventListener('click', () => showDevice(index)))
compact.addEventListener('change', () => showDevice(active))

const observer = new IntersectionObserver(([entry]) => {
  if (entry.isIntersecting) initializeClipMe()
}, { rootMargin: '180px' })
let initialized = false
export function initializeClipMe() {
  if (initialized) return
  initialized = true
  observer.disconnect()
  guide.hidden = false
  void openRoom()
}
observer.observe(exhibit)
showDevice(active)
