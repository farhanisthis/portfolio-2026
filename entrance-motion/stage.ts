import '../portfolio-preview/style.css'
import { createEntranceScene, loadEntranceFont } from './scene'
// The lab uses the portfolio's actual layout and local assets. It does not open demo rooms.
const response = await fetch('/')
if (!response.ok) throw new Error('The portfolio preview could not be loaded.')
const page = new DOMParser().parseFromString(await response.text(), 'text/html')
for (const region of page.querySelectorAll('body > header, body > main, body > footer')) {
  region.querySelectorAll('iframe').forEach(frame => frame.removeAttribute('src'))
  document.body.append(document.importNode(region, true))
}

await loadEntranceFont()
const scene = createEntranceScene()

declare global {
  interface Window {
    motionStudy?: ReturnType<typeof createEntranceScene>
  }
}

addEventListener('resize', scene.resize)
window.motionStudy = scene
scene.draw(0)
window.dispatchEvent(new Event('motion-study-ready'))
