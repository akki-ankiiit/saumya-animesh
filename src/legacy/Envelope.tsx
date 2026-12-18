import { useEffect, useRef, useState } from 'react'
import { animate } from 'motion'
import { wedding } from '../data/wedding'
import { formatInZone, zonedTimeToUtc } from '../lib/dates'
import { usePrefersReducedMotion } from '../lib/hooks'
import type { SectionId } from '../lib/nav'
import { WaxSeal } from './WaxSeal'

type Phase = 'closed' | 'opening' | 'open'

interface Props {
  initialOpen: boolean
  onOpened: () => void
  go: (id: SectionId) => void
}

/**
 * Opening choreography. Every animation is started together from t = 0 with its own delay, so the whole
 * sequence is one timeline that can be read (and tuned) from this table. Times are in seconds.
 *
 *   0.00  press       seal sinks under the thumb
 *   0.10  release     seal lifts and the closed sheet's lettering fades
 *   0.34  wash        ivory sheet dissolves into burgundy while the seal floats on its own to the flap
 *   0.95  arrive      cream envelope eases into frame (slight camera push-in), ground shadow settles
 *   1.75  handoff     floating seal becomes the seal on the flap (same pixels)
 *   1.80  flap        flap rotates about its hinge; passes behind the card past vertical
 *   2.45  card        card slides up out of the pocket as the flap clears it
 *   3.05  settle      names, line and navigation arrive
 */
const T = { press: 0, release: 0.1, wash: 0.38, arrive: 0.95, handoff: 1.75, flap: 1.8, card: 2.45, settle: 3.05, end: 4.0 }
const D = { press: 0.12, release: 0.24, wash: 0.85, fly: 0.95, arrive: 0.85, flap: 1.1, card: 1.25, settle: 0.9 }
const CARD_RISE = '-43%'
const PERSPECTIVE = 1500

const flapTransform = (deg: number) => `perspective(${PERSPECTIVE}px) rotateX(${deg}deg)`

function decodeAll(root: HTMLElement | null) {
  const imgs = Array.from(root?.querySelectorAll('img') ?? [])
  return Promise.all(imgs.map((i) => (i.complete ? Promise.resolve() : i.decode().catch(() => undefined))))
}

function preloadImages(urls: string[]) {
  return Promise.all(
    urls.map(
      (u) =>
        new Promise<void>((res) => {
          const i = new Image()
          i.onload = i.onerror = () => res()
          i.src = u
        }),
    ),
  )
}

