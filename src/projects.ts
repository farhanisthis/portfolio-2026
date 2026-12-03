type EvidenceImage = { src: string; alt: string; caption: string; height?: number }

export type Project = {
  id: string
  name: string
  category: string
  context: string
  evidence: string
  stack: string[]
  repository: string
  image?: EvidenceImage
  demo?: string
}

const github = 'https://github.com/farhanisthis'

export const projects: readonly Project[] = [
  {
    id: 'clipme',
    name: 'ClipMe',
    category: 'Personal tool',
    context: 'I built ClipMe because moving clipboard content between my devices was a recurring problem for me.',
    evidence: 'The source includes a room interface, file-handling routes, and a WebSocket client for room updates.',
    stack: ['React', 'TypeScript', 'Express', 'WebSockets'],
    repository: `${github}/ClipMe`,
    image: { src: 'clipme.webp', alt: 'ClipMe landing page with four ClipTag entry fields and a Create Room control', caption: 'Local render of the audited frontend', height: 482 },
  },
  {
    id: 'smartcollege',
    name: 'SmartCollege',
    category: 'Major college project',
    context: 'For my major college project, I wanted to make everyday college information easier to find.',
    evidence: 'The React source includes attendance, assignment, and timetable interfaces.',
    stack: ['React', 'Vite'],
    repository: `${github}/SmartCollege`,
  },
  {
    id: 'attendease',
    name: 'AttendEase',
    category: 'Minor college project · AI-assisted',
    context: 'I used AI assistance on this college attendance project.',
    evidence: 'The source contains a React teacher dashboard for attendance and an Express server with Mongoose.',
    stack: ['React', 'Express', 'Mongoose'],
    repository: `${github}/AttendanceManagementSystem`,
    image: { src: 'attendease.webp', alt: 'AttendEase landing page with its Home and Login navigation', caption: 'Public landing page' },
    demo: 'https://attendancemanagementsystem-1-o34z.onrender.com/',
  },
  {
    id: 'netflix',
    name: 'Netflix Clone',
    category: 'Independent practice',
    context: 'I built this page on my own without AI to practise web layout.',
    evidence: 'The repository contains a static landing page, CSS and embedded local video elements.',
    stack: ['HTML', 'CSS'],
    repository: `${github}/Netflix-Clone-Project`,
  },
  {
    id: 'spotify',
    name: 'Spotify Clone',
    category: 'Independent practice',
    context: 'I built this interface on my own without AI while learning web development.',
    evidence: 'The repository includes a browsable HTML interface, JavaScript audio handling, and local audio files.',
    stack: ['HTML', 'CSS', 'JavaScript'],
    repository: `${github}/Spotify-Clone`,
    image: { src: 'spotify.webp', alt: 'Spotify practice project showing the library sidebar and a row of popular artists', caption: 'Public practice build' },
    demo: 'https://myownspotify.netlify.app/',
  },
  {
    id: 'recomp',
    name: 'recomp',
    category: 'Mobile project',
    context: 'A selected project from my GitHub.',
    evidence: 'The checked-in Expo app includes food and workout tabs. The repository also contains a backend directory.',
    stack: ['Expo', 'React'],
    repository: `${github}/recomp`,
  },
]

export const exhibitRatio = (project: Project) => project.image ? 1008 / (project.image.height ?? 520) : 1.95
