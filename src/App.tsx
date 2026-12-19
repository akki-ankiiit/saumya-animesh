import { useLayoutEffect, useRef, useState, type MouseEvent } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Petals } from './components/Petals'
import { Artwork, Lotus } from './components/Artwork'
import { Countdown } from './components/Countdown'
import { Closing } from './components/Closing'
import { Gallery } from './components/Gallery'
import { RsvpForm } from './components/RsvpForm'
import { wedding as w } from './data/wedding'
import { routeFromPath, ROUTE_PATHS, type Route } from './lib/scenes'
import { usePrefersReducedMotion } from './lib/hooks'
import { installRestrictedFonts } from './lib/fonts'
import { revealText } from './lib/revealText'
import '@fontsource/cormorant-garamond/latin-600.css'
import '@fontsource/corinthia/latin-400.css'
import './styles/invitation.css'

installRestrictedFonts()
gsap.registerPlugin(ScrollTrigger)
const titles = { home: 'Home', 'our-story': 'Our Story', details: 'Details', rsvp: 'RSVP' }
const place = `${w.venue.name}, ${w.venue.city}`

function Cover() {
  return (
    <section className="cover wine">
      <Artwork />
      <a className="letter-link" href="/our-story" aria-label={w.envelope.sealLabel}>
        <div className="stationery">
          <img className="paper" fetchPriority="high" src="/assets/original/953e874989442d245738c516d9d7e109.webp" alt="" />
          <span className="paper-light" aria-hidden="true" />
          <div className="ink">
            <Lotus />
            <h1>{w.siteTitle.toUpperCase()}</h1>
            <span className="script">{w.envelope.script}</span>
          </div>
          <div className="wax">
            <img src="/assets/champagne-wax.webp" alt="" width="799" height="782" />
            <span className="wax-light" aria-hidden="true" />
            <div className="imprint" aria-hidden="true">
              <Lotus />
              <span>
                S<small>&amp;</small>A
              </span>
            </div>
          </div>
        </div>
        <span className="open">CLICK TO OPEN</span>
      </a>
    </section>
  )
}

function Calendar() {
  return (
    <section className="calendar">
      <Countdown />
    </section>
  )
}

function Story() {
  return (
    <>
      <section className="wine welcome">
        <Artwork />
        <div className="lace">
          <div className="lace-print">
            <img className="paper" src="/assets/original/55f30d36a3a0295185ce66e02eb5991a.webp" alt="" />
            <div className="photo-window">
              <img className="portrait" fetchPriority="high" {...w.photos.card} />
              <span className="photo-sheen" aria-hidden="true" />
            </div>
          </div>
        </div>
        <div className="copy">
          <Lotus />
          <h1>{w.siteTitle}</h1>
          <p className="script">are getting married</p>
          <p>{w.welcomeNote}</p>
          <p>
            <span>{w.date.display}</span>
            <br />
            {place}
          </p>
          <a className="action" href="/rsvp">
            RSVP
          </a>
        </div>
      </section>
      <Calendar />
      <Gallery />
      <Timeline />
    </>
  )
}

function Timeline() {
  return (
    <section className="schedule">
      <Lotus />
      <h2>Wedding timeline</h2>
      <ol>
        {w.events.map((event) => (
          <li key={event.id}>
            <div className="moment">
              {event.day}
              {event.day === 23 ? 'rd' : 'th'} {event.month}
              <em>{event.timeLabel}</em>
            </div>
            <div className="track" aria-hidden="true">
              <i />
              <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.7">
                <path
                  id={event.id}
                  d="M16 28C13 25 2 18 2 11A7.5 7.5 0 0 1 16 7A7.5 7.5 0 0 1 30 11C30 18 19 25 16 28Z"
                />
                <use href={`#${event.id}`} fill="currentColor" />
              </svg>
            </div>
            <strong>{event.name}</strong>
          </li>
        ))}
      </ol>
      <p>{place}</p>
      <a className="action" href="/rsvp">
        Send your RSVP
      </a>
    </section>
  )
}

function Details() {
  return (
    <>
      <section className="wine venue">
        <Artwork />
        <Lotus />
        <h1>{w.venue.name}</h1>
        <div className="script">{w.venue.city}</div>
        <p>{w.date.display}</p>
        <a href={w.venue.mapUrl} className="action" target="_blank" rel="noreferrer">
          View map
        </a>
      </section>
      <Calendar />
      <Timeline />
      <section className="travel">
        <h2>Stay &amp; travel</h2>
        <p>
          All four celebrations will take place at {place}. If you’re travelling to join us, please let us know
          when you RSVP how many rooms you’ll need and for which nights.
        </p>
      </section>
    </>
  )
}

