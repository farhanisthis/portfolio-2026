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
const workspaceState = exhibit.querySelector<HTMLElement>('.college-workspace-state')!
const shell = frame.parentElement!
const project = exhibit.closest<HTMLElement>('.project')!
const chapter = project.closest<HTMLElement>('.college-chapter')!
const mast = document.querySelector<HTMLElement>('.mast')!
const sideBySide = matchMedia('(min-width:1081px)')
const editorial = () => document.documentElement.hasAttribute('data-editorial-motion')
let role: Role | undefined
let busy = false
let readyTimer = 0
let sessionPoll = 0

function sizeWorkspace() {
  if (!sideBySide.matches) { shell.style.removeProperty('--college-height'); return }
  const spacing = [chapter,project].reduce((sum,node) => {
    const css = getComputedStyle(node)
    return sum+parseFloat(css.paddingTop)+parseFloat(css.paddingBottom)+parseFloat(css.borderTopWidth)+parseFloat(css.borderBottomWidth)
  },0)
  const viewport = visualViewport?.scale === 1 ? visualViewport.height : innerHeight
  const controls = shell.getBoundingClientRect().top-exhibit.getBoundingClientRect().top
  const available = viewport-mast.getBoundingClientRect().height-spacing-controls
  shell.style.setProperty('--college-height',Math.max(340,Math.min(880,Math.floor(available)))+'px')
}

let sizeFrame = 0
const dimensions = new ResizeObserver(() => {
  cancelAnimationFrame(sizeFrame)
  sizeFrame = requestAnimationFrame(sizeWorkspace)
})
for (const node of [mast,tabs,exhibit.querySelector('.college-toolbar')!]) dimensions.observe(node)
visualViewport?.addEventListener('resize',sizeWorkspace)
window.addEventListener('resize',sizeWorkspace)
document.fonts.ready.then(sizeWorkspace)
sizeWorkspace()

function dispatch(type: string, detail: object) {
  window.dispatchEvent(new CustomEvent(`smartcollege:${type}`, { detail }))
}

function report(message: string) {
  clearTimeout(readyTimer)
  readyTimer = 0
  exhibit.removeAttribute('data-workspace-ready')
  exhibit.removeAttribute('data-college-switching')
  delete exhibit.dataset.collegeSlide
  workspaceState.hidden = false
  frame.hidden = true
  buttons.forEach(button => {
    button.disabled = true
    button.removeAttribute('aria-disabled')
  })
  status.textContent = message
  retry.hidden = false
  dispatch('error', { message })
}

function openWorkspace(replyRole: Role) {
  const prefix = import.meta.env.DEV ? '' : '/smartcollege-workspace'
  const path = replyRole === 'admin' ? prefix + '/admin' : prefix || '/'
  expand.href = path + '?smartcollege=1'
  if (!exhibit.hasAttribute('data-college-switching')) status.textContent = 'Opening the workspace…'
  clearTimeout(readyTimer)
  readyTimer = window.setTimeout(() => report('The workspace took too long to respond.'), 18000)
  frame.src = path + '?embed=1'
}

async function requestDemo(action: Action, nextRole?: Role) {
  const options = {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(nextRole ? { role: nextRole } : {}),
    signal: AbortSignal.timeout(action === 'start' && !import.meta.env.DEV ? 100000 : 50000),
  }
  const url = '/api/demo/' + action
  let response = await fetch(url, options)
  // The gateway rejects a role change before it starts if a workspace request is in flight.
  for (const delay of [250, 500, 850, 1200]) {
    if (action !== 'role' || response.status !== 409) break
    if (response.body) await response.body.cancel()
    await new Promise(resolve => setTimeout(resolve, delay))
    response = await fetch(url, options)
  }
  return response
}

async function change(action: Action, nextRole?: Role) {
  if (busy || (editorial() && readyTimer)) return
  busy = true
  clearTimeout(readyTimer)
  readyTimer = 0
  exhibit.removeAttribute('data-workspace-ready')
  workspaceState.hidden = false
  const switching = editorial() && action === 'role' && !frame.hidden
  exhibit.toggleAttribute('data-college-switching', switching)
  const nextButton = buttons.find(button => button.dataset.collegeRole === nextRole)
  if (switching && nextButton) {
    const previousIndex = buttons.findIndex(button => button.dataset.collegeRole === role)
    exhibit.dataset.collegeSlide = buttons.indexOf(nextButton) > previousIndex ? 'forward' : 'back'
  } else {
    delete exhibit.dataset.collegeSlide
  }
  if (!switching) frame.hidden = true
  retry.hidden = true
  buttons.forEach(button => {
    if (switching) button.setAttribute('aria-disabled', 'true')
    else button.disabled = true
  })
  reset.disabled = true
  const nextLabel = nextButton?.lastChild?.textContent?.trim()
  status.textContent = switching ? `Switching to ${nextLabel ?? 'the selected workspace'}…` :
    action === 'role' ? 'Switching workspace…' : action === 'reset' ? 'Resetting the demo…' : 'Preparing your workspace…'
  dispatch('loading', { action, role: nextRole })
  try {
    const response = await requestDemo(action, nextRole)
    const result = await response.json() as { role?: Role; message?: string }
    if (!response.ok || !buttons.some(button => button.dataset.collegeRole === result.role)) {
      if (response.status === 401) { expire(); return }
      throw new Error(result.message || 'SmartCollege could not open the demo.')
    }
    if (action === 'reset') {
      for (const key of Object.keys(localStorage)) {
        if (key.startsWith('attendanceCustomSchedule:')) localStorage.removeItem(key)
      }
    }
    role = result.role!
    if (!editorial()) for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.collegeRole === role))
    reset.hidden = false
    openWorkspace(role)
    if (action !== 'start') dispatch(action, { role })
    if (!sessionPoll) sessionPoll = window.setInterval(checkSession, 15000)
  } catch (error) {
    report(error instanceof Error && !(error instanceof SyntaxError) ? error.message : 'The SmartCollege demo service is unavailable.')
  } finally {
    busy = false
    if (!readyTimer) reset.disabled = false
  }
}

function expire() {
  role = undefined
  frame.hidden = true
  frame.removeAttribute('src')
  expand.href = 'https://smartcollege.onrender.com/'
  reset.hidden = true
  buttons.forEach(button => button.setAttribute('aria-pressed','false'))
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
  if (!readyTimer || !role || event.origin !== location.origin || event.source !== frame.contentWindow ||
    event.data?.type !== 'smartcollege:workspace-ready' || event.data.role !== role) return
  clearTimeout(readyTimer)
  readyTimer = 0
  status.textContent = ''
  retry.hidden = true
  frame.hidden = false
  exhibit.removeAttribute('data-college-switching')
  exhibit.setAttribute('data-workspace-ready','')
  workspaceState.hidden = true
  buttons.forEach(button => {
    if (editorial()) button.setAttribute('aria-pressed', String(button.dataset.collegeRole === role))
    button.disabled = false
    button.removeAttribute('aria-disabled')
  })
  reset.disabled = false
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
}, { rootMargin: '75% 0px' })
let initialized = false
function initializeSmartCollege() {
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
