import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { wedding } from '../data/wedding'

const portraits = [wedding.photos.welcome, ...wedding.photos.gallery]

function Cord() {
  return (
    <svg className="gallery-cord" viewBox="0 0 1000 60" fill="none" aria-hidden="true">
      {['#875222', '#e2b978', '#fff0bc'].map((stroke, i) => (
        <path key={stroke} d="M0 0 Q500 120 1000 0" stroke={stroke} strokeWidth={4 - i * 1.5}
          strokeDasharray={i === 2 ? '3 2' : undefined} vectorEffect="non-scaling-stroke" />
      ))}
    </svg>
  )
}

export function Gallery() {
  const strip = useRef<HTMLDivElement>(null)
  const [nearby, setNearby] = useState(false)
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      setNearby(true)
      observer.disconnect()
    }, { rootMargin: '600px' })
    observer.observe(strip.current!)
    return () => observer.disconnect()
  }, [])
  const dialog = useRef<HTMLDialogElement>(null)
  const touch = useRef<{ x: number; y: number } | null>(null)
  const [index, setIndex] = useState<number | null>(null)
  useLayoutEffect(() => {
    const viewer = dialog.current!
    if (index !== null && !viewer.open) viewer.showModal()
  }, [index])
  function step(direction: number) {
    setIndex((i) => ((i ?? 0) + direction + portraits.length) % portraits.length)
  }
  return (
    <>
      <div className="gallery" ref={strip}>
        <Cord />
        <Cord />
        {portraits.map((photo, i) => (
          <button type="button" aria-label={`Enlarge: ${photo.alt}`} key={photo.src} onClick={() => setIndex(i)}>
            <span className="hanging-print">
              <svg className="frame-wire" viewBox="0 0 200 40" fill="none" aria-hidden="true">
                <path d="M30 53 100 0 170 53" stroke="currentColor" />
                <path d="M30 53 100 0 170 53" stroke="#ffedc1" strokeWidth="2.6" strokeLinecap="round" strokeDasharray=".2 5" />
                <g fill="#852439" stroke="currentColor" strokeWidth="1.5">
                  <path d="M100 8q-10 11 0 15 10-4 0-15Z" />
                  <circle cx="100" r="7" />
                  <circle cx="100" r="3" fill="#ffedc1" />
                </g>
              </svg>
              <span className="photo-frame">
                <span className="photo-window">
                  <img className="portrait" {...photo} src={nearby ? photo.src : undefined} decoding="async" />
                  <span className="photo-sheen" aria-hidden="true" />
                </span>
              </span>
            </span>
          </button>
        ))}
      </div>
      <dialog
        className="album"
        ref={dialog}
        aria-label="Wedding photographs"
        onClose={() => {
          touch.current = null
          setIndex(null)
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget || e.target === e.currentTarget.querySelector('.album-stage'))
            dialog.current?.close()
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') step(-1)
          if (e.key === 'ArrowRight') step(1)
        }}
      >
        <button
          type="button"
          className="dismiss"
          aria-label="Close photograph"
          onClick={() => dialog.current?.close()}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 5l14 14M19 5 5 19" />
          </svg>
        </button>
        <div className="album-stage">
          {index !== null && (
            <img
              key={index}
              draggable={false}
              {...portraits[index]}
              onTouchCancel={() => {
                touch.current = null
              }}
              onTouchStart={(e) => {
                const t = e.touches[0]
                touch.current = e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null
              }}
              onTouchEnd={(e) => {
                if (!touch.current) return
                const dx = e.changedTouches[0].clientX - touch.current.x
                const dy = e.changedTouches[0].clientY - touch.current.y
                if (Math.abs(dx) > Math.max(48, Math.abs(dy) * 1.5)) step(dx < 0 ? 1 : -1)
                touch.current = null
              }}
            />
          )}
        </div>
        <div className="album-controls">
          <button type="button" aria-label="Previous photograph" onClick={() => step(-1)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15 4l-8 8 8 8" />
            </svg>
          </button>
          <span aria-live="polite" aria-atomic="true">
            {(index ?? 0) + 1} / {portraits.length}
          </span>
          <button type="button" aria-label="Next photograph" onClick={() => step(1)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M9 4l8 8-8 8" />
            </svg>
          </button>
        </div>
      </dialog>
    </>
  )
}
