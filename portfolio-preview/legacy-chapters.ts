export {}

const intro = document.querySelector<HTMLElement>('.intro')!
const about = document.querySelector<HTMLElement>('.about-chapter')!
const technology = document.querySelector<HTMLElement>('.technologies-chapter')!
const template = document.createElement('template')
template.innerHTML = `
  <div class="intro-sequence">
    <div class="intro-stage">
      <div class="intro-sheet"></div>
      <canvas class="technology-motion-layer" aria-hidden="true" hidden></canvas>
      <canvas class="about-ink" aria-hidden="true" hidden></canvas>
      <div class="about-moving-period" aria-hidden="true" hidden></div>
    </div>
    <span class="about-stop" aria-hidden="true"></span>
    <span class="technology-stop" aria-hidden="true"></span>
  </div>
`
const sequence = template.content.firstElementChild!
intro.before(sequence)
sequence.querySelector('.intro-sheet')!.append(intro)
sequence.querySelector('.intro-sheet')!.after(about)
sequence.after(technology)
void import('./about-motion')