export function Envelope({ initialOpen, onOpened, go }: Props) {
  const [phase, setPhase] = useState<Phase>(initialOpen ? 'open' : 'closed')
  const busy = useRef(false)
  const controls = useRef<{ stop?: () => void; cancel?: () => void; complete?: () => void }[]>([])
  const timers = useRef<number[]>([])
  const reduced = usePrefersReducedMotion()

  const stage = useRef<HTMLElement>(null)
  const paper = useRef<HTMLDivElement>(null)
  const paperText = useRef<HTMLDivElement>(null)
  const sealWrap = useRef<HTMLDivElement>(null)
  const envWrap = useRef<HTMLDivElement>(null)
  const ground = useRef<HTMLDivElement>(null)
  const flap = useRef<HTMLDivElement>(null)
  const flapFront = useRef<HTMLDivElement>(null)
  const flapBack = useRef<HTMLDivElement>(null)
  const flapShadow = useRef<HTMLDivElement>(null)
  const card = useRef<HTMLDivElement>(null)
  const anchor = useRef<HTMLSpanElement>(null)
  const copy = useRef<HTMLDivElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)

  const { couple, envelope, photos, details } = wedding
  const ts = zonedTimeToUtc(wedding.date.local, wedding.date.timeZone)
  const dateText = formatInZone(ts, wedding.date.timeZone, { month: 'long', day: 'numeric', year: 'numeric' })
  const place = details.venues[0].city

  useEffect(
    () => () => {
      controls.current.forEach((c) => c.stop?.())
      timers.current.forEach((t) => window.clearTimeout(t))
    },
    [],
  )

  // Warm every opening asset so no phase waits on the network.
  useEffect(() => {
    if (initialOpen) return
    const phone = window.matchMedia('(max-width: 600px)').matches
    const sm = phone ? (window.matchMedia('(orientation: portrait)').matches ? '-p' : '-sm') : ''
    void preloadImages(['pocket', 'env-back', 'flap-front', 'flap-back', 'card'].map((n) => `/assets/stationery/${n}${sm}.webp`))
    void decodeAll(stage.current)
  }, [initialOpen])

  const open = async () => {
    if (busy.current || phase !== 'closed') return
    busy.current = true
    if (reduced) {
      setPhase('open')
      onOpened()
      heading.current?.focus({ preventScroll: true })
      return
    }
    setPhase('opening')
    await decodeAll(stage.current)

    const sealEl = sealWrap.current!
    const box = sealEl.getBoundingClientRect()
    const tgt = anchor.current!.getBoundingClientRect()
    const dx = tgt.left + tgt.width / 2 - (box.left + box.width / 2)
    const dy = tgt.top + tgt.height / 2 - (box.top + box.height / 2)
    const s = tgt.width / box.width
    const flapEl = flap.current!
    const ease = { out: [0.22, 0.7, 0.2, 1] as const, inOut: [0.45, 0, 0.25, 1] as const, fly: [0.5, 0, 0.2, 1] as const }
    const keep = <C extends { stop?: () => void }>(c: C) => (controls.current.push(c), c)
    const at = (fn: () => void, t: number) => timers.current.push(window.setTimeout(fn, t * 1000))

    // press, release, lift
    keep(animate(sealEl, { scale: [1, 0.93] }, { delay: T.press, duration: D.press, ease: 'easeOut' }))
    keep(animate(paperText.current!, { opacity: 0 }, { delay: T.release + 0.05, duration: 0.35, ease: 'easeOut' }))
    keep(animate(sealEl, { scale: [0.93, 1.07], y: [0, -10] }, { delay: T.release + 0.02, duration: D.release, ease: ease.out }))

    // wash to burgundy; the seal floats alone to the flap
    keep(animate(paper.current!, { opacity: [1, 0] }, { delay: T.wash, duration: D.wash, ease: ease.inOut }))
    keep(animate(sealEl, { x: [0, dx], y: [-10, dy], scale: [1.07, s] }, { delay: T.wash, duration: D.fly, ease: ease.fly }))

    // the cream envelope arrives with a slight push-in
    keep(animate(envWrap.current!, { opacity: [0, 1], y: ['16px', '0px'], scale: [0.965, 1] }, { delay: T.arrive, duration: D.arrive, ease: ease.out }))
    keep(animate(ground.current!, { opacity: [0, 1], scale: [0.86, 1] }, { delay: T.arrive + 0.1, duration: 1.1, ease: ease.out }))
    at(() => {
      stage.current!.dataset.sealSwap = '1'
    }, T.handoff)

    // flap: rotates about its hinge, drops behind the card once past vertical
    let behind = false
    keep(
      animate(0, 1, {
        delay: T.flap,
        duration: D.flap,
        ease: ease.inOut,
        onUpdate: (p) => {
          flapEl.style.transform = flapTransform(180 * p)
          flapFront.current!.style.filter = `brightness(${1 - 0.3 * Math.min(1, p * 2)})`
          flapBack.current!.style.filter = `brightness(${0.74 + 0.3 * Math.max(0, p * 2 - 1)})`
          flapShadow.current!.style.opacity = String(Math.max(0, 1 - p * 5))
          if (!behind && p > 0.5) {
            behind = true
            flapEl.dataset.face = 'back'
            flapEl.classList.add('is-behind')
          }
        },
      }),
    )

    // card slides out of the pocket as the flap clears it
    keep(animate(card.current!, { y: ['0%', CARD_RISE] }, { delay: T.card, duration: D.card, ease: ease.out }))

    // settle into the wedding content
    at(onOpened, T.settle)
    keep(animate(copy.current!, { opacity: [0, 1], y: ['14px', '0px'] }, { delay: T.settle, duration: D.settle, ease: ease.out }))
    at(() => {
      setPhase('open')
      heading.current?.focus({ preventScroll: true })
    }, T.end)
  }

  const hint = (
    <>
      <span className="hint--touch">{envelope.openHint}</span>
      <span className="hint--pointer">{envelope.openHintPointer}</span>
    </>
  )

  return (
    <section id="home" ref={stage} className={`stage ${reduced ? 'is-reduced' : ''}`} data-phase={phase} aria-label="Invitation">
      <div className="stage__scene">
        <div className="env-wrap" ref={envWrap}>
          <div className="env-ground" ref={ground} />
          <div className="env">
            <div className="env__back" />

            <div className="env__card" ref={card}>
              <div className="card__content">
                <figure className="card__photo">
                  <img src={photos.card.src} alt={photos.card.alt} width={photos.card.width} height={photos.card.height} decoding="async" />
                </figure>
                <div className="card__text">
                  <p className="card__title script">{envelope.cardTitle}</p>
                  <p className="card__names">
                    {couple.partnerOne.first} <span>{couple.joiner}</span> {couple.partnerTwo.first}
                  </p>
                  <p className="card__date">{dateText}</p>
                  <p className="card__place">{place}</p>
                </div>
              </div>
            </div>

            <div className="env__pocket" />
            <div className="flap-shadow" ref={flapShadow} />

            <div className="env__flap" ref={flap}>
              <div className="flap__face flap__face--front" ref={flapFront} />
              <div className="flap__face flap__face--back" ref={flapBack} />
              <span className="flap__seal" ref={anchor}>
                <WaxSeal />
              </span>
            </div>
          </div>
        </div>

        <div className="stage__copy" ref={copy} inert={phase === 'closed'}>
          <p className="eyebrow eyebrow--light">{envelope.afterOpenEyebrow}</p>
          <h1 className="stage__names" ref={heading} tabIndex={-1}>
            {couple.partnerOne.first} <span className="amp">{couple.joiner}</span> {couple.partnerTwo.first}
          </h1>
          <p className="stage__line script">{envelope.afterOpenLine}</p>
          <a
            className="stage__cue"
            href="/our-story"
            onClick={(e) => {
              e.preventDefault()
              go('our-story')
            }}
          >
            <span>Our story</span>
            <i aria-hidden="true" />
          </a>
        </div>
      </div>

      <div className="paper" ref={paper} onClick={() => void open()}>
        <div className="paper__flapwrap">
          <div className="paper__flap" />
        </div>
        <svg className="paper__lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 100L50 56L100 100" />
        </svg>
        <div className="paper__text" ref={paperText}>
          <p className="paper__eyebrow">{envelope.eyebrow}</p>
          <p className="paper__script script">{envelope.script}</p>
          <p className="paper__hint">{hint}</p>
        </div>
      </div>

      <div className="seal-float" ref={sealWrap}>
        <button
          type="button"
          className="seal-btn"
          onClick={(e) => {
            e.stopPropagation()
            void open()
          }}
          aria-label={envelope.sealLabel}
          disabled={phase !== 'closed'}
        >
          <WaxSeal />
        </button>
      </div>
    </section>
  )
}
