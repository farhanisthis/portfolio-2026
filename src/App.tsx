// @refresh reset
import { Component, lazy, Suspense, useCallback, useEffect, useLayoutEffect, useState } from 'react'
import type { CSSProperties, MouseEvent, ReactNode } from 'react'
import { useMotion } from './motion'
import { Approach } from './Chapters'
import Exhibition from './Exhibition'
import { Learning, NextChapter } from './NextChapter'
import { githubProfile } from './profile'
import ScatterPreview from './ScatterPreview'
import { lastBeat, projectStops, stops } from './story'
import './styles.css'

const WaterScene = lazy(() => import('./WaterScene'))

const milestones = [
  { year: '2021', title: 'Started with Python', description: 'I began learning Python in school.' },
  { year: '2023', title: 'Started my BCA', description: 'During my degree, I became interested in web development.' },
  { year: '2024', title: 'Began building for the web', description: 'I learned HTML, CSS, JavaScript and React, and built Netflix and Spotify clones for practice.' },
  { year: '2025', title: 'Explored data science', description: 'I started exploring data science and other areas of technology alongside web development.' },
  { year: '2026', title: 'Graduated and explored AI-assisted development', description: 'I completed my BCA at Guru Gobind Singh Indraprastha University in July and began exploring how AI tools fit into my development work.' },
]

function focusChapter(event: MouseEvent<HTMLAnchorElement>, synchronize: () => void) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  const id = event.currentTarget.hash.slice(1)
  const heading = id === 'arrival' ? 'name' : id === 'beginnings' || id === 'recent' ? 'journey' : `${id}-title`
  requestAnimationFrame(() => {
    synchronize()
    document.getElementById(heading)?.focus({ preventScroll: true })
  })
}

class SceneBoundary extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { this.props.onFail() }
  render() { return this.state.failed ? null : this.props.children }
}

