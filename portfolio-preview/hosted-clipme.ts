export {}

const origin = 'https://clipme-n9we.onrender.com'
const standaloneOrigin = 'https://clipme.in'
const localOrigin = 'http://127.0.0.1:4320'
const channel = 'clipme-demo/v1'
const deviceNames = ['mobile','desktop'] as const
const sample = 'Hello from Device A! This text was shared through ClipMe.'
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
const exhibit = document.querySelector<HTMLElement>('#clipme-live')!
const guide = exhibit.querySelector<HTMLElement>('.clipme-guide')!
const roomLabel = exhibit.querySelector<HTMLElement>('#clipme-room')!
const external = exhibit.querySelector<HTMLAnchorElement>('#clipme-external')!
const status = exhibit.querySelector<HTMLElement>('#clipme-guide-status')!
const connection = exhibit.querySelector<HTMLElement>('#clipme-connection')!
const instructions = exhibit.querySelector<HTMLElement>('#clipme-instructions')!
const copySample = exhibit.querySelector<HTMLButtonElement>('#clipme-copy-sample')!
const sampleLabel = copySample.querySelector('span')!
const downloadSample = exhibit.querySelector<HTMLAnchorElement>('a[download]')!
const prepareFile = exhibit.querySelector<HTMLButtonElement>('#clipme-prepare-file')!
const reset = exhibit.querySelector<HTMLButtonElement>('#clipme-new-room')!
const switcher = exhibit.querySelector<HTMLElement>('.clipme-device-switch')!
const switches = [...switcher.querySelectorAll('button')]
const devices = exhibit.querySelector<HTMLElement>('.hosted-devices')!
const panels = [...devices.querySelectorAll<HTMLElement>('.hosted-device')]
const compact = matchMedia('(max-width: 1080px)')
let active = 0
let room = ''
let starting = false
type Session = { id: string; resetToken: string; frames: Record<typeof deviceNames[number], string> }
let session: (Session & { origin: string }) | undefined
const online = new Set<string>()
const ready = new Set<string>()

function showDevice(index: number) {
  active = index
  switcher.hidden = !compact.matches
  for (const [panelIndex, panel] of panels.entries()) {
    panel.hidden = compact.matches && panelIndex !== index
    switches[panelIndex].setAttribute('aria-pressed', String(panelIndex === index))
  }
}

function mountFrames(urls: string[], frameOrigin: string, isolated: boolean) {
  exhibit.toggleAttribute('data-compact-demo', isolated)
  let loaded = 0
  for (const [index, panel] of panels.entries()) {
    const frame = document.createElement('iframe')
    frame.title = 'ClipMe live app in Device ' + (index === 0 ? 'A' : 'B')
    frame.allow = isolated ? `clipboard-write ${frameOrigin}` : `clipboard-read ${frameOrigin}; clipboard-write ${frameOrigin}`
    frame.referrerPolicy = 'no-referrer'
    frame.addEventListener('load', () => {
      loaded++
      if (!isolated && frame.isConnected && loaded === panels.length) connection.textContent = 'Both views opened · Connection status in ClipMe'
    }, { once: true })
    frame.src = urls[index]
    panel.querySelector('.device-screen')!.replaceChildren(frame)
  }
  devices.hidden = false
  showDevice(0)
}

function openSharedRoom() {
  let next: string
  do {
    next = Array.from(crypto.getRandomValues(new Uint16Array(4)), value => alphabet[value % alphabet.length]).join('')
  } while (next === room)
  room = next
  const url = origin + '/room/' + room
  roomLabel.textContent = room
  external.href = standaloneOrigin + '/room/' + room
  external.textContent = 'Open full-size app ↗'
  connection.textContent = 'Opening both devices…'
  mountFrames([url,url],origin,false)
}

async function requestSession(at: string, previous?: Session) {
  const url = at + '/api/demo/sessions' + (previous ? `/${encodeURIComponent(previous.id)}/reset` : '')
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(previous ? { resetToken: previous.resetToken } : {}),
    signal: AbortSignal.timeout(3500),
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
      online.clear()
      ready.clear()
      room = session.id
      roomLabel.textContent = room.slice(-4)
      connection.textContent = 'Connecting the two devices…'
      external.href = standaloneOrigin + '/'
      external.textContent = 'Open standalone app ↗'
      instructions.textContent = 'Press Sync now on the phone to see the text on the laptop.'
      sampleLabel.textContent = 'Load sample text'
      downloadSample.hidden = true
      prepareFile.hidden = false
      mountFrames(deviceNames.map(device => new URL(session!.frames[device],session!.origin).href),session.origin,true)
    } else openSharedRoom()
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
    if (index === 0) send(0,'load-sample-text')
  }
  if (data.type === 'status') {
    if (data.state === 'connected' && data.peer === true) online.add(data.device)
    else online.delete(data.device)
    const unavailable = data.state === 'ended' || data.state === 'unavailable'
    exhibit.toggleAttribute('data-connected',online.size === 2)
    connection.textContent = online.size === 2 ? 'Both devices connected' : unavailable ? 'Connection unavailable · Reset room' : 'Connecting the two devices…'
  }
  if (data.type === 'file-received') {
    status.textContent = `${index === 0 ? 'Phone' : 'Laptop'} received a file.`
  }
  if (data.type === 'transfer-failed') status.textContent = 'The transfer failed. Check the sending device for details.'
})

copySample.addEventListener('click', async () => {
  if (session) {
    showDevice(0)
    send(0,'load-sample-text')
    send(1,'show-text')
    return
  }
  try {
    await navigator.clipboard.writeText(sample)
    status.textContent = 'Sample copied. Select Paste & Sync in Device A.'
  } catch {
    status.textContent = `Type or copy this sample into Device A: “${sample}”`
  }
})
prepareFile.addEventListener('click', () => {
  showDevice(0)
  send(1,'show-files')
  send(0,'prepare-sample-file')
})
reset.addEventListener('click', () => void openRoom())
switches.forEach((button, index) => button.addEventListener('click', () => showDevice(index)))
compact.addEventListener('change', () => { if (room) showDevice(active) })

const observer = new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) return
  observer.disconnect()
  guide.hidden = false
  void openRoom()
}, { rootMargin: '180px' })
observer.observe(exhibit)
