import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './ui/index.css'
import App from './ui/App.tsx'
import { LinksPage } from './ui/LinksPage.tsx'
import MockApp from './ui/MockApp.tsx'

// Handle the query or legacy fragment capability before loading the app, even
// if a browser already has a session. An invalid new link must not inherit it.
const url = new URL(window.location.href)
const token = url.searchParams.get('token') || url.hash.slice(1)
if (token) {
  url.searchParams.delete('token')
  url.hash = ''
  window.history.replaceState(null, '', `${url.pathname}${url.search}`)
}

async function start() {
  if (token && !import.meta.env.VITE_MOCK_ENGINE) {
    try {
      const response = await fetch('/api/share/session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token }) })
      if (!response.ok) throw new Error('Link unavailable')
    } catch {
      document.getElementById('root')!.textContent = 'Link invalid or expired. Start a new share session.'
      return
    }
  }
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      {window.location.pathname === '/qr' || window.location.pathname === '/links' ? <LinksPage /> : import.meta.env.VITE_MOCK_ENGINE ? <MockApp /> : <App />}
    </StrictMode>,
  )
}

void start()
