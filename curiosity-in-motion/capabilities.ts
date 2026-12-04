export const toolEvidence = {
  html5: 'Independent work: page structure in Netflix and Spotify practice builds.',
  css3: 'Independent work: layout and styling in the two frontend practice builds.',
  javascript: 'Independent work: audio controls in Spotify. I’m strengthening the fundamentals.',
  react: 'AI-assisted work: components and client state in ClipMe and SmartCollege.',
  nodejs: 'AI-assisted work: the server runtime for both featured projects.',
  express: 'AI-assisted work: room routes in ClipMe and academic routes in SmartCollege.',
  mongodb: 'AI-assisted work: student and academic records in SmartCollege.',
  git: 'Version control for my practice and college project repositories.',
} as const

export const toolLanes: Record<string, readonly string[]> = {
  frontend:['html5','css3','javascript','react'],
  backend:['nodejs','express'],
  data:['mongodb','git'],
}
