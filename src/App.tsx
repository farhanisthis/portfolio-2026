// @refresh reset
import { Component, lazy, Suspense, useCallback, useEffect, useLayoutEffect, useState } from 'react'
import type { CSSProperties, MouseEvent, ReactNode } from 'react'
import { introductionStop, journeyStop, landings } from './folds'
import { useMotion } from './motion'
import './styles.css'

const FoldSurface = lazy(() => import('./FoldSurface'))
const Inspector = import.meta.env.DEV ? lazy(() => import('./Inspector')) : null

const milestones = [
  { year: '2021', title: 'Started with Python', description: 'I began learning Python in school.' },
  { year: '2023', title: 'Started my BCA', description: 'During my degree, I became interested in web development.' },
  { year: '2024', title: 'Began building for the web', description: 'I learned HTML, CSS, JavaScript and React, and built Netflix and Spotify clones for practice.' },
]

function focusChapter(event: MouseEvent<HTMLAnchorElement>) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  const headingId = event.currentTarget.hash === '#arrival' ? 'name' : 'journey'
  requestAnimationFrame(() => document.getElementById(headingId)?.focus({ preventScroll: true }))
}

class SceneBoundary extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { this.props.onFail() }
  render() { return this.state.failed ? null : this.props.children }
}

export default function App() {
  const [mode, setMode] = useState<'checking' | 'enabled' | 'static' | 'unavailable'>('checking')
  const [ready, setReady] = useState(false)
  const animated = mode === 'enabled'
  const motion = useMotion(animated)
  const markReady = useCallback(() => setReady(true), [])
  const unavailable = useCallback(() => {
    setReady(false)
    setMode('unavailable')
  }, [])

  useEffect(() => {
    const compact = window.matchMedia('(prefers-reduced-motion: reduce), (max-width: 650px), (max-height: 550px)')
    let support: boolean | undefined
    const check = () => {
      if (compact.matches) {
        setReady(false)
        setMode('static')
        return
      }
      if (support === undefined) {
        try {
          const probe = document.createElement('canvas').getContext('webgl2')
          support = Boolean(probe)
          probe?.getExtension('WEBGL_lose_context')?.loseContext()
        } catch {
          support = false
        }
      }
      setMode(support ? 'enabled' : 'unavailable')
    }
    check()
    compact.addEventListener('change', check)
    return () => compact.removeEventListener('change', check)
  }, [])

  useLayoutEffect(() => {
    if (mode === 'checking') return
    const id = window.location.hash.slice(1)
    if (id === 'arrival' || id === 'beginnings') document.getElementById(id)?.scrollIntoView()
  }, [mode])

  return (
    <>
      <a className="skip" href="#arrival" onClick={focusChapter}>Skip to introduction</a>
      <header className="site-header">
        <a className="wordmark" href="#arrival" onClick={focusChapter} aria-label="Farhan Ali, introduction">
          <span aria-hidden="true" className="wordmark__fold" />
          Farhan Ali
        </a>
        <nav aria-label="Portfolio">
          <a href="#arrival" onClick={focusChapter}>Introduction</a>
          <a href="#beginnings" onClick={focusChapter}>Journey</a>
          <a className="source-link" href="https://github.com/farhanisthis">GitHub</a>
        </nav>
      </header>

      <main ref={motion.track} className={`experience${animated ? ' experience--animated' : ''}`}>
        {animated && (
          <>
            <div id="arrival" className="scroll-stop" style={{ '--stop': introductionStop } as CSSProperties} tabIndex={-1} aria-label="Introduction" />
            <div id="beginnings" className="scroll-stop" style={{ '--stop': journeyStop } as CSSProperties} tabIndex={-1} aria-label="Journey" />
          </>
        )}
        <div className="stage" ref={motion.stage}>
          <div className={`gallery${ready ? ' gallery--ready' : ''}`}>
            {animated && (
              <>
                <div className="fold-placeholder" aria-hidden="true" />
                <div className="fold-canvas" aria-hidden="true">
                  <SceneBoundary onFail={unavailable}>
                    <Suspense fallback={null}>
                      <FoldSurface motion={motion} ready={markReady} unavailable={unavailable} />
                    </Suspense>
                  </SceneBoundary>
                </div>
              </>
            )}
            <section id={animated ? undefined : 'arrival'} aria-labelledby="name" className="identity" tabIndex={animated ? undefined : -1}>
              <div className="identity__copy">
                <p className="eyebrow">Developer portfolio</p>
                <h1 id="name" tabIndex={-1}>Farhan Ali<span>.</span></h1>
                <p className="identity__lead">A developer in the making.</p>
                <p className="identity__detail">Computer applications graduate in New Delhi, looking for my first developer role.</p>
                <a className="continue" href="#beginnings" onClick={focusChapter}>Explore my journey</a>
              </div>
            </section>
            <section id={animated ? undefined : 'beginnings'} aria-labelledby="journey" className="path" tabIndex={animated ? undefined : -1}>
              <div className="path__heading">
                <p className="eyebrow">Beginnings</p>
                <h2 id="journey" tabIndex={-1}>The learning path<span>.</span></h2>
              </div>
              <dl className="path__entries">
                {milestones.map(({ year, title, description }, index) => (
                  <div key={year} className="path__entry" style={{
                    '--landing': `${landings[index] * 100}%`,
                    '--row-clip': `var(--row-${index}-right, 100%)`,
                    '--year-clip': `var(--year-${index}-right, 100%)`,
                    '--year-x': `var(--year-${index}-x, 19%)`,
                    '--year-y': `var(--year-${index}-y, 0%)`,
                  } as CSSProperties}>
                    <dt>{year}</dt>
                    <dd><strong>{title}</strong><span>{description}</span></dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>
          <div className="stage__footer">
            {animated && <p className="unfold"><span aria-hidden="true" /> Scroll to unfold</p>}
            <a className="back" href="#arrival" onClick={focusChapter}>Back to introduction</a>
            {Inspector && (
              <Suspense fallback={null}>
                <Inspector motion={motion} mode={ready ? 'WebGL' : mode} />
              </Suspense>
            )}
          </div>
        </div>
      </main>
    </>
  )
}
