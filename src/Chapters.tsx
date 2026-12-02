import type { ReactNode } from 'react'
import type { ChapterId } from './story'

export function Chapter({ id, title, label, animated, children }: {
  id: ChapterId
  title: string
  label: string
  animated: boolean
  children: ReactNode
}) {
  return (
    <section className={`chapter chapter--${id}`} id={animated ? undefined : id} data-story-panel={id} aria-labelledby={`${id}-title`}>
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
