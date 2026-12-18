import type { Scene, Route } from '../lib/scenes'
import { SceneView } from './SceneView'
import { HREF_TO_PATH } from '../lib/scenes'

/** The original's top bar (50 px) rendered from the measured home-page navigation rows. */
export function OriginalNav({ scene, vw, active, onNavigate, reduced }: { scene: Scene; vw: number; active: Route; onNavigate: (p: string) => void; reduced: boolean }) {
  const label: Record<string, Route> = { Home: 'home', 'Our Story': 'our-story', Details: 'details', RSVP: 'rsvp' }
  const navScene: Scene = {
    ...scene,
    h: 50,
    rows: scene.rows
      .filter((r) => r.y + r.h <= 0.5)
      .map((r) => ({ ...r, y: r.y + 50, o: r.k === 't' && label[r.s] ? (label[r.s] === active ? 1 : 0.6) : r.o })),
  }
  return (
    <header className="topbar" style={{ width: vw }}>
      <div style={{ position: 'absolute', left: (vw - scene.w) / 2, top: 0 }}>
        <SceneView scene={navScene} scale={1} route="home" idPrefix="nav-" reduced={reduced} onNavigate={onNavigate} hrefMap={HREF_TO_PATH} includeNav />
      </div>
    </header>
  )
}