function Reply() {
  return (
    <>
      <section className="wine reply">
        <Artwork />
        <Lotus />
        <h1>Kindly respond</h1>
        <p>{w.guestMessage}</p>
        <RsvpForm />
      </section>
      <section className="questions">
        <h2>Guest questions</h2>
        <details>
          <summary>When is the wedding ceremony?</summary>
          <p>Join us for the Pheras at 11:00 AM IST on 24th January 2027 at {place}.</p>
        </details>
        <details>
          <summary>When and where are we celebrating?</summary>
          <p>
            {w.details.intro} <a href="/details">View the wedding timeline and map.</a>
          </p>
        </details>
        <details>
          <summary>Can I attend just one day?</summary>
          <p>Yes. Select the day you can join us, then choose the events you’ll attend.</p>
        </details>
      </section>
    </>
  )
}

export default function App({ music }: { music: HTMLAudioElement }) {
  const [route, setRoute] = useState(() => routeFromPath(location.pathname))
  const reduced = usePrefersReducedMotion()
  const root = useRef<HTMLElement>(null)
  const [playing, setPlaying] = useState(!music.paused)
  const [musicError, setMusicError] = useState(!!music.error)
  const musicStarted = useRef(!music.paused)
  function playMusic() {
    // The track includes a six-second fade-in and a low background level, including on iOS.
    if (music.currentTime > 0) {
      gsap.fromTo(music, { volume: 0 }, { volume: 1, duration: 1.5, ease: 'sine.inOut', overwrite: true })
    }
    setMusicError(false)
    void music.play().catch((error) => {
      if (error.name !== 'AbortError' && error.name !== 'NotAllowedError') setMusicError(true)
    })
  }
  useLayoutEffect(() => {
    const syncPlayback = () => {
      setPlaying(!music.paused)
      if (music.paused) gsap.killTweensOf(music)
      else musicStarted.current = true
    }
    syncPlayback()
    music.addEventListener('playing', syncPlayback)
    music.addEventListener('pause', syncPlayback)
    // Browsers that block audible autoplay require a user gesture before play().
    const start = (event: Event) => {
      if (musicStarted.current || !music.paused) return
      if (event.target instanceof Element && event.target.closest('.music')) return
      playMusic()
    }
    const gestures = ['pointerup', 'touchend', 'keydown', 'click']
    gestures.forEach((type) => window.addEventListener(type, start, true))
    return () => {
      music.removeEventListener('playing', syncPlayback)
      music.removeEventListener('pause', syncPlayback)
      gestures.forEach((type) => window.removeEventListener(type, start, true))
    }
  }, [music])
  useLayoutEffect(() => {
    const back = () => setRoute(routeFromPath(location.pathname))
    history.scrollRestoration = 'manual'
    window.addEventListener('popstate', back)
    return () => window.removeEventListener('popstate', back)
  }, [])
  function navigate(e: MouseEvent) {
    const link = (e.target as Element).closest('a')
    if (
      !link ||
      link.target ||
      link.hasAttribute('download') ||
      link.origin !== location.origin ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey ||
      e.button
    )
      return
    e.preventDefault()
    if (location.pathname !== link.pathname) history.pushState({}, '', link.pathname)
    setRoute(routeFromPath(link.pathname))
    window.scrollTo(0, 0)
  }
  useLayoutEffect(() => {
    document.title = `${route === 'home' ? w.envelope.script : titles[route]} | ${w.siteTitle}`
    const page = root.current!
    page.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [route])
  useLayoutEffect(() => {
    if (reduced) return
    const page = root.current!
    const card = page.querySelector<HTMLElement>('.lace-print')
    const ctx = gsap.context(() => {
      revealText(page)
      if (card) {
        gsap.timeline({ defaults: { ease: 'power2.out' } })
          .from(card, { yPercent: 20, rotation: -7, scale: 0.91, duration: 2.2 })
          .from(card, { opacity: 0, duration: 0.9 }, 0)
          .from('.lace .photo-window img', { scale: 1.13, duration: 3.4 }, 0)
          .fromTo('.lace .photo-sheen', { xPercent: -110 }, { xPercent: 110, duration: 1.8, ease: 'sine.inOut' }, 0.55)
      }
      if (route === 'home') {
        gsap.timeline({ defaults: { ease: 'power2.out' } })
          .from('.stationery', { scale: 0.94, yPercent: 12, rotation: -2, duration: 2.2 })
          .from('.wax', { scale: 1.12, yPercent: -9, rotation: -8, duration: 1.8, ease: 'sine.inOut' }, 0.35)
          .from('.wax', { opacity: 0, duration: 1.2, ease: 'sine.inOut' }, 0.35)
          .from('.open', { opacity: 0, y: 8, duration: 1 }, 0.85)
      }
      const calendar = page.querySelector('.calendar')
      if (calendar?.querySelector('.cd__u')) {
        gsap.from('.cd__u', {
          opacity: 0,
          y: 18,
          rotateX: -35,
          stagger: 0.09,
          duration: 0.75,
          ease: 'power3.out',
          scrollTrigger: { trigger: calendar.querySelector('.cd'), start: 'top 91%', once: true },
        })
      }
      page.querySelectorAll('.gallery button').forEach((frame, i) => {
        const side = i % 2 ? -1 : 1
        const sheen = frame.querySelector('.photo-sheen')!
        gsap.set(frame, { transformPerspective: 1000 })
        gsap.timeline({
          delay: i * 0.08,
          scrollTrigger: { trigger: frame, start: 'top 88%', once: true },
        })
          .from(frame, { opacity: 0, duration: 0.55, ease: 'power2.out' }, 0)
          .from(frame, {
            rotationX: -55, rotation: side * 5,
            duration: 2.2, ease: 'elastic.out(1, 0.55)',
          }, 0)
          .fromTo(sheen, { xPercent: -110 }, { xPercent: 110, duration: 1.8, ease: 'sine.inOut' }, 0.35)
      })
      const night = page.querySelector('footer')
      if (night) {
        gsap.from('.jharokha', {
          y: 24,
          opacity: 0,
          duration: 1,
          ease: 'power3.out',
          scrollTrigger: { trigger: night, start: 'top 92%', once: true },
        })
        gsap
          .timeline({ scrollTrigger: { trigger: night, start: 'top bottom', end: 'bottom bottom', scrub: 0.6 } })
          .from('.moon', { y: 100, opacity: 0.25, duration: 1, ease: 'none' }, 0)
          .from('.sky img', { yPercent: 25, opacity: 0.3, duration: 0.65, ease: 'power1.out' }, 0.35)
      }
      const list = page.querySelector('.schedule ol')
      if (!list) return
      const sequence = gsap.timeline({
        scrollTrigger: { trigger: list, start: 'top 64%', end: 'bottom 64%', scrub: 0.45 },
      })
      list.querySelectorAll('li').forEach((row, i) => {
        const heart = row.querySelector('svg')!
        sequence
          .from(row.querySelector('i'), { scaleY: 0, transformOrigin: 'top', duration: 1, ease: 'none' }, i)
          .fromTo(
            heart.querySelector('use'),
            { clipPath: 'inset(100% 0 0 0)' },
            { clipPath: 'inset(0% 0 0 0)', duration: 0.42, ease: 'none' },
            i + 0.29,
          )
          .to(heart, { scale: 1.22, duration: 0.2, yoyo: true, repeat: 1 }, i + 0.38)
      })
    }, page)
    const observer = new ResizeObserver(() => ScrollTrigger.refresh())
    observer.observe(page)
    return () => {
      observer.disconnect()
      ctx.revert()
    }
  }, [route, reduced])

  return (
    <div onClick={navigate}>
      {!reduced && <Petals />}
      <header className="topbar">
        <a className="brand" href="/" aria-label={w.siteTitle}>
          S<span>&amp;</span>A
        </a>
        <nav>
          {(Object.keys(titles) as Route[]).map((key) => (
            <a key={key} href={ROUTE_PATHS[key]} aria-current={key === route ? 'page' : undefined}>
              {titles[key]}
            </a>
          ))}
        </nav>
        <button
          className="music"
          type="button"
          aria-label={playing ? 'Pause music' : 'Play music'}
          title={musicError ? 'Retry music' : playing ? 'Pause music' : 'Play music'}
          onClick={() => {
            musicStarted.current = true
            if (music.paused) playMusic()
            else music.pause()
          }}
        >
          {playing ? (
            <span className="sound">
              <i />
              <i />
              <i />
              <i />
              <i />
            </span>
          ) : (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M8 17V5l12-3v13h-2V6L10 8v9Z" />
              <ellipse cx="6" cy="18" rx="4" ry="3" />
              <ellipse cx="16" cy="15" rx="4" ry="3" />
            </svg>
          )}
        </button>
      </header>
      <main ref={root} className="scene" key={route} tabIndex={-1}>
        {route === 'home' ? (
          <Cover />
        ) : route === 'our-story' ? (
          <Story />
        ) : route === 'details' ? (
          <Details />
        ) : (
          <Reply />
        )}
        {route !== 'home' && <Closing />}
      </main>
    </div>
  )
}
