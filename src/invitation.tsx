import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/original-fonts.css'
import './styles/original.css'
import './styles/scene.css'
import App from './App'

export function renderInvitation(music: HTMLAudioElement) {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App music={music} />
    </StrictMode>,
  )
}
