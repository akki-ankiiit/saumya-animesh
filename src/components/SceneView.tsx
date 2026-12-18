import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { animate } from 'motion'
import { setupSceneMotion } from '../lib/sceneMotion'
import type { Row, Scene, Route } from '../lib/scenes'

const FAMILY: Record<string, string> = {
  lora: "'LoraO','Lora',Georgia,serif",
  grandi: "'GrandifloraO','Cormorant Garamond',serif",
  abramo: "'AbramoO','Corinthia','Snell Roundhand',cursive",
  rox: "'RoxboroughO','Italiana','Cormorant Garamond',serif",
  body: "'BodyO','LoraO','Lora',serif",
  msans: "'MonoSansO','Cormorant Garamond',sans-serif",
}
const CARD = '55f30d36a3a0295185ce66e02eb5991a'
const POCKET = '3c1d77b9707954369286c5c9e0c9f7f0'
const EXP_TAU = 0.62 // seconds; measured on the original (exponential ease-out)
const RISE_S = 4.0

export interface SceneProps {
  scene: Scene
  scale: number
  route: Route
  idPrefix: string
  reduced: boolean
  /** replays the entrance animations (card rise etc.) */
  play?: boolean
  onNavigate?: (path: string) => void
  hrefMap: Record<string, string>
  renderFrame?: (row: Extract<Row, { k: 'f' }>) => ReactNode
  /** rows with y < 0 belong to the fixed navigation bar */
  includeNav?: boolean
  textOverrides?: Record<string, string>
}

const HEART = 'M12 21C12 21 2 14.5 2 8A5 5 0 0 1 12 6A5 5 0 0 1 22 8C22 14.5 12 21 12 21Z'
const px = (v: number) => `${Math.round(v * 100) / 100}px`
const prefixIds = (html: string, pfx: string) => html.replace(/__id(\d+)/g, `${pfx}__id$1`)
const clampBox = (cl: number[] | undefined, scene: Scene): [number, number, number, number] | undefined => {
  if (!cl) return undefined
  const [x0, y0, x1, y1] = cl
  return [Math.max(x0, -2), Math.max(y0, -2), Math.min(x1, scene.w + 2), Math.min(y1, scene.h + 2)]
}

