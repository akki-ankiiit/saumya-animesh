import { wedding } from '../data/wedding'
import { useCallback, useEffect, useRef, useState } from 'react'
import { usePrefersReducedMotion } from '../lib/hooks'
import { Diya } from './Diya'

export function Closing() {
  const [lights, setLights] = useState<number[]>([])
  const next = useRef(0)
  const reduced = usePrefersReducedMotion()
  const extinguish = useCallback((id: number) => setLights((items) => items.filter((n) => n !== id)), [])
  const footerRef = useRef<HTMLElement>(null)
  const [revealed, setRevealed] = useState(false)
  useEffect(() => {
    const el = footerRef.current
    if (!el || reduced || !('IntersectionObserver' in window)) return setRevealed(true)
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setRevealed(true)
          io.disconnect()
        }
      },
      { threshold: 0.25 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [reduced])
  const arch =
    'M12 390V175Q0 133 32 122Q23 88 68 75Q66 44 124 33Q160 24 180 4Q200 24 236 33Q294 44 292 75Q337 88 328 122Q360 133 348 175V390Z'
  return (
    <footer className={revealed ? 'night is-revealed' : 'night'} ref={footerRef}>
      <div className="sky" aria-hidden="true">
        <div className="moon" />
        {Array.from({ length: 46 }, (_, i) => (
          <i
            key={i}
            style={{
              left: `${(i * 47) % 99}%`,
              top: `${(i * i * 13 + 7) % 71}%`,
              animationDelay: `-${i * 0.37}s`,
            }}
          />
        ))}
        <img src="/assets/temple-ghat.svg" alt="" />
        <img src="/assets/temple-ghat.svg" alt="" />
      </div>
      <svg className="jharokha" viewBox="-12 -14 384 420" role="img" aria-label={wedding.photos.closing.alt}>
        <defs>
          <linearGradient id="sheen" x1="0" x2="1">
            <stop offset="0" stopColor="#fff3d6" stopOpacity="0" />
            <stop offset="0.5" stopColor="#fff3d6" stopOpacity="0.32" />
            <stop offset="1" stopColor="#fff3d6" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="vignette" x1="0" x2="0" y1="0.6" y2="1">
            <stop offset="0" stopColor="#091c2d" stopOpacity="0" />
            <stop offset="1" stopColor="#091c2d" stopOpacity="0.55" />
          </linearGradient>
          <clipPath id="arch">
            <path d={arch} />
          </clipPath>
        </defs>
        <g stroke="currentColor" fill="none">
          <path d={arch} strokeWidth="19" />
          <path d={arch} stroke="#193940" strokeWidth="16" />
          <path d={arch} strokeWidth="11" strokeDasharray="1 5" />
          <path d={arch} strokeWidth="6" />
        </g>
        <g clipPath="url(#arch)">
          <g className="jharokha-photo">
            <image href={wedding.photos.closing.src} x="-26" y="-34" width="412" height="618" />
          </g>
          <rect className="jharokha-sheen" x="-60" y="-20" width="70" height="440" fill="url(#sheen)" />
          <rect className="jharokha-vignette" x="0" y="0" width="360" height="390" fill="url(#vignette)" />
        </g>
      </svg>
      <div className="farewell">
        <p>With love</p>
        <div className="script">{wedding.siteTitle}</div>
        <p>
          {wedding.date.display} <span>✦</span> {wedding.venue.city}
        </p>
        <button
          type="button"
          className={lights.length ? 'light-diya glowing' : 'light-diya'}
          onClick={(event) => {
            const button = event.currentTarget
            const footer = button.closest('footer')!
            if (footer.getBoundingClientRect().bottom > window.innerHeight + 1) {
              footer.scrollIntoView({ block: 'end', behavior: reduced ? 'instant' : 'smooth' })
            }
            const number = ++next.current
            setLights((items) => (reduced ? [number] : [...items.slice(-4), number]))
          }}
        >
          <svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6">
            <path d="M2 18Q16 21 30 18Q16 39 2 18Z" />
            <path className="wick" fill="currentColor" d="M16 15C9 15 14 8 17 2C17 8 24 13 16 15Z" />
          </svg>
          Light a diya
        </button>
      </div>
      {lights.map((number) => (
        <Diya key={number} number={number} reduced={reduced} onDone={extinguish} />
      ))}
    </footer>
  )
}
