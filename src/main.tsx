import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/cormorant-garamond/latin-400.css'
import '@fontsource/cormorant-garamond/latin-500.css'
import '@fontsource/cormorant-garamond/latin-600.css'
import '@fontsource/cormorant-garamond/latin-400-italic.css'
import '@fontsource/italiana/latin-400.css'
import '@fontsource/corinthia/latin-400.css'
import '@fontsource/cormorant-garamond/latin-500-italic.css'
import './styles/tokens.css'
import './styles/base.css'
import './styles/nav.css'
import './styles/envelope.css'
import './styles/sections.css'
import './styles/rsvp.css'
import App from './App'
import { wedding } from './data/wedding'

document.title = `${wedding.couple.partnerOne.first} ${wedding.couple.joiner} ${wedding.couple.partnerTwo.first} | ${wedding.siteTitle}`

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