export function SceneView({ scene, scale, route, idPrefix, reduced, play = false, onNavigate, hrefMap, renderFrame, includeNav = false, textOverrides }: SceneProps) {
  const root = useRef<HTMLDivElement>(null)
  const rows = scene.rows.filter((r) => includeNav || r.y + r.h > 0.5)
  const pocket = rows.find((r): r is Extract<Row, { k: 'i' }> => r.k === 'i' && r.h5 === POCKET)
  const riseDy = pocket ? pocket.h * 0.954 : 0
  // The card assembly (lace card, clip defs, photo, handwriting, date) is every row between the card image and the front
  // pocket in document order. It moves as ONE group so printed content can never separate from the card backing.
  const iCard = rows.findIndex((r) => r.k === 'i' && r.h5 === CARD)
  const iPocket = rows.findIndex((r) => r.k === 'i' && r.h5 === POCKET)
  const grouped = route === 'our-story' && iCard >= 0 && iPocket > iCard
  const pocketRow = rows[iPocket]
  const clipBottom = pocketRow && pocketRow.k === 'i' && pocketRow.cl ? Math.min(pocketRow.cl[3], scene.h) : scene.h
  const group: ReactNode[] = []

  // entrance animations measured on the original
  useEffect(() => {
    const el = root.current
    if (!el) return
    const stops: { stop: () => void }[] = []
    if (play && !reduced && riseDy) {
      const ease = (t: number) => (1 - Math.exp(-(t * RISE_S) / EXP_TAU)) / (1 - Math.exp(-RISE_S / EXP_TAU))
      el.querySelectorAll<HTMLElement>('[data-card-group]').forEach((n) => {
        stops.push(animate(n, { y: [riseDy, 0], opacity: [0, 1] }, { y: { duration: RISE_S, ease }, opacity: { duration: 0.05, ease: 'linear' } }))
      })
    }
    // slow fade of the large handwritten words when they enter view (about 4.2 s, near-linear on the original)
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { threshold: 0.1 })
    el.querySelectorAll('.slowfade').forEach((n) => (reduced ? n.classList.add('in') : io.observe(n)))
    const ctx = play && !reduced ? setupSceneMotion(el) : undefined
    return () => { stops.forEach((s) => s.stop()); io.disconnect(); ctx?.revert() }
  }, [play, reduced, riseDy, scene])

  const labelFor = (r: Extract<Row, { k: 'c' }>) => {
    if (r.href === '#page-1') return 'Open the invitation'
    const t = rows.find((q) => q.k === 't' && q.x >= r.x - 2 && q.x <= r.x + r.w && q.y >= r.y - 4 && q.y <= r.y + r.h)
    return t && t.k === 't' ? t.s : r.aria
  }

  let letter = 0
  const seenHref = new Set<string>()
  const out: ReactNode[] = []
  rows.forEach((r, i) => {
    const sink = grouped && i >= iCard && i < iPocket ? group : out
    if (grouped && i === iCard) out.push(<div key="card-clip" className="sc sc-cardclip" style={{ left: 0, top: 0, width: scene.w, height: clipBottom }}><div data-card-group="" className="sc-cardgroup" style={{ height: clipBottom }}>{group}</div></div>)
    const o = r.o ?? 1
    const animated = play && !reduced && route === 'details'
    if (animated && r.k === 'b' && r.w < 30 && r.h < 30 && r.bg === 'rgb(112, 28, 28)') {
      const hw = 26, hh = 24
      sink.push(
        <div key={i} className="sc sc-heart" data-heart="" style={{ left: r.x + r.w / 2 - hw / 2, top: r.y + r.h / 2 - hh / 2, width: hw, height: hh }}>
          <svg viewBox="0 0 24 22" width="100%" height="100%" aria-hidden="true">
            <path d={HEART} fill="none" stroke="#701c1c" strokeWidth="1.3" strokeLinejoin="round" />
            <g data-heart-fill=""><path d={HEART} fill="#8e2230" /><path d="M5.5 5.2C6.4 3.8 8 3.2 9.4 3.6" stroke="#fff" strokeOpacity=".35" strokeWidth="1.1" fill="none" strokeLinecap="round" /></g>
          </svg>
        </div>,
      )
    } else if (r.k === 'b') {
      const cl = clampBox(r.cl, scene)
      const st: CSSProperties = { left: r.x, top: r.y, width: r.w, height: r.h, background: r.bg, backgroundImage: r.bi, borderRadius: r.d, border: r.bd, boxShadow: r.bs, opacity: o }
      if (cl && (cl[0] > r.x + 0.5 || cl[1] > r.y + 0.5 || cl[2] < r.x + r.w - 0.5 || cl[3] < r.y + r.h - 0.5)) {
        st.clipPath = `inset(${Math.max(0, cl[1] - r.y)}px ${Math.max(0, r.x + r.w - cl[2])}px ${Math.max(0, r.y + r.h - cl[3])}px ${Math.max(0, cl[0] - r.x)}px)`
      }
      sink.push(<div key={i} className="sc sc-box" style={st} />)
    } else if (r.k === 't') {
      const slow = route === 'our-story' && (r.f === 'abramo' || r.f === 'rox') && r.z >= 37 && o > 0.5
      const isLetter = route === 'home' && r.f === 'abramo' && r.s.length === 1 && !r.lt
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const st: CSSProperties & Record<string, any> = { left: r.x, top: r.y, height: r.h, lineHeight: px(r.h), fontFamily: FAMILY[r.f], fontSize: r.z, color: r.c, opacity: o, fontWeight: r.b ? Number(r.b) : 400, fontStyle: r.i ? 'italic' : 'normal', letterSpacing: r.l ? r.l : undefined, textDecoration: r.u ? 'underline' : undefined, textShadow: r.ts }
      if (r.p) { st.left = r.x; st.width = r.w; st.height = undefined; st.lineHeight = px(r.lh ?? r.h); st.textAlign = 'center' }
      else if (r.m != null && !r.r) { st.left = r.m; st.transform = 'translateX(-50%)' }
      if (r.r) { st.left = r.x + r.w / 2; st.top = r.y + r.h / 2; st.transform = `translate(-50%,-50%) rotate(${r.r}deg)` }
      let cls = 'sc sc-t' + (r.p ? ' sc-p' : '')
      let rise = false
      if (grouped && i >= iCard && i < iPocket && !reduced) cls += ' cardtext'
      if (slow) { cls += ' slowfade'; st['--o'] = o; st.opacity = undefined }
      if (play && !reduced && route !== 'home' && !slow && !r.r && !(grouped && i >= iCard && i < iPocket)) { rise = true; st['--o'] = undefined }
      if (isLetter && !reduced) { cls += ' letter'; const n = letter++; st.animationDelay = `${(1.0 + ((n * 37) % 17) / 17 * 1.7).toFixed(2)}s` }
      sink.push(<span key={i} className={cls} style={st} {...(rise ? { 'data-rise': '', 'data-o': o } : {})} {...(play && !reduced && r.s === '🤍' ? { 'data-beat': '' } : {})}>{textOverrides?.[r.s] ?? r.s}</span>)
    } else if (r.k === 'i') {
      const cl = clampBox(r.cl, scene)
      const src = r.u ?? `/assets/original/${r.h5}${r.e}`
      const imgStyle = (ox: number, oy: number, k: number): CSSProperties => {
        const cx = (r.x + r.w / 2 - ox) / k, cy = (r.y + r.h / 2 - oy) / k
        const W = r.r ? r.W / k : r.w / k, H = r.r ? r.H / k : r.h / k
        return { position: 'absolute', left: cx - W / 2, top: cy - H / 2, width: W, height: H, transform: r.r ? `rotate(${r.r}deg)` : undefined, borderRadius: r.d, display: 'block', maxWidth: 'none', ...(r.u ? { objectFit: 'cover', objectPosition: r.op } : null) }
      }
      let inner: ReactNode
      if (r.cp) {
        const k = r.cp.w / r.cp.ow
        inner = (
          <div className="sc-cp" style={{ left: r.cp.x - (cl ? cl[0] : 0), top: r.cp.y - (cl ? cl[1] : 0), width: r.cp.ow, height: r.cp.oh, transform: `scale(${k})`, clipPath: `url(#${idPrefix}${r.cp.id})` }}>
            <img src={src} alt={r.al ?? ''} decoding="async" draggable={false} style={imgStyle(r.cp.x, r.cp.y, k)} />
          </div>
        )
      } else {
        inner = <img src={src} alt={r.al ?? ''} decoding="async" draggable={false} style={{ ...imgStyle(cl ? cl[0] : 0, cl ? cl[1] : 0, 1), opacity: o, filter: r.fi }} />
      }
      if (cl) sink.push(<div key={i} className="sc sc-clip" style={{ left: cl[0], top: cl[1], width: cl[2] - cl[0], height: cl[3] - cl[1] }}>{inner}</div>)
      else sink.push(<div key={i} className="sc sc-clip" style={{ left: 0, top: 0, width: 0, height: 0, overflow: 'visible' }}>{inner}</div>)
    } else if (r.k === 's') {
      const tlLine = animated && r.w < 2 && r.h > 25
      sink.push(<div key={i} className={`sc sc-svg ${r.w < 1 ? 'sc-svg0' : ''}`} {...(tlLine ? { 'data-tl-line': '' } : {})} style={{ left: r.x, top: r.y, width: r.w, height: r.h, color: r.c, opacity: o }} dangerouslySetInnerHTML={{ __html: prefixIds(r.html, idPrefix) }} />)
    } else if (r.k === 'f') {
      sink.push(<div key={i} className="sc sc-frame" style={{ left: r.x, top: r.y, width: r.w, height: r.h }}>{renderFrame?.(r)}</div>)
    } else if (r.k === 'c' && r.tag === 'A') {
      const path = r.href ? hrefMap[r.href] : undefined
      const external = r.href && /^https?:/.test(r.href)
      if (path || external) {
        const dup = r.href === '#page-1' && seenHref.has(r.href)
        if (r.href) seenHref.add(r.href)
        sink.push(
          <a key={i} className="sc sc-hit" style={{ left: r.x, top: r.y, width: r.w, height: r.h }} href={path ?? r.href} aria-label={dup ? undefined : labelFor(r) || undefined} {...(dup ? { 'aria-hidden': true, tabIndex: -1 } : {})}
            {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            onClick={(e) => { if (path && onNavigate && !(e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0)) { e.preventDefault(); onNavigate(path) } }} />,
        )
      }
    }
  })

  const total = Math.max(scene.h, 1)
  return (
    <div ref={root} className="scene" style={{ width: scene.w * scale, height: total * scale }}>
      <div className="scene__inner" style={{ width: scene.w, height: total, transform: `scale(${scale})` }}>{out}</div>
    </div>
  )
}
