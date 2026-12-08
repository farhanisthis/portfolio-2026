import { chapters, clamp, duration, loadProgress } from '../entrance-motion/physics'
import { createEntranceScene, loadEntranceFont } from '../entrance-motion/scene'

const loadingDuration = chapters[0].duration
const projectWait = 2600

export async function startEntrance(projects: readonly Promise<boolean>[]) {
  const root = document.documentElement
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  if (!root.hasAttribute('data-entrance') || motion.matches) {
    root.removeAttribute('data-entrance')
    return
  }

  const content = [...document.querySelectorAll<HTMLElement>('body > header, body > main, body > footer')]
  const photo = document.querySelector<HTMLImageElement>('.workspace-photo')
  let scene: ReturnType<typeof createEntranceScene> | undefined
  let stopped = false
  let frame = 0
  const removed = new MutationObserver(() => {
    if (!root.hasAttribute('data-entrance')) finish()
  })
  const pinToTop = () => {
    if (scrollY !== 0) scrollTo({ top: 0, behavior: 'instant' })
  }
  function finish() {
    if (stopped) return
    stopped = true
    cancelAnimationFrame(frame)
    removed.disconnect()
    motion.removeEventListener('change', finish)
    removeEventListener('resize', finish)
    removeEventListener('scroll', pinToTop)
    root.removeAttribute('data-entrance')
    content.forEach(node => { node.inert = false })
    scene?.dispose()
  }

  content.forEach(node => { node.inert = true })
  pinToTop()
  removed.observe(root, { attributes: true, attributeFilter: ['data-entrance'] })
  motion.addEventListener('change', finish)
  addEventListener('resize', finish)
  addEventListener('scroll', pinToTop, { passive: true })

  const waitBegan = performance.now()
  const resources = [...projects, photo?.decode().then(() => true) ?? Promise.resolve(true)]
  let resolved = 0
  let ready = 0
  for (const resource of resources) {
    void resource.then(result => { if (result) ready++ }, () => {}).finally(() => { resolved++ })
  }

  try {
    await loadEntranceFont()
    if (stopped) return
    const renderer = scene = createEntranceScene()
    const start = performance.now()
    let previous = start
    let progress = 0
    let release: number | undefined
    renderer.draw(0, 0)

    function tick(now: number) {
      if (stopped) return
      try {
        if (release === undefined) {
          const mayRelease = resolved === resources.length || now - waitBegan >= projectWait
          const readiness = mayRelease ? 1 : ready / resources.length
          const elapsed = (now - start) / 1000
          const desired = loadProgress(Math.min(loadingDuration, elapsed * 2.5), readiness)
          progress += Math.max(0, desired - progress) * clamp((now - previous) / 95)
          if (mayRelease && progress >= .997) {
            release = now
            renderer.draw(loadingDuration)
          } else renderer.draw(0, progress)
        } else {
          const time = loadingDuration + (now - release) / 1000
          renderer.draw(time)
          if (time >= duration) {
            finish()
            return
          }
        }
        previous = now
        frame = requestAnimationFrame(tick)
      } catch {
        finish()
      }
    }

    frame = requestAnimationFrame(tick)
  } catch {
    finish()
  }
}