export default function App() {
  const [mode, setMode] = useState<'checking' | 'animated' | 'static'>('checking')
  const [ready, setReady] = useState(false)
  const [selected, setSelected] = useState(0)
  const animated = mode === 'animated'
  const motion = useMotion(animated, setSelected)
  const navigate = (event: MouseEvent<HTMLAnchorElement>) => focusChapter(event, () => motion.synchronize.current?.())
  const selectProject = (index: number, animate = false) => {
    if (animated) motion.goToBeat(projectStops[index], animate)
    else setSelected(index)
  }
  const markReady = useCallback(() => setReady(true), [])
  const unavailable = useCallback(() => {
    setReady(false)
    setMode('static')
  }, [])

  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce), (max-width: 650px), (max-height: 520px)')
    let capable: boolean | undefined
    const check = () => {
      if (media.matches) {
        unavailable()
        return
      }
      if (capable === undefined) {
        try {
          const probe = document.createElement('canvas').getContext('webgl2')
          capable = Boolean(probe)
          probe?.getExtension('WEBGL_lose_context')?.loseContext()
        } catch {
          capable = false
        }
      }
      setMode(capable ? 'animated' : 'static')
    }
    check()
    media.addEventListener('change', check)
    return () => media.removeEventListener('change', check)
  }, [unavailable])

  useLayoutEffect(() => {
    if (mode === 'checking') return
    const entry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
    const saved = history.state?.portfolioPagePosition
    if (entry?.type === 'reload') {
      window.scrollTo(0, 0)
      motion.synchronize.current?.()
      return
    }
    if (typeof saved === 'number' && entry?.type === 'back_forward') {
      const length = document.documentElement.scrollHeight - innerHeight
      window.scrollTo(0, saved * length)
      motion.synchronize.current?.()
      return
    }
    const id = location.hash.slice(1)
    const destination = id && document.getElementById(id)
    if (destination) {
      destination.scrollIntoView()
      motion.synchronize.current?.()
    }
  }, [mode, motion.synchronize])

  useEffect(() => {
    if (mode === 'checking') return
    const save = () => {
      const progress = window.scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)
      if (history.state?.portfolioPagePosition !== progress) {
        history.replaceState({ ...history.state, portfolioPagePosition: progress }, '')
      }
    }
    const saveIfHidden = () => { if (document.hidden) save() }
    window.addEventListener('scrollend', save)
    window.addEventListener('pagehide', save)
    document.addEventListener('visibilitychange', saveIfHidden)
    return () => {
      window.removeEventListener('scrollend', save)
      window.removeEventListener('pagehide', save)
      document.removeEventListener('visibilitychange', saveIfHidden)
    }
  }, [mode])

  useEffect(() => {
    if (!animated || ready) return
    const watchdog = window.setTimeout(unavailable, 15000)
    return () => window.clearTimeout(watchdog)
  }, [animated, ready, unavailable])

  useLayoutEffect(() => {
    if (ready) motion.stage.current?.style.removeProperty('--intro-alpha')
  }, [ready, motion.stage])

  return (
    <div className="world" data-mode={mode} data-ready={ready}>
      <a className="skip" href="#arrival" onClick={navigate}>Skip to introduction</a>
      <header className="site-header">
        <a className="wordmark" href="#arrival" aria-label="Farhan Ali, introduction" onClick={navigate}>FA<span>.</span></a>
        <nav aria-label="Portfolio">
          <a href="#arrival" onClick={navigate}>Introduction</a>
          <a href="#beginnings" onClick={navigate}>Journey</a>
          <a href="#approach" onClick={navigate}>Approach</a>
          <a href="#work" onClick={navigate}>Work</a>
          <a href="#learning" onClick={navigate}>Skills</a>
          <a href="#contact" onClick={navigate}>Contact</a>
          <a className="site-header__github" href={githubProfile}>GitHub</a>
        </nav>
      </header>
      <main>
        <div ref={motion.track} className={`experience${animated ? ' experience--animated' : ''}`}
          style={animated ? { '--travel': `${lastBeat * 100}svh` } as CSSProperties : undefined}>
          {animated && Object.entries(stops).map(([id, beat]) => (
            <div key={id} id={id} className="scroll-stop" style={{ '--stop': beat / lastBeat } as CSSProperties} />
          ))}
          <div ref={motion.stage} className={`stage${ready ? ' stage--ready' : ''}`}>
            {animated && !ready && <ScatterPreview />}
            <section className="identity" id={animated ? undefined : 'arrival'} data-story-panel="arrival" aria-labelledby="name">
              <p className="eyebrow">Developer portfolio</p>
              <h1 id="name" tabIndex={-1}>Farhan Ali<span>.</span></h1>
              <p className="identity__lead">A developer in the making.</p>
              <p className="identity__detail">Computer applications graduate in New Delhi, looking for my first developer role.</p>
              <a className="text-link continue" href="#beginnings" onClick={navigate}>Explore my journey</a>
            </section>
            {animated && (
              <div className="sculpture" aria-hidden="true">
                <SceneBoundary onFail={unavailable}>
                  <Suspense fallback={null}>
                    <WaterScene motion={motion} ready={markReady} unavailable={unavailable} />
                  </Suspense>
                </SceneBoundary>
              </div>
            )}
            <section id={animated ? undefined : 'beginnings'} data-story-panel="beginnings" aria-labelledby="journey" className="journey">
              <div className="journey__heading">
                <p className="eyebrow">Beginnings</p>
                <h2 id="journey" tabIndex={-1}>The learning path<span>.</span></h2>
              </div>
              <div className="stations">
                {milestones.map(({ year, title, description }, index) => (
                  <article key={year} id={!animated && index === 3 ? 'recent' : undefined} className={`station station--${index}`} aria-labelledby={`milestone-${year}`} style={{
                    '--x': `var(--station-${index}-x, 50%)`,
                    '--y': `var(--station-${index}-y, 60%)`,
                    '--leader': `var(--station-${index}-leader, 0px)`,
                  } as CSSProperties}>
                    <time dateTime={year}>{year}</time>
                    <h3 id={`milestone-${year}`}>{title}</h3>
                    <p>{description}</p>
                  </article>
                ))}
              </div>
              {animated && <a className="text-link back journey__advance" href="#recent" onClick={navigate}>Continue the journey</a>}
              <a className="text-link back journey__exit" href="#approach" onClick={navigate}>See how I work</a>
            </section>
            <Approach animated={animated} />
            <Exhibition animated={animated} selected={selected} select={selectProject} />
            <Learning animated={animated} />
            <NextChapter animated={animated} />
            {animated && <div className="scroll-guide" aria-hidden="true"><span />Scroll to unfold</div>}
            {animated && !ready && (
              <button className="skip-entrance" type="button" onClick={() => {
                if (!motion.skipEntrance.current?.()) unavailable()
              }}>Skip intro animation</button>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
