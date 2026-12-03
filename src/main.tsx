import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import Home from './pages/Home'
import './index.css'

const path = window.location.pathname.replace(/\/+$/, '') || '/'
const isApp = path === '/app'
const hash = window.location.hash

if (!isApp && /^#(today|analyst|insights|journal|care|me)(?:\/|$)/.test(hash)) {
  window.location.replace(`/app${hash}${window.location.search}`)
} else if (!isApp && /^#(access_token|refresh_token|error)=/.test(hash)) {
  window.location.replace(`/app${hash}${window.location.search}`)
}

document.title = isApp ? 'EmotionNotes 情绪日记' : 'EmotionNotes — 情绪日记与自我关怀'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isApp ? <App /> : <Home />}
  </StrictMode>,
)
