import { Component, lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useMotion } from './motion'
import type { Telemetry } from './Sculpture'

const Sculpture = lazy(() => import('./Sculpture'))
const Inspector = import.meta.env.DEV ? lazy(() => import('./Inspector')) : null

const chapters = [
  { id: 'arrival', label: 'Introduction' },
  { id: 'beginnings', label: 'Beginnings' },
  { id: 'approach', label: 'Approach' },
]

class SceneBoundary extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { this.props.onFail() }
  render() { return this.state.failed ? null : this.props.children }
}
function StaticSculpture({ variation = 'depth' }: { variation?: 'depth' | 'assembly' | 'separation' }) {
  return (
    <div className={`static-sculpture static-sculpture--${variation}`} aria-hidden="true">
      <div className="static-sculpture__pieces">
        {[-3, -2, -1, 0, 1, 2, 3].map((layer) => (
          <i key={layer} style={{ transform: `translate(-50%, calc(-50% - ${layer * 13}px)) rotate(${layer * 7 - 22}deg) skewX(-12deg)` }} />
        ))}
      </div>
    </div>
  )
}

export default function App() {
  const [capability, setCapability] = useState<'checking' | 'enabled' | 'static' | 'unavailable'>('checking')
  const [ready, setReady] = useState(false)
  const unavailable = useCallback(() => {
    setReady(false)
    setCapability('unavailable')
  }, [])
  const markReady = useCallback(() => setReady(true), [])
  const initialLocationHandled = useRef(false)
  const metrics = useRef<Telemetry>({ fps: 0, depth: 0, dpr: 0 })
  const animated = capability === 'enabled'
  const motion = useMotion(animated)

  useEffect(() => {
    const compact = window.matchMedia('(prefers-reduced-motion: reduce), (max-width: 700px), (max-height: 540px)')
    let support: boolean | undefined
    const check = () => {
      setReady(false)
      if (compact.matches) {
        setCapability('static')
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
      setCapability(support ? 'enabled' : 'unavailable')
    }
    check()
    compact.addEventListener('change', check)
    return () => compact.removeEventListener('change', check)
  }, [])

  useLayoutEffect(() => {
    if (capability === 'checking' || initialLocationHandled.current) return
    initialLocationHandled.current = true
    const chapter = chapters.find(({ id }) => location.hash === `#${id}`)
    if (chapter) document.getElementById(chapter.id)?.scrollIntoView()
  }, [capability])

  return (
    <div className={`portfolio${animated ? ' portfolio--animated' : ''}`}>
      <a className="skip" href="#arrival">Skip to introduction</a>
      <header className="site-header">
        <a className="wordmark" href="#arrival" aria-label="Farhan Ali, introduction"><span>FA</span> Farhan Ali</a>
        <nav aria-label="Portfolio">
          <a href="#beginnings">Journey</a>
          <a href="#approach">Approach</a>
          <a className="source-link" href="https://github.com/farhanisthis">GitHub</a>
        </nav>
      </header>

      {animated && (
        <div className={`stage${ready ? ' stage--ready' : ''}`} ref={motion.stage} aria-hidden="true">
          <div className="stage__dark" />
          <div className="stage__reading" />
          <div className="stage__grid" />
          <div className="stage__frame"><span /><span /><span /><span /></div>
          <div className="stage__art">
            <div className="stage__shadow" />
            <StaticSculpture />
            <div className="stage__canvas">
              <SceneBoundary onFail={unavailable}>
                <Suspense fallback={null}>
                  <Sculpture motion={motion} metrics={metrics} unavailable={unavailable} ready={markReady} />
                </Suspense>
              </SceneBoundary>
            </div>
          </div>
        </div>
      )}

      <main>
        <section id="arrival" className="chapter chapter--arrival" data-chapter tabIndex={-1} aria-labelledby="name">
          <div className="chapter__panel">
            <div className="chapter__copy">
              <p className="eyebrow"><span /> Developer portfolio</p>
              <h1 id="name">Farhan<br />Ali<span className="accent">.</span></h1>
              <p className="chapter__lead">A developer in the making.</p>
              <p className="chapter__description">Computer applications graduate in New Delhi, looking for my first developer role.</p>
            </div>
            <StaticSculpture />
            <div className="chapter__foot">
              <a className="read-next" href="#beginnings"><span aria-hidden="true" /> Explore my journey</a>
              <span className="study-label">Depth study</span>
            </div>
          </div>
        </section>

        <section id="beginnings" className="chapter chapter--dark" data-chapter tabIndex={-1} aria-labelledby="started">
          <div className="chapter__panel">
            <div className="chapter__copy">
              <p className="eyebrow"><span /> Beginnings</p>
              <h2 id="started">It started<br />with Python<span className="accent">.</span></h2>
              <p className="chapter__description">I started learning Python in school in 2021. During my BCA, that curiosity led me to web development.</p>
              <dl className="milestones">
                <div><dt>2021</dt><dd>First programs in Python</dd></div>
                <div><dt>2023</dt><dd>Started my BCA</dd></div>
                <div><dt>2024</dt><dd>Began building for the web</dd></div>
              </dl>
            </div>
            <StaticSculpture variation="assembly" />
            <div className="chapter__foot">
              <a className="read-next" href="#approach"><span aria-hidden="true" /> How I work</a>
              <span className="study-label">Assembly study</span>
            </div>
          </div>
        </section>

        <section id="approach" className="chapter chapter--approach" data-chapter tabIndex={-1} aria-labelledby="approach-title">
          <div className="chapter__panel">
            <div className="chapter__copy">
              <p className="eyebrow"><span /> Approach</p>
              <h2 id="approach-title">Start with<br />why<span className="accent">.</span></h2>
              <p className="chapter__description">When I get stuck, I try to understand what caused the problem. Then I break it into smaller pieces and solve them one at a time.</p>
            </div>
            <StaticSculpture variation="separation" />
            <div className="chapter__foot">
              <a className="read-next" href="https://github.com/farhanisthis"><span aria-hidden="true" /> View my GitHub</a>
              <span className="study-label">Separation study</span>
            </div>
          </div>
        </section>
      </main>

      {animated && (
        <nav className="chapter-index" aria-label="Prototype chapters">
          {chapters.map(({ id, label }) => <a key={id} href={`#${id}`} aria-label={label} title={label} />)}
        </nav>
      )}
      {Inspector && (
        <Suspense fallback={null}>
          <Inspector motion={motion} metrics={metrics} mode={ready ? 'WebGL' : capability} />
        </Suspense>
      )}
    </div>
  )
}
