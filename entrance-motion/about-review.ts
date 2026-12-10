export {}

const screen = document.querySelector('iframe')!
const scrub = document.querySelector<HTMLInputElement>('#progress')!
const speed = document.querySelector<HTMLSelectElement>('#speed')!
const status = document.querySelector('#review-status')!
const phases = [0, .17, .38, .72, 1]
let position = 0
let animation = 0
const review = () => (screen.contentWindow as (Window & { aboutMotionReview?: { ready: () => boolean; seek: (p: number, reverse?: boolean) => void } }) | null)?.aboutMotionReview

function draw(p: number, reverse = false) {
  position = p
  scrub.value = String(p)
  review()?.seek(p, reverse)
}

function play(from: number, to: number) {
  cancelAnimationFrame(animation)
  const started = performance.now()
  draw(from, to < from)
  function tick(now: number) {
    const step = Math.min(Math.abs(to - from), (now - started) * Number(speed.value) / 2300)
    draw(from + Math.sign(to - from) * step, to < from)
    if (step < Math.abs(to - from)) animation = requestAnimationFrame(tick)
  }
  animation = requestAnimationFrame(tick)
}

document.querySelector('#play')!.addEventListener('click', () => play(position >= 1 ? 0 : position, 1))
document.querySelector('#reverse')!.addEventListener('click', () => play(position <= 0 ? 1 : position, 0))
document.querySelector('#replay')!.addEventListener('click', () => play(0, 1))
scrub.addEventListener('input', () => { cancelAnimationFrame(animation); draw(scrub.valueAsNumber) })
for (const control of document.querySelectorAll<HTMLButtonElement>('[data-phase]')) {
  const index = Number(control.dataset.phase)
  control.addEventListener('click', () => play(phases[index], phases[index + 1]))
}
const poll = window.setInterval(() => {
  if (!review()?.ready()) return
  clearInterval(poll)
  clearTimeout(feedback)
  draw(0)
  status.remove()
  for (const button of document.querySelectorAll('button')) button.disabled = false
  scrub.disabled = false
}, 100)
const feedback = window.setTimeout(() => {
  clearInterval(poll)
  status.textContent = 'Use a taller or wider preview to review the motion. The page shows the static chapter in compact or reduced-motion layouts.'
}, 4000)
