import { useCallback, useEffect, useRef, useState } from 'react'
import { Envelope } from './components/Envelope'
import { Nav } from './components/Nav'
import { SealDefs } from './components/WaxSeal'
import { Details } from './sections/Details'
import { OurStory } from './sections/OurStory'
import { Rsvp } from './sections/Rsvp'
import { SECTIONS, idToPath, pathToId, type SectionId } from './lib/nav'
import { usePrefersReducedMotion } from './lib/hooks'

const OPENED_KEY = 'wedding:opened'

const readOpened = () => {
  try {
    return sessionStorage.getItem(OPENED_KEY) === '1'
  } catch {
    return false
  }
}

function scrollToId(id: SectionId, smooth: boolean) {
  if (id === 'home') {
    window.scrollTo({ top: 0, behavior: smooth ? 'smooth' : 'auto' })
    return
  }
  const el = document.getElementById(id)
  if (!el) return
  const top = el.getBoundingClientRect().top + window.scrollY - (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) * 16 || 56) + 1
  window.scrollTo({ top, behavior: smooth ? 'smooth' : 'auto' })
}

export default function App() {
  // Deep links (/details etc.) skip the envelope: a guest opening a shared section link should land there.
  const [initialOpen] = useState(() => readOpened() || pathToId(window.location.pathname) !== 'home')
  const [opened, setOpened] = useState(initialOpen)
  const [active, setActive] = useState<SectionId>(() => pathToId(window.location.pathname))
  const reduced = usePrefersReducedMotion()
  const programmatic = useRef(false)

  useEffect(() => {
    document.documentElement.classList.toggle('is-locked', !opened)
  }, [opened])

  const onOpened = useCallback(() => {
    try {
      sessionStorage.setItem(OPENED_KEY, '1')
    } catch {
      /* private mode */
    }
    setOpened(true)
  }, [])

  const go = useCallback(
    (id: SectionId) => {
      const path = idToPath(id)
      if (window.location.pathname !== path) window.history.pushState({}, '', path)
      setActive(id)
      programmatic.current = true
      scrollToId(id, !reduced)
      window.setTimeout(() => (programmatic.current = false), reduced ? 50 : 900)
    },
    [reduced],
  )

  // initial deep-link scroll, and history back/forward
  useEffect(() => {
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual'
    const first = pathToId(window.location.pathname)
    if (first !== 'home') requestAnimationFrame(() => scrollToId(first, false))
    const onPop = () => {
      const id = pathToId(window.location.pathname)
      setActive(id)
      programmatic.current = true
      scrollToId(id, false)
      window.setTimeout(() => (programmatic.current = false), 80)
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  // scroll spy keeps the nav and the URL in step with what is on screen
  useEffect(() => {
    if (!opened) return
    let raf = 0
    const update = () => {
      raf = 0
      const line = window.innerHeight * 0.4
      let current: SectionId = 'home'
      for (const s of SECTIONS) {
        const el = document.getElementById(s.id)
        if (el && el.getBoundingClientRect().top <= line) current = s.id
      }
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4
      if (atBottom) current = 'rsvp'
      setActive(current)
      if (!programmatic.current && window.location.pathname !== idToPath(current)) {
        window.history.replaceState({}, '', idToPath(current))
      }
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [opened])

  return (
    <>
      <SealDefs />
      <a className="skip" href="#our-story" onClick={(e) => { e.preventDefault(); go('our-story') }}>Skip to the invitation</a>
      <Nav active={active} visible={opened} go={go} />
      <main>
        <Envelope initialOpen={initialOpen} onOpened={onOpened} go={go} />
        <div className="below" inert={!opened}>
          <OurStory />
          <Details />
          <Rsvp />
        </div>
      </main>
    </>
  )
}
