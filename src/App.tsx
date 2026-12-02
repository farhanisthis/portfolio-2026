// @refresh reset
import { Component, lazy, Suspense, useCallback, useEffect, useLayoutEffect, useState } from 'react'
import type { CSSProperties, MouseEvent, ReactNode } from 'react'
import { introductionStop, studies } from './studies'
import type { Study } from './studies'
import { useMotion } from './motion'
import './styles.css'

const Sculpture = lazy(() => import('./Sculpture'))
const ReviewControls = import.meta.env.DEV ? lazy(() => import('./ReviewControls')) : null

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
  const [study, setStudy] = useState<Study>(() => {
    if (!import.meta.env.DEV) return 'ribbon'
    const query = new URLSearchParams(location.search).get('study')
    return studies.find((value) => value === query) ?? 'ribbon'
  })
  const [mode, setMode] = useState<'checking' | 'animated' | 'static'>('checking')
  const [ready, setReady] = useState(false)
  const animated = mode === 'animated'
  const motion = useMotion(animated)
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
    const id = location.hash.slice(1)
    if (id === 'arrival' || id === 'beginnings') document.getElementById(id)?.scrollIntoView()
  }, [mode])

  function changeStudy(next: Study) {
    setStudy(next)
    const url = new URL(location.href)
    url.searchParams.set('study', next)
    url.hash = ''
    history.replaceState(history.state, '', url)
    window.scrollTo(0, 0)
  }

  return (
    <div className={`world world--${study}`}>
      <a className="skip" href="#arrival" onClick={focusChapter}>Skip to introduction</a>
      <header className="site-header">
        <a className="wordmark" href="#arrival" aria-label="Farhan Ali, introduction" onClick={focusChapter}>FA<span>.</span></a>
        <nav aria-label="Portfolio">
          <a href="#arrival" onClick={focusChapter}>Introduction</a>
          <a href="#beginnings" onClick={focusChapter}>Journey</a>
          <a href="https://github.com/farhanisthis">GitHub</a>
        </nav>
      </header>
      <main>
        <div ref={motion.track} className={`experience${animated ? ' experience--animated' : ''}`}>
          {animated && <div id="arrival" tabIndex={-1} className="scroll-stop" style={{ '--arrival': introductionStop } as CSSProperties} />}
          <div ref={motion.stage} className={`stage${ready ? ' stage--ready' : ''}`}>
            <section className="identity" id={animated ? undefined : 'arrival'} aria-labelledby="name">
              <p className="eyebrow">Developer portfolio</p>
              <h1 id="name" tabIndex={-1}>Farhan Ali<span>.</span></h1>
              <p className="identity__lead">A developer in the making.</p>
              <p className="identity__detail">Computer applications graduate in New Delhi, looking for my first developer role.</p>
              <a className="continue" href="#beginnings" onClick={focusChapter}>Explore my journey</a>
            </section>
            {animated && (
              <>
                <div className="sculpture" aria-hidden="true">
                  <SceneBoundary onFail={unavailable}>
                    <Suspense fallback={null}>
                      <Sculpture study={study} motion={motion} ready={markReady} unavailable={unavailable} />
                    </Suspense>
                  </SceneBoundary>
                </div>
                <div className="scroll-guide" aria-hidden="true"><span />Scroll to unfold</div>
              </>
            )}
          </div>
        </div>
        <section id="beginnings" aria-labelledby="journey" className="journey">
          <div className="journey__heading">
            <p className="eyebrow">Beginnings</p>
            <h2 id="journey" tabIndex={-1}>The learning path<span>.</span></h2>
          </div>
          <dl>
            {milestones.map(({ year, title, description }) => (
              <div key={year}>
                <dt>{year}</dt>
                <dd><strong>{title}</strong><span>{description}</span></dd>
              </div>
            ))}
          </dl>
          <a className="back" href="#arrival" onClick={focusChapter}>Back to introduction</a>
        </section>
      </main>
      {ReviewControls && (
        <Suspense fallback={null}><ReviewControls study={study} change={changeStudy} /></Suspense>
      )}
    </div>
  )
}
