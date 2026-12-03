const logos: Record<string, string> = {
  Python: 'python', HTML: 'html5', CSS: 'css3', JavaScript: 'javascript',
  C: 'c', 'C++': 'cplusplus', React: 'react', 'Tailwind CSS': 'tailwindcss',
  'Node.js': 'nodejs', Express: 'express', MongoDB: 'mongodb',
  Java: 'java', TypeScript: 'typescript', Firebase: 'firebase', Supabase: 'supabase',
}

const symbols: Record<string, string> = {
  SQL: 'M4 6c0-4 16-4 16 0s-16 4-16 0v12c0 4 16 4 16 0V6M4 12c0 4 16 4 16 0',
  'REST APIs': 'M3 7h17m-4-4 4 4-4 4M21 17H4m4-4-4 4 4 4',
  JWT: 'M12 2l8 3v6c0 5-4 9-8 11-4-2-8-6-8-11V5l8-3zM8.5 12l2.5 2.5 4.5-5',
  'Deployment and hosting': 'M12 17V3m-5 5 5-5 5 5M4 15v5h16v-5',
  WebSockets: 'M3 8h6l3 8 3-8h6M3 4v4m18 0V4M3 20v-4m18 0v4M3 16h4m10 0h4',
  'Data science': 'M3 3v18h18M7 16l4-5 4 2 5-7M18 6h2v2',
}

function Logo({ name }: { name: string }) {
  return <img src={`${import.meta.env.BASE_URL}icons/skills/${name}.svg`} alt="" width="18" height="18" />
}

export function SkillIcon({ tool }: { tool: string }) {
  if (tool === 'Git and GitHub') {
    return <span className="skill-icon skill-icon--pair" aria-hidden="true"><Logo name="git" /><Logo name="github" /></span>
  }
  return (
    <span className="skill-icon" aria-hidden="true">
      {logos[tool] ? <Logo name={logos[tool]} /> :
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d={symbols[tool]} />
        </svg>}
    </span>
  )
}
