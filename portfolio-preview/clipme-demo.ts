export {}

const endpoint = '/api/portfolio-demo/clipme'
const compact = matchMedia('(max-width: 640px)')
const labels = ['Device A', 'Device B']
const section = document.querySelector<HTMLElement>('#clipme-demo')!
const state = document.querySelector<HTMLElement>('#clipme-state')!
const devices = document.querySelector<HTMLElement>('.demo-devices')!
const reset = document.querySelector<HTMLButtonElement>('#clipme-reset')!
const deviceSwitch = document.querySelector<HTMLElement>('.device-switch')!
const switches = [...deviceSwitch.querySelectorAll('button')]
const panels = [...devices.querySelectorAll<HTMLElement>('[data-device]')].map(element => ({
  element,
  text: element.querySelector<HTMLTextAreaElement>('textarea')!,
  inbox: element.querySelector<HTMLElement>('[data-inbox]')!,
  sendText: element.querySelector<HTMLButtonElement>('[data-send-text]')!,
  sendFile: element.querySelector<HTMLButtonElement>('[data-send-file]')!,
  download: element.querySelector<HTMLButtonElement>('[data-download]')!,
  copy: element.querySelector<HTMLButtonElement>('[data-copy]')!,
  fileId: '',
}))
let token = ''
let active = 0
let busy = false

async function request(path = '', method = 'GET', text?: string) {
  const response = await fetch(endpoint + path, {
    method,
    headers: { 'x-portfolio-demo': 'local-preview', 'x-demo-session': token, 'Content-Type': 'application/json' },
    body: text === undefined ? undefined : JSON.stringify({ text }),
    signal: AbortSignal.timeout(4500),
  })
  if (!response.ok) throw new Error('ClipMe demo request failed.')
  return response
}

function showDevice(index: number) {
  active = index
  deviceSwitch.hidden = !compact.matches || !token
  for (const [panelIndex, panel] of panels.entries()) {
    panel.element.hidden = compact.matches && panelIndex !== active
    switches[panelIndex].setAttribute('aria-pressed', String(panelIndex === active))
  }
}

function setBusy(value: boolean) {
  busy = value
  reset.disabled = value
  for (const panel of panels) {
    panel.sendText.disabled = value
    panel.sendFile.disabled = value
  }
}

async function prepare() {
  setBusy(true)
  section.hidden = false
  state.textContent = 'Preparing a private room…'
  devices.hidden = true
  if (token) await request('', 'DELETE').catch(() => undefined)
  token = ''
  showDevice(0)
  try {
    const room = await request('', 'POST').then(response => response.json())
    token = room.token
    for (const [index, panel] of panels.entries()) {
      panel.text.value = panel.text.defaultValue
      panel.inbox.textContent = `Waiting for ${labels[1 - index]}.`
      panel.fileId = ''
      panel.download.hidden = true
      panel.copy.hidden = true
    }
    devices.hidden = false
    showDevice(0)
    state.textContent = 'Both device panels are connected. Send the prepared text or sample file.'
    reset.textContent = 'Reset demo'
  } catch {
    state.textContent = 'The live demo is unavailable. The original capture and transfer illustration are below.'
    reset.textContent = 'Retry demo'
  } finally {
    reset.hidden = false
    setBusy(false)
  }
}

async function send(index: number, file: boolean) {
  if (busy) return
  const value = panels[index].text.value
  if (!file && !value.trim()) {
    state.textContent = 'Enter some text before sending.'
    panels[index].text.focus()
    return
  }
  const receiver = panels[1 - index]
  setBusy(true)
  state.textContent = `Sending from ${labels[index]}…`
  try {
    if (file) {
      const shared = await request('/file', 'POST').then(response => response.json())
      for (const panel of panels) panel.download.hidden = true
      receiver.fileId = shared.id
      receiver.download.hidden = false
      receiver.copy.hidden = true
      receiver.inbox.textContent = `${shared.name} · ${shared.bytes} bytes`
    } else {
      await request('/text', 'POST', value)
      const received = await request('/text').then(response => response.json())
      receiver.inbox.textContent = received.text
      receiver.copy.hidden = !navigator.clipboard?.writeText
    }
    state.textContent = `${labels[1 - index]} received the ${file ? 'sample file' : 'text'}.`
    if (compact.matches) {
      showDevice(1 - index)
      switches[1 - index].focus({ preventScroll: true })
    }
  } catch {
    state.textContent = 'The transfer could not finish. Reset the demo to open a fresh room.'
  } finally {
    setBusy(false)
  }
}

for (const [index, panel] of panels.entries()) {
  panel.sendText.addEventListener('click', () => void send(index, false))
  panel.sendFile.addEventListener('click', () => void send(index, true))
  panel.copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(panel.inbox.textContent ?? '')
      state.textContent = 'Received text copied.'
    } catch {
      state.textContent = 'Clipboard access is unavailable. Select the received text to copy it.'
    }
  })
  panel.download.addEventListener('click', async () => {
    try {
      const response = await request('/file/' + panel.fileId)
      const url = URL.createObjectURL(await response.blob())
      const link = document.createElement('a')
      link.href = url
      link.download = 'clipme-sample.txt'
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch {
      state.textContent = 'The sample file is unavailable. Send it again to retry.'
    }
  })
  switches[index].addEventListener('click', () => showDevice(index))
}
compact.addEventListener('change', () => showDevice(active))
reset.addEventListener('click', () => void prepare())
void prepare()
