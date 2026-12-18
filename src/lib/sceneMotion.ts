import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

/** Scroll-driven motion for a mounted scene: timeline hearts fill one by one, lines draw, text rises in. */
export function setupSceneMotion(root: HTMLElement) {
  const ctx = gsap.context(() => {
    const hearts = gsap.utils.toArray<HTMLElement>('[data-heart]')
    const lines = gsap.utils.toArray<HTMLElement>('[data-tl-line]')

    gsap.set('[data-heart-fill]', { clipPath: 'inset(100% 0% 0% 0%)' })
    gsap.set(lines, { scaleY: 0, transformOrigin: '50% 0%' })

    hearts.forEach((h) => {
      const fill = h.querySelector('[data-heart-fill]')
      const tl = gsap.timeline({ paused: true })
        .fromTo(h, { scale: 0.85 }, { scale: 1, duration: 0.5, ease: 'back.out(2.5)' }, 0)
        .to(fill, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'power2.inOut' }, 0)
        .fromTo(h, { scale: 1 }, { scale: 1.28, duration: 0.35, yoyo: true, repeat: 1, ease: 'sine.inOut' }, 1.3)
      ScrollTrigger.create({ trigger: h, start: 'top 78%', once: true, onEnter: () => { tl.play() } })
    })
    lines.forEach((line) => {
      ScrollTrigger.create({ trigger: line, start: 'top 82%', once: true, onEnter: () => { gsap.to(line, { scaleY: 1, duration: 1.4, ease: 'power1.inOut' }) } })
    })

    // soft heartbeat on small heart glyphs
    gsap.utils.toArray<HTMLElement>('[data-beat]').forEach((el) => {
      gsap.to(el, { scale: 1.3, duration: 0.7, ease: 'sine.inOut', yoyo: true, repeat: -1, repeatDelay: 0.5, transformOrigin: '50% 50%' })
    })

    // text rises into place
    const rise = gsap.utils.toArray<HTMLElement>('[data-rise]')
    gsap.set(rise, { opacity: 0, y: 26 })
    ScrollTrigger.batch(rise, {
      start: 'top 90%',
      once: true,
      onEnter: (els) => gsap.to(els, { opacity: (_i, t: HTMLElement) => Number(t.dataset.o ?? 1), y: 0, duration: 1.4, ease: 'power3.out', stagger: 0.12, overwrite: true }),
    })

  }, root)
  ScrollTrigger.refresh()
  return ctx
}
