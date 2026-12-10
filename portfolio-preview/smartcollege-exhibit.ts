export {}

type Role = 'student' | 'cr' | 'teacher' | 'admin'
type Action = 'start' | 'role' | 'reset'
const exhibit = document.querySelector<HTMLElement>('#smartcollege-live')!
const tabs = exhibit.querySelector<HTMLElement>('.college-roles')!
const buttons = [...tabs.querySelectorAll<HTMLButtonElement>('[data-college-role]')]
const status = exhibit.querySelector<HTMLElement>('#college-status')!
const retry = exhibit.querySelector<HTMLButtonElement>('#college-retry')!
const reset = exhibit.querySelector<HTMLButtonElement>('#college-reset')!
const expand = exhibit.querySelector<HTMLAnchorElement>('#college-expand')!
const frame = exhibit.querySelector<HTMLIFrameElement>('#college-workspace')!
const capture = exhibit.querySelector<HTMLElement>('#college-capture')!
let role: Role | undefined
let busy = false
let readyTimer = 0
let sessionPoll = 0
let settleStartup: (ready: boolean) => void
export const smartCollegeStartup = new Promise<boolean>(resolve => { settleStartup = resolve })

function dispatch(type: string, detail: object) {
  window.dispatchEvent(new CustomEvent(`smartcollege:${type}`, { detail }))
}

function report(message: string) {
  settleStartup(false)
  exhibit.removeAttribute('data-workspace-ready')
  capture.hidden = false
  frame.hidden = true
  status.textContent = message
  retry.hidden = false
  dispatch('error', { message })
}

function openWorkspace(replyRole: Role) {
  const path = replyRole === 'admin' ? '/admin' : '/'
  exhibit.removeAttribute('data-workspace-ready')
  capture.hidden = false
  frame.hidden = false
  frame.src = path + '?embed=1'
  expand.href = path + '?smartcollege=1'
  status.textContent = 'Opening the workspace…'
  clearTimeout(readyTimer)
  readyTimer = window.setTimeout(() => report('The workspace took too long to respond.'), 18000)
}

async function change(action: Action, nextRole?: Role) {
  if (busy) return
  busy = true
  retry.hidden = true
  tabs.inert = true
  reset.disabled = true
  status.textContent = action === 'role' ? 'Switching workspace…' : action === 'reset' ? 'Resetting the demo…' : 'Preparing your workspace…'
  dispatch('loading', { action })
  try {
    const response = await fetch('/api/demo/' + action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(nextRole ? { role: nextRole } : {}),
      signal: AbortSignal.timeout(50000),
    })
    const result = await response.json() as { role?: Role; message?: string }
    if (!response.ok || !buttons.some(button => button.dataset.collegeRole === result.role)) {
      if (response.status === 401) expire()
      throw new Error(result.message || 'SmartCollege could not open the demo.')
    }
    if (action === 'reset') {
      for (const key of Object.keys(localStorage)) {
        if (key.startsWith('attendanceCustomSchedule:')) localStorage.removeItem(key)
      }
    }
    role = result.role!
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.collegeRole === role))
    tabs.hidden = false
    reset.hidden = false
    openWorkspace(role)
    if (action !== 'start') dispatch(action, { role })
    if (!sessionPoll) sessionPoll = window.setInterval(checkSession, 15000)
  } catch (error) {
    report(error instanceof Error && !(error instanceof SyntaxError) ? error.message : 'The SmartCollege demo service is unavailable.')
  } finally {
    busy = false
    tabs.inert = false
    reset.disabled = false
  }
}

function expire() {
  role = undefined
  frame.hidden = true
  frame.removeAttribute('src')
  expand.href = 'https://smartcollege.onrender.com/'
  reset.hidden = true
  tabs.hidden = true
  clearTimeout(readyTimer)
  report('Your demo session expired. Start a fresh session to continue.')
}

async function checkSession() {
  if (!role || busy) return
  const checkedRole = role
  try {
    const response = await fetch('/api/demo/session', { signal: AbortSignal.timeout(6000) })
    if (!busy && role === checkedRole && response.status === 401) expire()
  } catch {
    // A transient network error should not close a potentially live workspace.
  }
}

window.addEventListener('message', event => {
  if (!role || event.origin !== location.origin || event.source !== frame.contentWindow ||
    event.data?.type !== 'smartcollege:workspace-ready' || event.data.role !== role) return
  clearTimeout(readyTimer)
  status.textContent = ''
  retry.hidden = true
  frame.hidden = false
  exhibit.setAttribute('data-workspace-ready','')
  capture.hidden = true
  settleStartup(true)
  dispatch('ready', { role })
})
for (const button of buttons) {
  button.addEventListener('click', () => {
    const next = button.dataset.collegeRole as Role
    if (next !== role) void change('role', next)
  })
}
reset.addEventListener('click', () => void change('reset'))
retry.addEventListener('click', () => void change('start'))

const observer = new IntersectionObserver(([entry]) => {
  if (entry.isIntersecting) initializeSmartCollege()
}, { rootMargin: '240px' })
let initialized = false
export function initializeSmartCollege() {
  if (initialized) return
  initialized = true
  observer.disconnect()
  void change('start')
}
function initializeFromHash() {
  if (location.hash === '#smartcollege' || location.hash === '#smartcollege-live') initializeSmartCollege()
}
window.addEventListener('hashchange', initializeFromHash)
observer.observe(exhibit)
initializeFromHash()
