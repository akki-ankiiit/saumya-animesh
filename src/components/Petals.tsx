import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'

const COUNT = 6
const TONES: [string, string][] = [
  ['#c9485b', '#7d1d2f'],
  ['#d9677a', '#8f2438'],
  ['#b83248', '#6a1426'],
  ['#e58a98', '#a03348'],
]

function Petal({ i }: { i: number }) {
  const [a, b] = TONES[i % TONES.length]
  return (
    <svg viewBox="0 0 40 52" width="100%" height="100%" aria-hidden="true">
      <defs>
        <radialGradient id={`pg${i}`} cx="35%" cy="30%" r="80%">
          <stop offset="0" stopColor={a} />
          <stop offset="1" stopColor={b} />
        </radialGradient>
      </defs>
      <path d="M18 6C34-2 45 9 34 27Q28 40 10 46C14 29-6 20 4 8Q9 1 18 6" fill={`url(#pg${i})`} />
      <path d="M4 8Q16 9 24 5Q15 13 4 8" fill="#ffbac2" opacity=".6" />
    </svg>
  )
}

export function Petals() {
  const host = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = host.current
    if (!el) return
    const ctx = gsap.context(() => {
      const rnd = gsap.utils.random
      gsap.utils.toArray<HTMLElement>('.petal').forEach((p, i) => {
        const inner = p.firstElementChild as HTMLElement
        const size = rnd(14, 26)
        gsap.set(p, { left: `${(i + 0.2) * 16}%`, y: '-6vh', width: size, height: size * 1.3 })
        const dur = rnd(17, 26)
        gsap
          .timeline({ repeat: -1 })
          .to(p, { y: '106vh', x: `${rnd(-6, 6)}vw`, duration: dur, ease: 'none' }, 0)
          .to(p, { opacity: 0.72, duration: 2 }, 0)
          .to(p, { opacity: 0, duration: 3 }, dur - 3)
          .progress((i * 0.38) % 1)
        gsap.to(inner, {
          x: rnd(25, 55),
          rotation: rnd(-40, 40),
          rotationX: rnd(60, 140),
          rotationY: rnd(40, 120),
          duration: rnd(3.5, 5.5),
          ease: 'sine.inOut',
          yoyo: true,
          repeat: -1,
          delay: -rnd(0, 4),
        })
      })
    }, el)
    return () => ctx.revert()
  }, [])
  return (
    <div ref={host} className="petals" aria-hidden="true">
      {Array.from({ length: COUNT }, (_, i) => (
        <div className="petal" key={i}>
          <div className="petal__in">
            <Petal i={i} />
          </div>
        </div>
      ))}
    </div>
  )
}
