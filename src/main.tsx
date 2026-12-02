import { createRoot } from 'react-dom/client'
import '@fontsource-variable/manrope'
import '@fontsource-variable/jetbrains-mono'
import App from './App'
import Resume from './Resume'

const resume = new URLSearchParams(location.search).get('resume') === '1'
if (resume) document.title = 'Farhan Ali — Résumé'
createRoot(document.getElementById('root')!).render(resume ? <Resume /> : <App />)
