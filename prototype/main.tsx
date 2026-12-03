import { useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/manrope'
import '@fontsource-variable/jetbrains-mono'
import { projects } from '../src/projects'
import { githubProfile, linkedInProfile, skills } from '../src/profile'
import { SkillIcon } from '../src/SkillIcon'
import { initialize } from './scene'
import './style.css'

const clip = projects[0]
const image = clip.image!

function Prototype() {
  const track = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const skip = useRef<HTMLButtonElement>(null)
  useEffect(()=>{
    const media=matchMedia('(prefers-reduced-motion: reduce), (max-width: 700px), (max-height: 540px)')
    let dispose:(()=>void)|undefined
    const check=()=>{
      dispose?.()
      if(media.matches) {
        stage.current!.dataset.static=''
        document.getElementById(location.hash.slice(1))?.scrollIntoView()
        return
      }
      delete stage.current!.dataset.static
      try {
        dispose=initialize(stage.current!,track.current!,canvas.current!,skip.current!)
      } catch {
        stage.current!.dataset.static=''
        document.getElementById(location.hash.slice(1))?.scrollIntoView()
      }
    }
    check()
    media.addEventListener('change',check)
    return ()=> {dispose?.();media.removeEventListener('change',check)}
  },[])

  return <>
    <header className="rp-top">
      <a className="rp-mark" href="#rp-intro" aria-label="Farhan Ali, introduction">FA<span>.</span></a>
      <nav aria-label="Portfolio">
        <a href="#rp-journey">Journey</a>
        <a href="#rp-clipme">Work</a>
        <a href="#rp-skills">Skills</a>
        <a href="#rp-contact">Contact</a>
      </nav>
      <a className="rp-resume" href="/?resume=1">Résumé ↗</a>
    </header>
    <main className="rp-track" ref={track}>
      <div className="rp-stage" ref={stage}>
        <canvas className="rp-canvas" aria-hidden="true" ref={canvas}/>
        <section className="rp-panel rp-intro" id="rp-intro" aria-labelledby="rp-name" data-panel="intro">
          <div className="identity">
            <p className="eyebrow">Developer portfolio</p>
            <h1 id="rp-name" tabIndex={-1}>Farhan Ali<span>.</span></h1>
            <p className="identity__lead">A developer in the making.</p>
            <p className="identity__detail">Computer applications graduate in New Delhi, looking for my first developer role.</p>
            <a className="rp-link" href="#rp-journey">Explore my journey <span aria-hidden="true">↓</span></a>
          </div>
        </section>
        <section className="rp-panel rp-journey" id="rp-journey" aria-labelledby="rp-journey-title" data-panel="journey">
          <header className="rp-heading">
            <p className="rp-kicker">Journey</p>
            <h2 id="rp-journey-title" tabIndex={-1}>The learning<br />path<span>.</span></h2>
          </header>
          <article className="rp-milestone rp-first">
            <time dateTime="2021">2021</time>
            <h3>Started with Python</h3>
            <p>I began learning Python in school.</p>
          </article>
          <article className="rp-milestone rp-next">
            <time dateTime="2023">2023</time>
            <h3>Started my BCA</h3>
            <p>During my degree, I became interested in web development.</p>
          </article>
        </section>
        <section className="rp-panel rp-approach" id="rp-approach" aria-labelledby="rp-approach-title" data-panel="approach">
          <header className="rp-heading">
            <p className="rp-kicker">Approach</p>
            <h2 id="rp-approach-title" tabIndex={-1}>How I work through a problem<span>.</span></h2>
          </header>
          <ol className="rp-steps">
            <li><h3>Understand the cause</h3><p>I start by asking why the problem occurs.</p></li>
            <li><h3>Break it down</h3><p>I split the problem into pieces I can reason through.</p></li>
            <li><h3>Solve one piece at a time</h3><p>I work through the pieces step by step.</p></li>
          </ol>
        </section>
        <section className="rp-panel rp-project" id="rp-clipme" aria-labelledby="rp-project-title" data-panel="clipme">
          <header className="rp-heading">
            <p className="rp-kicker">Selected work</p>
            <h2 id="rp-project-title" tabIndex={-1}>{clip.name}<span>.</span></h2>
            <p>{clip.context}</p>
            <a className="rp-link" href={clip.repository}>View source ↗</a>
          </header>
          <figure className="rp-exhibit">
            <img src={`/projects/${image.src}`} width={1008} height={image.height} alt={image.alt} />
            <figcaption>{image.caption}</figcaption>
          </figure>
        </section>
        <section className="rp-panel rp-skills" id="rp-skills" aria-labelledby="rp-skills-title" data-panel="skills">
          <header className="rp-heading">
            <p className="rp-kicker">Skills</p>
            <h2 id="rp-skills-title" tabIndex={-1}>What I’m learning<span>.</span></h2>
          </header>
          <div className="rp-groups">
            {skills.map(({label,tools},group)=><section key={label} className="rp-group" aria-labelledby={'rp-level-'+group}>
              <h3 id={'rp-level-'+group}>{label}</h3>
              <ul>{tools.map((tool,order)=><li key={tool}><span data-group={group} data-order={order} className="rp-token">
                <SkillIcon tool={tool}/><span>{tool}</span>
              </span></li>)}</ul>
            </section>)}
          </div>
        </section>
        <section className="rp-panel rp-closing" id="rp-contact" aria-labelledby="rp-contact-title" data-panel="contact">
          <header className="rp-heading">
            <p className="rp-kicker">The next chapter</p>
            <h2 id="rp-contact-title" tabIndex={-1}>My journey is just beginning<span>.</span></h2>
            <p>I’m looking for my first developer role or internship. I’m interested in frontend, backend and full-stack work, and I’m open to remote, on-site and hybrid roles.</p>
          </header>
          <footer className="rp-contact">
            <a href="/?resume=1">Résumé ↗</a>
            <a href={linkedInProfile}>LinkedIn ↗</a>
            <a href={githubProfile}>GitHub ↗</a>
          </footer>
        </section>
        <button className="rp-skip" type="button" ref={skip} hidden>Skip entrance</button>
      </div>
    </main>
  </>
}
createRoot(document.getElementById('root')!).render(<Prototype />)
