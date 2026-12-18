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

const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms))
const CARD_RISE = '-43.5%'

function decodeAll(root: HTMLElement | null) {
  const imgs = Array.from(root?.querySelectorAll('img') ?? [])
  return Promise.all(imgs.map((i) => (i.complete ? Promise.resolve() : i.decode().catch(() => undefined))))
}

export function Envelope({ initialOpen, onOpened, go }: Props) {
  const [phase, setPhase] = useState<Phase>(initialOpen ? 'open' : 'closed')
  const busy = useRef(false)
  const reduced = usePrefersReducedMotion()

  const stage = useRef<HTMLElement>(null)
  const paper = useRef<HTMLDivElement>(null)
  const paperText = useRef<HTMLDivElement>(null)
  const sealWrap = useRef<HTMLDivElement>(null)
  const envWrap = useRef<HTMLDivElement>(null)
  const flap = useRef<HTMLDivElement>(null)
  const flapShadow = useRef<HTMLDivElement>(null)
  const card = useRef<HTMLDivElement>(null)
  const anchor = useRef<HTMLSpanElement>(null)
  const copy = useRef<HTMLDivElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)

  const { couple, envelope, photos, details } = wedding
  const ts = zonedTimeToUtc(wedding.date.local, wedding.date.timeZone)
  const dateText = formatInZone(ts, wedding.date.timeZone, { month: 'long', day: 'numeric', year: 'numeric' })
  const place = details.venues[0].city

  // Warm the opening assets so no phase waits on the network.
  useEffect(() => {
    if (initialOpen) return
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

    // 1. press, release and lift the seal
    await animate(sealEl, { scale: 0.93 }, { duration: 0.12, ease: 'easeOut' })
    animate(paperText.current!, { opacity: 0 }, { duration: 0.35, ease: 'easeOut' })
    await animate(sealEl, { scale: 1.08, y: -10 }, { duration: 0.26, ease: [0.2, 0.7, 0.2, 1] })

    // 2. wash to burgundy while the seal floats alone to the flap
    animate(paper.current!, { opacity: 0 }, { duration: 0.8, ease: [0.45, 0, 0.25, 1] })
    const fly = animate(sealEl, { x: dx, y: dy, scale: s }, { duration: 0.85, ease: [0.55, 0, 0.2, 1] })

    // 3. the cream envelope comes into the composition under the seal
    await wait(480)
    const fade = animate(envWrap.current!, { opacity: [0, 1] }, { duration: 0.6, ease: 'easeOut' })
    await Promise.all([fly, fade])
    stage.current!.dataset.sealSwap = '1'

    // 4. the flap rotates about its hinge; it drops behind the card once past vertical
    const flapEl = flap.current!
    let behind = false
    const flapAnim = animate(0, 1, {
      duration: 1.05,
      ease: [0.5, 0, 0.25, 1],
      onUpdate: (p) => {
        flapEl.style.transform = `rotateX(${180 * p}deg)`
        if (!behind && p > 0.5) {
          behind = true
          flapEl.classList.add('is-behind')
        }
        flapShadow.current!.style.opacity = String(Math.max(0, 1 - p * 6))
      },
    })

    // 5. the card slides up out of the envelope as the flap clears it
    await wait(600)
    const cardAnim = animate(card.current!, { y: ['0%', CARD_RISE] }, { duration: 1.1, ease: [0.22, 0.7, 0.2, 1] })

    // 6. settle into the wedding content
    await wait(620)
    onOpened()
    const copyAnim = animate(copy.current!, { opacity: [0, 1], y: ['14px', '0px'] }, { duration: 0.8, ease: [0.22, 0.7, 0.2, 1] })
    await Promise.all([flapAnim, cardAnim, copyAnim])
    setPhase('open')
    heading.current?.focus({ preventScroll: true })
  }

  const hint = (
    <>
      <span className="hint--touch">{envelope.openHint}</span>
      <span className="hint--pointer">{envelope.openHintPointer}</span>
    </>
  )

  return (
    <section
      id="home"
      ref={stage}
      className={`stage ${reduced ? 'is-reduced' : ''}`}
      data-phase={phase}
      aria-label="Invitation"
    >
      <div className="stage__scene">
        <div className="env-wrap" ref={envWrap}>
          <div className="env-ground" />
          <div className="env">
            <div className="env__back" />

            <div className="env__card" ref={card}>
              <div className="card__frame">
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

            <div className="env__pocket">
              <div className="pocket__tri pocket__tri--l" />
              <div className="pocket__tri pocket__tri--r" />
              <div className="pocket__tri pocket__tri--b" />
              <svg className="pocket__lines" viewBox="0 0 142 100" preserveAspectRatio="none" aria-hidden="true">
                <path d="M0 0L71 52L142 0" />
                <path d="M0 100L71 52L142 100" />
              </svg>
            </div>

            <div className="flap-shadow" ref={flapShadow}>
              <div className="flap-shadow__shape" />
            </div>

            <div className="env__flap" ref={flap}>
              <div className="flap__face flap__face--front">
                <span className="flap__seal" ref={anchor}>
                  <WaxSeal />
                </span>
              </div>
              <div className="flap__face flap__face--back" />
            </div>
          </div>
        </div>

        <div className="stage__copy" ref={copy} inert={phase === 'closed'}>
          <p className="eyebrow eyebrow--light">{envelope.afterOpenEyebrow}</p>
          <h1 className="stage__names" ref={heading} tabIndex={-1}>
            {couple.partnerOne.first} <span className="script">{couple.joiner}</span> {couple.partnerTwo.first}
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
        <button type="button" className="seal-btn" onClick={(e) => { e.stopPropagation(); void open() }} aria-label={envelope.sealLabel} disabled={phase !== 'closed'}>
          <WaxSeal />
        </button>
      </div>
    </section>
  )
}
