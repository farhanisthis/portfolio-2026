export {}

const origin = 'https://clipme-n9we.onrender.com'
const sample = 'Hello from Device A! This text was shared through ClipMe.'
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
const exhibit = document.querySelector<HTMLElement>('#clipme-live')!
const guide = exhibit.querySelector<HTMLElement>('.clipme-guide')!
const roomLabel = exhibit.querySelector<HTMLElement>('#clipme-room')!
const external = exhibit.querySelector<HTMLAnchorElement>('#clipme-external')!
const status = exhibit.querySelector<HTMLElement>('#clipme-guide-status')!
const connection = exhibit.querySelector<HTMLElement>('#clipme-connection')!
const switcher = exhibit.querySelector<HTMLElement>('.clipme-device-switch')!
const switches = [...switcher.querySelectorAll('button')]
const devices = exhibit.querySelector<HTMLElement>('.hosted-devices')!
const panels = [...devices.querySelectorAll<HTMLElement>('.hosted-device')]
const compact = matchMedia('(max-width: 960px)')
let active = 0
let room = ''

function showDevice(index: number) {
  active = index
  switcher.hidden = !compact.matches
  for (const [panelIndex, panel] of panels.entries()) {
    panel.hidden = compact.matches && panelIndex !== index
    switches[panelIndex].setAttribute('aria-pressed', String(panelIndex === index))
  }
}

function openRoom() {
  let next: string
  do {
    next = Array.from(crypto.getRandomValues(new Uint16Array(4)), value => alphabet[value % alphabet.length]).join('')
  } while (next === room)
  room = next
  const url = origin + '/room/' + room
  roomLabel.textContent = room
  external.href = url
  connection.textContent = 'Opening both devices…'
  let loaded = 0
  for (const [index, panel] of panels.entries()) {
    const frame = document.createElement('iframe')
    frame.title = 'ClipMe live app in Device ' + (index === 0 ? 'A' : 'B')
    frame.allow = `clipboard-read ${origin}; clipboard-write ${origin}`
    frame.referrerPolicy = 'strict-origin-when-cross-origin'
    frame.addEventListener('load', () => {
      if (room !== next) return
      loaded++
      if (loaded === panels.length) connection.textContent = 'Both views opened · Live connection status in ClipMe'
    }, { once: true })
    frame.src = url
    panel.querySelector('.device-shell')!.replaceChildren(frame)
  }
  showDevice(0)
  status.textContent = ''
}

exhibit.querySelector<HTMLButtonElement>('#clipme-copy-sample')!.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(sample)
    status.textContent = 'Sample copied. Select Paste & Sync in Device A.'
  } catch {
    status.textContent = `Type or copy this sample into Device A: “${sample}”`
  }
})
exhibit.querySelector<HTMLButtonElement>('#clipme-new-room')!.addEventListener('click', openRoom)
switches.forEach((button, index) => button.addEventListener('click', () => showDevice(index)))
compact.addEventListener('change', () => { if (room) showDevice(active) })

const observer = new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) return
  observer.disconnect()
  guide.hidden = false
  devices.hidden = false
  openRoom()
}, { rootMargin: '180px' })
observer.observe(exhibit)
