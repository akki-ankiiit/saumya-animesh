import { useCallback, useEffect, useRef, useState } from 'react'
import { animate } from 'motion'
import { OriginalNav } from './components/OriginalNav'
import { SceneView } from './components/SceneView'
import { Countdown } from './components/Countdown'
import { RsvpForm } from './components/RsvpForm'
import { HREF_TO_PATH, loadScene, routeFromPath, sampleFor, type Route, type Scene } from './lib/scenes'
import { usePrefersReducedMotion } from './lib/hooks'
import { installRestrictedFonts } from './lib/fonts'
import { wedding } from './data/wedding'

installRestrictedFonts()

interface Shown { route: Route; scene: Scene; key: number }

function useViewport() {
  const [v, setV] = useState({ w: window.innerWidth, h: window.innerHeight })
  useEffect(() => {
    let raf = 0
    const on = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => setV({ w: window.innerWidth, h: window.innerHeight })) }
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  return v
}

export default function App() {
  const reduced = usePrefersReducedMotion()
  const vp = useViewport()
  const [path, setPath] = useState(() => window.location.pathname)
  const route = routeFromPath(path)
  const [shown, setShown] = useState<Shown | null>(null)
  const [leaving, setLeaving] = useState<(Shown & { y: number }) | null>(null)
  const [navScene, setNavScene] = useState<Scene | null>(null)
  const keyRef = useRef(0)
  const shownRef = useRef<Shown | null>(null)
  const leaveEl = useRef<HTMLDivElement>(null)
  shownRef.current = shown

  const go = useCallback((to: string) => {
    if (to === window.location.pathname) return
    window.history.pushState({}, '', to)
    setPath(to)
  }, [])

  useEffect(() => {
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual'
    const on = () => setPath(window.location.pathname)
    window.addEventListener('popstate', on)
    return () => window.removeEventListener('popstate', on)
  }, [])

  // navigation bar scene (from the home page sample for this width)
  useEffect(() => { void loadScene('home', vp.w).then(setNavScene) }, [sampleFor(vp.w)])

  useEffect(() => {
    let cancelled = false
    void loadScene(route, vp.w).then((scene) => {
      if (cancelled) return
      const cur = shownRef.current
      if (cur && cur.route === route) { setShown({ ...cur, scene }); return }   // only the viewport sample changed
      const y = window.scrollY
      setLeaving(cur ? { ...cur, y } : null)
      setShown({ route, scene, key: ++keyRef.current })
      window.scrollTo(0, 0)
      document.title = route === 'home' ? 'You are invited' : `${{ 'our-story': 'Our Story', details: 'Details', rsvp: 'RSVP' }[route]} | ${wedding.siteTitle}`
    })
    return () => { cancelled = true }
  }, [route, sampleFor(vp.w)])

  // outgoing page fades out over the page that is already mounted underneath (measured: ~0.23 s, ease-out)
  useEffect(() => {
    if (!leaving) return
    if (reduced || !leaveEl.current) { setLeaving(null); return }
    const c = animate(leaveEl.current, { opacity: [1, 0] }, { duration: 0.24, ease: [0.2, 0.6, 0.3, 1] })
    void c.then(() => setLeaving(null))
    return () => c.stop()
  }, [leaving, reduced])

  const renderPage = (p: Shown, interactive: boolean) => {
    const s = vp.w / p.scene.w
    const isHome = p.route === 'home'
    const avail = vp.h - 50
    const pageH = isHome ? avail : p.scene.h * s
    const dy = isHome ? Math.max(0, (avail - p.scene.ch * s) / 2) : 0
    return (
      <div className={`page page--${p.route}`} style={{ height: pageH, width: vp.w }}>
        <div style={{ position: 'absolute', left: 0, top: dy, width: vp.w }}>
          <SceneView
            scene={p.scene} scale={s} route={p.route} idPrefix={`${p.route}-${p.key}-`} reduced={reduced} play={interactive} onNavigate={go} hrefMap={HREF_TO_PATH}
            renderFrame={(r) => (r.src === 'tickcounter' ? <Countdown /> : <RsvpForm width={r.w} height={r.h} />)}
          />
        </div>
      </div>
    )
  }

  return (
    <>
      {navScene && <OriginalNav scene={navScene} vw={vp.w} active={route} onNavigate={go} reduced={reduced} />}
      <main className="stage-root" style={{ paddingTop: 50 }}>
        {shown && <div key={shown.key}>{renderPage(shown, true)}</div>}
        {leaving && (
          <div ref={leaveEl} className="leaving" style={{ top: 50, height: vp.h - 50 }}>
            <div style={{ transform: `translateY(${-leaving.y}px)` }}>{renderPage(leaving, false)}</div>
          </div>
        )}
      </main>
    </>
  )
}
