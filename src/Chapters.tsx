import { useLayoutEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { ease } from './path'

export function Chapter({ id, title, label, animated, children }: {
  id: string
  title: string
  label: string
  animated: boolean
  children: ReactNode
}) {
  const chapter = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    const section = chapter.current
    if (!animated || !section) return
    let frame = 0
    function update() {
      frame = 0
      const height = window.innerHeight
      const progress = ease(0, 1, (height * 0.84 - section!.getBoundingClientRect().top) / (height * 0.72))
      section!.style.setProperty('--open', progress.toFixed(4))
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      section.style.removeProperty('--open')
    }
  }, [animated])

  return (
    <section className={`chapter chapter--${id}`} id={id} aria-labelledby={`${id}-title`} ref={chapter}>
      <div className="chapter__inner">
        <header className="chapter__heading">
          <p className="eyebrow">{label}</p>
          <h2 id={`${id}-title`} tabIndex={-1}>{title}<span>.</span></h2>
        </header>
        {children}
      </div>
    </section>
  )
}

export function JourneyContinuation({ animated }: { animated: boolean }) {
  return (
    <Chapter id="recent" label="2025–2026" title="From exploration to graduation" animated={animated}>
      <ol className="chronology">
        <li>
          <time dateTime="2025">2025</time>
          <h3>Explored data science</h3>
          <p>I started exploring data science and other areas of technology alongside web development.</p>
        </li>
        <li>
          <time dateTime="2026">2026</time>
          <h3>Graduated and explored AI-assisted development</h3>
          <p>I completed my BCA at Guru Gobind Singh Indraprastha University in July and began exploring how AI tools fit into my development work.</p>
        </li>
      </ol>
      <a className="text-link" href="#approach">See how I work</a>
    </Chapter>
  )
}

export function Approach({ animated }: { animated: boolean }) {
  return (
    <Chapter id="approach" label="Problem-solving" title="How I work through a problem" animated={animated}>
      <ol className="facets">
        <li><h3>Understand the cause</h3><p>I start by asking why the problem occurs.</p></li>
        <li><h3>Break it down</h3><p>I split the problem into pieces I can reason through.</p></li>
        <li><h3>Solve one piece at a time</h3><p>I work through the pieces step by step.</p></li>
      </ol>
      <p className="chapter__reflection">React was difficult for me at first. Working with it consistently helped me get more comfortable. Outside code, I enjoy music and exploring technology.</p>
    </Chapter>
  )
}
