import { useRef } from 'react'
import type { CSSProperties, KeyboardEvent } from 'react'
import { Chapter } from './Chapters'
import { exhibitRatio, projects } from './projects'

export default function Exhibition({ animated, selected, select }: {
  animated: boolean
  selected: number
  select: (index: number, animate?: boolean) => void
}) {
  const tabs = useRef<Array<HTMLButtonElement | null>>([])

  function move(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = projects.length - 1
    let next: number
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowRight': next = index === last ? 0 : index + 1; break
      case 'ArrowUp':
      case 'ArrowLeft': next = index === 0 ? last : index - 1; break
      case 'Home': next = 0; break
      case 'End': next = last; break
      default: return
    }
    event.preventDefault()
    select(next)
    tabs.current[next]?.focus()
  }

  return (
    <Chapter id="work" label="Project exhibition" title="Selected work" animated={animated}>
      <div className="exhibition">
        <div className="exhibition__index" role="tablist" aria-label="Projects" aria-orientation={animated ? 'horizontal' : 'vertical'}>
          {projects.map((project, index) => (
            <button key={project.id} id={`tab-${project.id}`} role="tab" type="button"
              ref={element => { tabs.current[index] = element }}
              aria-controls={`exhibit-${project.id}`} aria-selected={selected === index}
              tabIndex={selected === index ? 0 : -1} onClick={event => select(index, event.detail > 0)}
              onKeyDown={event => move(event, index)}>
              {project.name}
            </button>
          ))}
        </div>
        <div className="exhibition__stage">
          {projects.map((project, index) => (
            <article className="exhibit" key={project.id} id={`exhibit-${project.id}`} role="tabpanel"
              aria-labelledby={`tab-${project.id}`} hidden={selected !== index} tabIndex={0}
              style={{ '--exhibit-ratio': exhibitRatio(project) } as CSSProperties}>
              <p className="eyebrow">{project.category}</p>
              <h3>{project.name}</h3>
              <p>{project.context}</p>
              <div className="exhibit__links">
                <a className="text-link" href={project.repository}>View source</a>
                {project.demo && <a className="text-link" href={project.demo}>Open demo</a>}
              </div>
              {project.image && <figure>
                <img src={`${import.meta.env.BASE_URL}projects/${project.image.src}`} alt={project.image.alt}
                  width="1008" height={project.image.height ?? 520} loading={selected === index ? 'eager' : 'lazy'} />
                <figcaption>{project.image.caption}</figcaption>
              </figure>}
              <div className="exhibit__evidence">
                <h4>In the source</h4>
                <p>{project.evidence}</p>
                <ul aria-label="Technologies">{project.stack.map(technology => <li key={technology}>{technology}</li>)}</ul>
              </div>
            </article>
          ))}
        </div>
      </div>
    </Chapter>
  )
}
