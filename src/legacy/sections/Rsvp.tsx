import { useRef, useState, type FormEvent } from 'react'
import { wedding } from '../data/wedding'
import { formatCalendarDate } from '../lib/dates'
import { submitRsvp, validateRsvp, type RsvpErrors, type RsvpResult } from '../lib/rsvp'
import { Reveal } from '../components/Reveal'
import { Title } from '../lib/text'
import { WaxSeal } from '../components/WaxSeal'
import { Picture } from '../components/Picture'

type Status = 'idle' | 'submitting' | 'done'

export function Rsvp() {
  const { rsvp, faq, closing, footer, photos } = wedding
  const L = rsvp.labels
  const deadline = formatCalendarDate(wedding.date.rsvpDeadline, { month: 'long', day: 'numeric', year: 'numeric' })

  const [name, setName] = useState('')
  const [attending, setAttending] = useState<boolean | null>(null)
  const [plusOne, setPlusOne] = useState(false)
  const [plusOneName, setPlusOneName] = useState('')
  const [dietary, setDietary] = useState('')
  const [message, setMessage] = useState('')
  const [errors, setErrors] = useState<RsvpErrors>({})
  const [status, setStatus] = useState<Status>('idle')
  const [result, setResult] = useState<RsvpResult | null>(null)
  const formRef = useRef<HTMLFormElement>(null)
  const doneRef = useRef<HTMLDivElement>(null)

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (status === 'submitting') return
    const errs = validateRsvp({ name, attending, plusOne, plusOneName, message })
    setErrors(errs)
    const first = (['name', 'attending', 'plusOneName', 'message'] as const).find((k) => errs[k])
    if (first) {
      const target = formRef.current?.querySelector<HTMLElement>(first === 'attending' ? 'input[name="attending"]' : `[name="${first}"]`)
      target?.focus()
      return
    }
    setStatus('submitting')
    const guest = attending && plusOne
    const res = await submitRsvp({
      name: name.trim(),
      attending: attending === true,
      plusOne: !!guest,
      plusOneName: guest ? plusOneName.trim() : '',
      dietary: attending ? dietary.trim() : '',
      message: message.trim(),
      submittedAt: new Date().toISOString(),
    })
    setResult(res)
    if (res.status === 'failed') {
      setStatus('idle')
      return
    }
    setStatus('done')
    window.setTimeout(() => doneRef.current?.focus(), 0)
  }

  const errorList = Object.entries(errors).filter(([, v]) => v) as [keyof RsvpErrors, string][]
  const fieldId = (k: string) => `rsvp-${k}`
  const describedBy = (k: keyof RsvpErrors, hint?: string) => [errors[k] ? `${fieldId(k)}-error` : '', hint ?? ''].filter(Boolean).join(' ') || undefined

  return (
    <section id="rsvp" className="rsvp" aria-labelledby="rsvp-title">
      <div className="rsvp__wine on-wine">
        <div className="container rsvp__inner">
          <Reveal className="rsvp__head">
            <p className="eyebrow">{rsvp.eyebrow}</p>
            <h2 className="display display--xl" id="rsvp-title"><Title text={rsvp.heading} /></h2>
            <p className="prose">{rsvp.intro}</p>
            <p className="rsvp__deadline">Kindly reply by <time dateTime={wedding.date.rsvpDeadline}>{deadline}</time></p>
          </Reveal>

          <Reveal className="rsvp__sheet paper-surface" delay={100}>
            {status === 'done' && result && result.status !== 'failed' ? (
              <div className="confirm" role="status" tabIndex={-1} ref={doneRef} data-result={result.status}>
                <span className="confirm__seal"><WaxSeal /></span>
                {result.status === 'dev-only' ? (
                  <>
                    <h3 className="confirm__title">Reply captured in development mode</h3>
                    <p className="confirm__dev">
                      This site has no RSVP destination configured, so your reply was <strong>not delivered</strong> to the couple. Set an endpoint in <code>src/data/wedding.ts</code> to collect real replies.
                    </p>
                  </>
                ) : (
                  <>
                    <h3 className="confirm__title">Thank you, {name.trim().split(' ')[0]}</h3>
                    <p className="confirm__text">{attending ? rsvp.thanksAccepted : rsvp.thanksDeclined}</p>
                  </>
                )}
                <dl className="confirm__summary">
                  <div><dt>Name</dt><dd>{name.trim()}</dd></div>
                  <div><dt>Reply</dt><dd>{attending ? L.yes : L.no}</dd></div>
                  {attending && plusOne && <div><dt>Guest</dt><dd>{plusOneName.trim()}</dd></div>}
                  {attending && dietary.trim() && <div><dt>Dietary</dt><dd>{dietary.trim()}</dd></div>}
                </dl>
                <button type="button" className="btn btn--ghost" onClick={() => { setStatus('idle'); setResult(null) }}>
                  Change my reply
                </button>
              </div>
            ) : (
              <form ref={formRef} onSubmit={onSubmit} noValidate aria-describedby={errorList.length ? 'rsvp-summary' : undefined}>
                {result?.status === 'failed' && (
                  <p className="form-alert" role="alert">We could not send your reply. {result.reason} Please try again.</p>
                )}
                {errorList.length > 0 && (
                  <div className="form-alert" role="alert" id="rsvp-summary">
                    <p>Please check the following:</p>
                    <ul>
                      {errorList.map(([k, v]) => (
                        <li key={k}>{v}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="field">
                  <label htmlFor={fieldId('name')}>{L.name}</label>
                  <input
                    id={fieldId('name')} name="name" type="text" autoComplete="name" value={name}
                    onChange={(e) => setName(e.target.value)}
                    aria-invalid={errors.name ? true : undefined} aria-describedby={describedBy('name')} required
                  />
                  {errors.name && <p className="field__error" id={`${fieldId('name')}-error`}>{errors.name}</p>}
                </div>

                <fieldset className="field choice" aria-describedby={describedBy('attending')}>
                  <legend>{L.attending}</legend>
                  <div className="choice__row">
                    <label className={`choice__opt ${attending === true ? 'is-on' : ''}`}>
                      <input type="radio" name="attending" value="yes" checked={attending === true} onChange={() => setAttending(true)} />
                      <span>{L.yes}</span>
                    </label>
                    <label className={`choice__opt ${attending === false ? 'is-on' : ''}`}>
                      <input type="radio" name="attending" value="no" checked={attending === false} onChange={() => { setAttending(false); setPlusOne(false) }} />
                      <span>{L.no}</span>
                    </label>
                  </div>
                  {errors.attending && <p className="field__error" id={`${fieldId('attending')}-error`}>{errors.attending}</p>}
                </fieldset>

                {attending && (
                  <div className="conditional">
                    {rsvp.allowPlusOne && (
                      <div className="field">
                        <label className="check">
                          <input type="checkbox" name="plusOne" checked={plusOne} onChange={(e) => setPlusOne(e.target.checked)} />
                          <span className="check__box" aria-hidden="true" />
                          <span>{L.plusOne}</span>
                        </label>
                      </div>
                    )}
                    {plusOne && (
                      <div className="field conditional">
                        <label htmlFor={fieldId('plusOneName')}>{L.plusOneName}</label>
                        <input
                          id={fieldId('plusOneName')} name="plusOneName" type="text" autoComplete="off" value={plusOneName}
                          onChange={(e) => setPlusOneName(e.target.value)}
                          aria-invalid={errors.plusOneName ? true : undefined} aria-describedby={describedBy('plusOneName')} required
                        />
                        {errors.plusOneName && <p className="field__error" id={`${fieldId('plusOneName')}-error`}>{errors.plusOneName}</p>}
                      </div>
                    )}
                    <div className="field">
                      <label htmlFor={fieldId('dietary')}>{L.dietary} <span className="opt">({L.optional})</span></label>
                      <input id={fieldId('dietary')} name="dietary" type="text" value={dietary} onChange={(e) => setDietary(e.target.value)} aria-describedby="rsvp-dietary-hint" />
                      <p className="field__hint" id="rsvp-dietary-hint">{L.dietaryHint}</p>
                    </div>
                  </div>
                )}

                <div className="field">
                  <label htmlFor={fieldId('message')}>{L.message} <span className="opt">({L.optional})</span></label>
                  <textarea
                    id={fieldId('message')} name="message" rows={4} value={message} onChange={(e) => setMessage(e.target.value)}
                    aria-invalid={errors.message ? true : undefined} aria-describedby={describedBy('message', 'rsvp-message-count')}
                  />
                  <p className="field__hint field__hint--end" id="rsvp-message-count">{message.length} / {rsvp.maxMessageLength}</p>
                  {errors.message && <p className="field__error" id={`${fieldId('message')}-error`}>{errors.message}</p>}
                </div>

                <button type="submit" className="btn" disabled={status === 'submitting'}>
                  {status === 'submitting' ? 'Sending…' : L.submit}
                </button>
                {!rsvp.endpoint && (
                  <p className="field__hint dev-note" data-testid="dev-note">Development mode: no RSVP destination is configured, so replies are not delivered.</p>
                )}
              </form>
            )}
          </Reveal>
        </div>
      </div>

      <div className="faq paper-surface">
        <div className="container faq__inner">
          <Reveal className="faq__head">
            <p className="eyebrow">{faq.eyebrow}</p>
            <h2 className="display"><Title text={faq.heading} /></h2>
          </Reveal>
          <Reveal className="faq__list" delay={80}>
            {faq.items.map((f) => (
              <details className="faq__item" key={f.q}>
                <summary><span>{f.q}</span><i aria-hidden="true" /></summary>
                <p className="prose">{f.a}</p>
              </details>
            ))}
          </Reveal>
        </div>
      </div>

      <div className="closing on-wine">
        <Picture className="closing__img" photo={photos.closing} sizes="100vw" />
        <Reveal className="container closing__inner">
          <img className="divider divider--light" src="/assets/stationery/sprig.webp" alt="" width={960} height={120} loading="lazy" />
          <p className="eyebrow">{closing.eyebrow}</p>
          <h2 className="closing__h script">{closing.heading}</h2>
          {closing.paragraphs.map((p) => (
            <p className="prose closing__p" key={p}>{p}</p>
          ))}
          <p className="closing__sign script">{closing.signature}</p>
        </Reveal>
        <footer className="footer">
          <p>{footer.text}</p>
          {wedding.placeholder && <p className="footer__note">{footer.placeholderNote}</p>}
        </footer>
      </div>
    </section>
  )
}
