import { githubProfile, linkedInProfile, skills } from './profile'
import { projects } from './projects'
import './styles.css'

export default function Resume() {
  return (
    <main className="resume">
      <div className="resume__controls">
        <a href={`${import.meta.env.BASE_URL}#contact`}>Back to portfolio</a>
        <button type="button" onClick={() => window.print()}>Print or save as PDF</button>
      </div>
      <header>
        <p className="resume__status">Draft for review</p>
        <h1>Farhan Ali</h1>
        <p>New Delhi, India · Entry-level software development</p>
        <p className="resume__profiles"><a href={githubProfile}>github.com/farhanisthis</a><a href={linkedInProfile}>linkedin.com/in/farhanisthis</a></p>
      </header>
      <section>
        <h2>Education</h2>
        <p><strong>Bachelor of Computer Applications</strong><br />Guru Gobind Singh Indraprastha University · July 2026</p>
      </section>
      <section>
        <h2>Selected projects</h2>
        {projects.slice(0, 3).map(project => (
          <article key={project.id}>
            <h3><a href={project.repository}>{project.name}</a> <small>{project.category}</small></h3>
            <p>{project.evidence}</p>
          </article>
        ))}
      </section>
      <section>
        <h2>Skills</h2>
        <dl>{skills.map(({ label, tools }) => <div key={label}><dt>{label}</dt><dd>{tools.join(', ')}</dd></div>)}</dl>
      </section>
    </main>
  )
}
