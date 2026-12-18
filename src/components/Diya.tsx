import { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'

interface Props {
  number: number
  reduced: boolean
  onDone: (number: number) => void
}

export function Diya({ number, reduced, onDone }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const id = `lamp-${number}`
  useLayoutEffect(() => {
    if (reduced) return
    const lamp = ref.current!
    const side = number % 2 ? 1 : -1
    const wick = lamp.closest('footer')!.querySelector('.wick')!.getBoundingClientRect()
    const target = lamp.getBoundingClientRect()
    const x = wick.left + wick.width / 2 - (target.left + target.width / 2)
    const y = wick.top + wick.height / 2 - (target.top + target.height / 2)
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ onComplete: () => onDone(number) })
      // The ember and its trailing flecks curve down from the button to the wick.
      tl.from('.ember', { x, duration: 0.78, stagger: 0.035, ease: 'sine.inOut' })
        .from('.ember', { y, duration: 0.78, stagger: 0.035, ease: 'power2.in' }, 0)
        .to('.ember', { opacity: 0, duration: 0.18, stagger: 0.035 }, 0.73)
        .from('.vessel', { opacity: 0, y: 14, duration: 0.65, ease: 'power2.out' }, 0.1)
        .from('.fire', { svgOrigin: '80 79', scaleY: 0.12, scaleX: 0.4, opacity: 0, duration: 0.55, ease: 'power2.out' }, 0.74)
        .from('.halo', { svgOrigin: '80 63', scale: 0.18, opacity: 0, duration: 1.1, ease: 'power2.out' }, 0.72)
        .from('.reflection', { opacity: 0, duration: 0.65 }, 0.78)
        .fromTo(
          '.ripple',
          { svgOrigin: '80 116', scale: 0.3, opacity: 0.85 },
          { scale: 1.55, opacity: 0, duration: 2.3, stagger: 0.47, repeat: 2, ease: 'power2.out' },
          0.78,
        )
        .fromTo(
          '.spark',
          { opacity: 0 },
          {
            x: (i) => Math.sin(i * 2.4) * 48,
            y: (i) => -45 - ((i * 19) % 60),
            keyframes: { opacity: [0, 1, 0] },
            scale: 0.2,
            duration: 1.6,
            stagger: 0.09,
            ease: 'power1.out',
          },
          0.92,
        )
        .to(
          '.fire',
          {
            svgOrigin: '80 79',
            skewX: 7,
            scaleY: 0.87,
            duration: 0.39,
            repeat: 25,
            yoyo: true,
            ease: 'sine.inOut',
          },
          1.3,
        )
        .to(
          '.vessel',
          {
            svgOrigin: '80 105',
            rotation: 3 * side,
            y: 3,
            duration: 1.1,
            yoyo: true,
            repeat: 9,
            ease: 'sine.inOut',
          },
          0.8,
        )
        .to(
          '.reflection',
          {
            svgOrigin: '80 118',
            scaleX: 0.74,
            opacity: 0.58,
            duration: 0.63,
            yoyo: true,
            repeat: 15,
            ease: 'sine.inOut',
          },
          1.45,
        )
        .to(lamp, { x: `${side * 39}vw`, scale: 0.48, duration: 9.6, ease: 'sine.inOut' }, 1.25)
        .to(lamp, { opacity: 0, duration: 1.65, ease: 'sine.inOut' }, 9.85)
    }, lamp)
    return () => ctx.revert()
  }, [number, reduced, onDone])
  return (
    <div className="wish" ref={ref} aria-hidden="true">
      {!reduced && [1, 0.72, 0.48, 0.28].map((size) => (
        <i className="ember" key={size} style={{ width: `${size * 10}px` }} />
      ))}
      <svg viewBox="0 0 160 160">
        <defs>
          <radialGradient id={`${id}-light`}>
            <stop stopColor="#fff6a3" stopOpacity=".95" />
            <stop offset=".3" stopColor="#ffb42d" stopOpacity=".52" />
            <stop offset="1" stopColor="#ff751f" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${id}-clay`} x2="0" y2="1">
            <stop stopColor="#ffba55" />
            <stop offset=".28" stopColor="#d65a23" />
            <stop offset=".8" stopColor="#8f2516" />
            <stop offset="1" stopColor="#fa9c38" />
          </linearGradient>
          <linearGradient id={`${id}-flame`} x2="0" y2="1">
            <stop stopColor="#fffad0" />
            <stop offset=".6" stopColor="#ffce32" />
            <stop offset="1" stopColor="#ff6715" />
          </linearGradient>
        </defs>
        <circle className="halo" cx="80" cy="63" r="88" fill={`url(#${id}-light)`} />
        {!reduced &&
          [0, 1, 2].map((i) => (
            <ellipse className="ripple" key={i} cx="80" cy="116" rx="76" ry="13" stroke="#ffdb85" fill="none" />
          ))}
        <g className="reflection" fill="#ffcc62">
          <ellipse cx="80" cy="122" rx="65" ry="19" fill={`url(#${id}-light)`} />
          {[42, 28, 34, 17, 11, 6].map((r, i) => (
            <ellipse key={i} cx={i % 2 ? 77 : 83} cy={118 + i * 5} rx={r} ry="1.45" opacity={0.92 - i * 0.11} />
          ))}
        </g>
        <g className="vessel">
          <path d="M13 79Q80 55 147 79Q80 113 13 79" fill="#9f3915" stroke="#ffd676" strokeWidth="2" />
          <ellipse cx="80" cy="80" rx="54" ry="8" fill="#ffae28" />
          <path
            d="M13 79Q80 99 147 79Q123 115 80 114Q37 115 13 79Z"
            fill={`url(#${id}-clay)`}
            stroke="#ffcd6b"
            strokeWidth="2"
          />
          <path d="M27 86Q80 105 133 86M41 99Q80 116 119 99" fill="none" stroke="#ffcd6b" strokeWidth="1.5" />
          <path
            d="M40 94Q80 110 120 94"
            fill="none"
            stroke="#ffeaa7"
            strokeWidth="3.8"
            strokeLinecap="round"
            strokeDasharray=".2 8"
          />
          <path d="M73 86L81 73" stroke="#6c240d" strokeWidth="4" />
          <g className="fire">
            <path d="M80 80C48 73 84 40 83 17C86 39 110 70 80 80Z" fill={`url(#${id}-flame)`} />
            <path d="M80 77Q65 70 82 41Q95 68 80 77" fill="#fffbd5" />
          </g>
        </g>
        {!reduced &&
          Array.from({ length: 12 }, (_, i) => (
            <circle key={i} className="spark" cx="80" cy="64" r={1 + (i % 3) * 0.4} fill="#ffed90" />
          ))}
      </svg>
    </div>
  )
}
