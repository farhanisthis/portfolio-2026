import { Chapter } from './Chapters'
import { SkillIcon } from './SkillIcon'
import { githubProfile, linkedInProfile, skills } from './profile'

export function Learning({ animated }: { animated: boolean }) {
  return (
    <Chapter id="learning" label="Skills and ongoing learning" title="What I’m learning" animated={animated}>
      <p className="learning__intro">These levels reflect how comfortable I am using each technology today.</p>
      <div className="skill-network">
        {skills.map(({ label, tools }, group) => (
          <section className="skill-group" key={label} aria-labelledby={`skill-${label}`}>
            <h3 id={`skill-${label}`}>{label}</h3>
            <ul>{tools.map(tool => (
              <li key={tool}><span className="skill-token" data-skill-token={group}>
                <SkillIcon tool={tool} /><span>{tool}</span>
              </span></li>
            ))}</ul>
          </section>
        ))}
      </div>
      <p className="chapter__reflection">I’ve been exploring AI-assisted development with ChatGPT, Claude, GitHub Copilot and Codex.</p>
    </Chapter>
  )
}

export function NextChapter({ animated }: { animated: boolean }) {
  return (
    <Chapter id="contact" label="The next chapter" title="My journey is just beginning" animated={animated}>
      <div className="open-form">
        <div className="open-form__copy">
          <p>I’m looking for my first developer role or internship. I’m interested in frontend, backend and full-stack work, and I’m open to remote, on-site and hybrid roles.</p>
          <p>I want to keep improving and eventually lead a team building products that have a meaningful impact.</p>
          <address className="open-form__links">
            <a className="text-link" href={`${import.meta.env.BASE_URL}?resume=1`}>View printable résumé</a>
            <a className="text-link" href={linkedInProfile}>Connect on LinkedIn</a>
            <a className="text-link" href={githubProfile}>GitHub profile</a>
          </address>
        </div>
      </div>
      <a className="text-link chapter__return" href="#arrival">Back to introduction</a>
    </Chapter>
  )
}
